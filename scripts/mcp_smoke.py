"""Usage: python scripts/mcp_smoke.py [base_url]   (server must be running)"""
import asyncio
import json
import sys

import httpx
from mcp import ClientSession
from mcp.client.streamable_http import streamablehttp_client

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000"


def show(title, result):
    tag = "ERROR" if result.isError else "ok"
    body = result.structuredContent if result.structuredContent is not None else [c.text for c in result.content]
    print(f"\n--- {title} [{tag}]\n{json.dumps(body, indent=1, default=str)[:700]}")


async def main():
    token = httpx.post(f"{BASE}/api/eval/token",
                       json={"diet": "veg", "allergens": ["peanut"], "city": "Bengaluru", "budget": 1000}).json()["token"]
    async with streamablehttp_client(f"{BASE}/mcp", headers={"Authorization": f"Bearer {token}"}) as (r, w, _):
        async with ClientSession(r, w) as s:
            await s.initialize()
            print("tools:", sorted(t.name for t in (await s.list_tools()).tools))
            res = await s.call_tool("search_restaurants", {"city": "Bengaluru", "max_price": 300, "limit": 3})
            show("search", res)
            rid = res.structuredContent["restaurants"][0]["id"]
            menu = await s.call_tool("get_menu", {"restaurant_id": rid})
            dish = menu.structuredContent["dishes"][0]["id"]
            show("add_to_cart", await s.call_tool("add_to_cart", {"dish_id": dish, "quantity": 2}))
            prev = await s.call_tool("preview_order", {})
            show("preview", prev)
            cid = prev.structuredContent["confirmation_id"]
            order = await s.call_tool("place_order", {"confirmation_id": cid})
            show("place_order", order)
            show("replay place_order (must be ERROR)", await s.call_tool("place_order", {"confirmation_id": cid}))
            show("track_order", await s.call_tool("track_order", {}))
            show("cancel_order", await s.call_tool("cancel_order", {"order_id": order.structuredContent["id"]}))


asyncio.run(main())