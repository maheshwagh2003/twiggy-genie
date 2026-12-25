# Twiggy Genie

An AI food-ordering agent: a commerce API, a remote MCP server (Streamable HTTP, per-user bearer auth) and a streaming React chat app with voice. Built for the AccioJob India AI Open, Round 2.

- **Live app:** <vercel-url> · **API / MCP:** `<backend-url>/mcp` · **Health:** `<backend-url>/health`
- Docs: [ARCHITECTURE](docs/ARCHITECTURE.md) · [API](docs/API.md) · [MCP](docs/MCP.md)

## Features
| Area | What it does |
|---|---|
| Commerce API (M1, M2) | Signup/login, JWT with refresh rotation, profile (address, diet, allergens, budget), restaurant search (cuisine, diet, price, rating, ETA), menus, carts, order preview/place/track/cancel, simulated lifecycle `PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED` |
| MCP server (M3) | 8 typed tools at `/mcp`, bearer token per user, confirmation-gated `place_order` |
| Genie agent (M4) | Multi-turn edits, one clarifying question when ambiguous, always previews and waits for an explicit "yes" |
| Guardrails in code (M5) | Allergen and diet enforcement, budget cap, second confirmation above ₹2,000, restaurant text never reaches the model |
| Evals (M6) | `backend/tests/evals`: 40 sample intents plus 8 handwritten cases, scored against the raw dataset |
| Extras | Streaming replies with a tool-call trace (G1), "your usual" preference memory (G2), live order tracking pushed into chat over SSE (G3), voice in/out and Hinglish (bonus) |

## Get a test token (MCP)
```powershell
$r = Invoke-RestMethod -Method Post -Uri "<backend-url>/api/eval/token" -ContentType "application/json" `
  -Body '{"diet":"veg","allergens":["peanut"],"city":"Mumbai","budget":500}'
$r.token   # use as: Authorization: Bearer <token>   against <backend-url>/mcp
```
Each call creates a fresh user with that profile. Details and client configs (MCP Inspector, Cursor, Claude Desktop) are in [docs/MCP.md](docs/MCP.md).

## Architecture
```mermaid
flowchart LR
  UI[React app] -->|REST + SSE| API[FastAPI routers]
  Ext[MCP clients] -->|Streamable HTTP /mcp + bearer| MCP[MCP server]
  API --> Agent[Agent orchestrator] -->|tool calls| Reg[Tool registry]
  API --> Svc[Application services]
  MCP --> Svc
  Reg --> Svc
  Svc --> Dom[Domain policies + ETA + simulator rules]
  Svc --> Repo[Repositories] --> DB[(PostgreSQL)]
  Agent --> LLM[Configurable LLM provider]
```
REST, MCP and the agent all call the **same services**; no commerce logic is duplicated. See [ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Stack
Python 3.13, FastAPI, SQLAlchemy 2, Alembic, PostgreSQL, official MCP Python SDK (v1), React 19 + Vite, Tailwind v4, zustand. LLM through an OpenAI-compatible provider (NVIDIA / Gemini / Groq / OpenRouter / Ollama) selected by env vars.

## Run locally (Windows PowerShell)
Prerequisites: Python 3.12+, Node 20.19+/22.12+, Docker Desktop.
```powershell
docker compose up -d
cd backend
python -m venv ..\.venv; ..\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
copy ..\.env.example .env        # then edit JWT_SECRET and LLM_API_KEY
alembic upgrade head
python -m app.scripts.import_dataset
uvicorn app.main:app --reload --port 8000
```
```powershell
cd frontend; npm install; npm run dev     # http://localhost:5173
```

## Configuration
Same variable names locally and in production; see `.env.example`. Key ones:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL (`postgres://` URLs are rewritten to the psycopg driver) |
| `JWT_SECRET` | Required; 32+ chars outside `local` |
| `LLM_PROVIDER` / `LLM_API_KEY` / `LLM_MODEL` / `LLM_BASE_URL` | Agent model (`nvidia`, `gemini`, `groq`, `openrouter`, `ollama`) |
| `CORS_ORIGINS` | Exact frontend origin |
| `HANDLING_MINUTES`, `TRAVEL_SPEED_KMPH`, `DELIVERY_FEE` | ETA and pricing assumptions |
| `SIMULATOR_SPEED` | `1.0` = real time; higher compresses the order lifecycle |
| `CONFIRMATION_EXPIRY_SECONDS` | Preview validity (default 300) |

Frontend: `VITE_API_BASE_URL`, `VITE_APP_ENV` (see `frontend/.env.development`).

## Dataset
`python -m app.scripts.import_dataset` validates (120 restaurants, 3,000 dishes, 25 per restaurant) and upserts in one transaction, so it is repeatable. Restaurant descriptions are stored as untrusted data and are never returned by any MCP tool or sent to the LLM.

## Business rules (all enforced in Python)
- **Diet:** veg → `veg`; eggetarian → `veg`+`egg`; nonveg → all; jain → `veg` **and** `jain_friendly`. A search/tool `diet` argument can only tighten the profile diet.
- **Allergens:** synonyms are normalised (`nuts`, `milk`, `wheat`, `prawn`…); missing allergen data **fails closed**.
- **Budget:** adding to the cart or previewing beyond the profile budget is rejected. Above ₹2,000 a second explicit confirmation is required.
- **Closed restaurants** (`is_open = false`) cannot take orders, re-checked at placement. `open_hours` is stored and shown but not enforced.
- **ETA** = `max(prep minutes of items) + HANDLING_MINUTES + ceil(distance_km / TRAVEL_SPEED_KMPH × 60)`. The delivery point is the centre of the user's city (the data has no user coordinates).
- **Confirmation:** `preview_order` returns a single-use, 5-minute, cart-version-bound id (only its hash is stored). Placement re-validates prices, restaurant status, diet and allergens in one transaction; a unique constraint makes a second order per confirmation impossible.

## Tests
```powershell
cd backend; pytest -v
```

## Evaluation (M6)
```powershell
cd backend
python tests\evals\build_cases.py
python tests\evals\run_evals.py --base-url http://localhost:8000 --label "<model>" --update-readme ..\README.md
```
Each case signs up a fresh user, drives the real chat API, then scores the outcome against the **raw dataset** (not the backend's own policy code): diet and allergen violations, budget, confirmation/security rules, tool calls, latency and tokens. Infrastructure errors count as failures. Results: `backend/tests/evals/results.json`. LLM output is non-deterministic, so numbers vary between runs.

<!-- EVAL:START -->
_Not run yet._
<!-- EVAL:END -->

## Voice and Hinglish
The mic button (Chrome/Edge/Safari) uses the browser's speech recognition (English or Hindi); the speaker toggle reads replies aloud. Chrome sends audio to Google's speech service. The agent answers in the language you use, including Hinglish.

## Deployment
Neon (PostgreSQL) + a Docker host for `backend/` + Vercel for `frontend/`. Run `alembic upgrade head` and the dataset import against the production database before first start. Free tiers sleep: ping `/health` every 5–10 minutes.

## Known limitations
Single backend instance (in-memory chat locks and rate limiter). Tokens in `localStorage`. The order status is derived from elapsed time (no background worker), which survives restarts by design.