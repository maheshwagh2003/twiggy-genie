# Architecture

## Style
Modular monolith, layered like Controller → Service → Domain → Repository:

| Layer | Path | Rule |
|---|---|---|
| Routers | `app/api` | Validate, call one service, return. No logic |
| Services | `app/services` | Orchestrate use cases and transactions |
| Domain | `app/domain` | Pure functions: diet/allergen/budget/restaurant policies, ETA, pricing |
| Repositories | `app/repositories` | Queries only |
| Models/Schemas | `app/models`, `app/schemas` | SQLAlchemy / Pydantic |
| MCP | `app/mcp` | Bearer middleware + 8 thin tool wrappers over services |
| Agent | `app/agent` | LLM provider, tool registry, orchestrator, conversation store |
| Simulator | `app/simulator` | Pure function: status from elapsed time |

REST routers, MCP tools and the agent's tool registry all call the **same services**.

## Request flows
- **REST:** router → service → policies → repository → PostgreSQL.
- **MCP:** ASGI middleware hashes the bearer token → looks it up (expiry, revocation) → stores the user id in a contextvar → SDK dispatches the tool → `run_tool` opens a DB session in a worker thread → service. Tool arguments never contain a user id.
- **Genie:** `POST /chat/sessions/{id}/messages` (SSE) → orchestrator loads the profile, past orders (memory) and history → streams from the LLM → executes requested tools through the registry → feeds compact results back → repeats (max steps) → persists everything.

## Security model
| Threat | Control |
|---|---|
| Order without consent | `place_order` needs a confirmation created by `preview_order`: random, hashed at rest, bound to user + cart + cart version, 5-minute expiry, single use (unique `orders.confirmation_id`), row-locked. A new preview invalidates older ones |
| Model fabricates a confirmation | In chat, `place_order` takes **no arguments**; the id lives only in server-side conversation state and is never shown to the model or browser |
| Model orders without the user's yes | A code gate requires a stored preview, a user message **after** the preview, and a strict whitelist approval (or the Confirm button). The ₹2,000 second approval must be a newer message than the prompt |
| Allergen / diet violations | Policies run on search, menu, add, update, preview **and** placement. Unknown allergen data fails closed |
| Prompt injection in restaurant data | Descriptions are never returned by tools or put in prompts; tool results are compacted; the system prompt marks all tool text as untrusted |
| Identity spoofing | User id comes only from the verified token/JWT |
| Token theft | Refresh rotation with reuse detection (chain revoked); MCP/refresh/confirmation tokens stored as SHA-256 |
| Stale data | Prices re-synced and re-checked at placement; cart version bumps on every change |

## Order simulation
No background worker. An order stores `created_at` and `eta_minutes`; the status is a pure function of elapsed time (PLACED 0%, ACCEPTED 5%, PREPARING 15%, OUT_FOR_DELIVERY 60%, DELIVERED 100% of the ETA window, divided by `SIMULATOR_SPEED`). Reads persist the history rows lazily under a row lock, so restarts and sleeping hosts cannot lose or duplicate state. Cancellation is allowed in PLACED/ACCEPTED. Live updates reach the chat via `GET /orders/{id}/stream` (SSE).

## Data model
Users, profiles, refresh/MCP tokens; restaurants, dishes, cities (centroids for ETA); carts (one ACTIVE per user, versioned), cart items; order confirmations; orders, order items (name/price snapshots), status history; conversations and messages. Money is `NUMERIC(10,2)`; timestamps are UTC-aware.

## Trade-offs
- Chat streaming uses `POST` + SSE rather than `GET` + `EventSource`, because `EventSource` cannot send an `Authorization` header.
- Stateless MCP over HTTP, so each request authenticates independently and survives restarts.
- In-memory chat locks and rate limiting assume a single instance.