# MCP server

- **Endpoint:** `<backend-url>/mcp` (Streamable HTTP, stateless, JSON responses)
- **Auth:** `Authorization: Bearer <token>` on every request. Missing, unknown, expired or revoked → `401` with `WWW-Authenticate: Bearer`.

## Get a token
```powershell
(Invoke-RestMethod -Method Post -Uri "<backend-url>/api/eval/token" -ContentType "application/json" `
  -Body '{"diet":"veg","allergens":[],"city":"Mumbai","budget":500}').token
```
Every call creates a fresh user with that profile. Tokens last 30 days.

## Tools
| Tool | Arguments | Returns |
|---|---|---|
| `search_restaurants` | `city, cuisine, query, diet, veg, exclude_allergens[], max_price, max_eta_minutes, min_rating, limit` (aliases: `location`, `budget`, `max_eta`) | restaurants with `eligible_dish_count`, `min_eligible_price`, `estimated_eta_minutes`, `applied_filters` |
| `get_menu` | `restaurant_id, include_unsuitable, max_price, max_spice` | dishes (price, veg_type, allergens, spice, jain, availability, prep time) |
| `add_to_cart` | `dish_id, quantity` | cart |
| `view_cart` | – | restaurant, items, subtotal, charges, total |
| `preview_order` | – | items, total, ETA, `confirmation_id`, `confirmation_expires_at` |
| `place_order` | `confirmation_id, confirm_high_value?` | order |
| `track_order` | `order_id?` (default latest) | status, ETA, history |
| `cancel_order` | `order_id` | order |

All tools have JSON input **and output** schemas. Failures are MCP tool errors (`isError: true`) whose text starts with a code, e.g. `[allergen_violation] Contains peanut`, `[confirmation_used] …`.

`place_order` succeeds only with a confirmation that is: issued to this user, for the current cart **version**, unexpired, unused. Prices, restaurant status, diet and allergens are re-checked. Totals above ₹2,000 fail with `high_value_confirmation_required`; retry with `confirm_high_value=true` after the user approves again.

## Clients
**MCP Inspector**
```powershell
npx @modelcontextprotocol/inspector
```
Transport *Streamable HTTP*, URL `<backend-url>/mcp`, header `Authorization: Bearer <token>`.

**Cursor** (`.cursor/mcp.json`)
```json
{ "mcpServers": { "twiggy": { "url": "<backend-url>/mcp", "headers": { "Authorization": "Bearer <token>" } } } }
```
**Claude Desktop** (through the `mcp-remote` bridge; check its current docs for header syntax)
```json
{ "mcpServers": { "twiggy": { "command": "npx",
  "args": ["-y", "mcp-remote", "<backend-url>/mcp", "--header", "Authorization:${AUTH_HEADER}"],
  "env": { "AUTH_HEADER": "Bearer <token>" } } } }
```
**Python SDK:** see `scripts/mcp_smoke.py` (runs search → add → preview → place → replay → track → cancel).