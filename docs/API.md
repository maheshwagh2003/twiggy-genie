# REST API

Base: `<backend-url>`. Auth: `Authorization: Bearer <access_token>` (15 min; refresh tokens last 7 days and rotate). Errors always look like:
```json
{"error": {"code": "allergen_violation", "message": "Contains peanut"}}
```
Validation failures return `422` with `code: validation_error` and `details`.

| Method | Path | Notes |
|---|---|---|
| POST | `/api/eval/token` | Public. Body `{diet, allergens, city, budget}` → `{token}` (MCP bearer) |
| GET | `/health` | DB-checked |
| POST | `/api/v1/auth/signup` | `{email, password, diet, allergens, city, default_budget, address}` → token pair |
| POST | `/api/v1/auth/login` · `/refresh` · `/logout` | `/refresh` and `/logout` take `{refresh_token}` |
| GET/PUT | `/api/v1/profile` | |
| GET | `/api/v1/restaurants` | `city, cuisine, query, diet, max_price, max_eta, min_rating, only_open, limit` |
| GET | `/api/v1/restaurants/{id}` · `/menu` · `/api/v1/dishes/{id}` | Menu filters: `include_unsuitable, max_price, max_spice` |
| POST | `/api/v1/cart/items` | `{dish_id, quantity}` |
| GET / DELETE | `/api/v1/cart` | |
| PATCH / DELETE | `/api/v1/cart/items/{id}` | `{quantity}` |
| POST | `/api/v1/orders/preview` | → totals, ETA, `confirmation_id`, expiry |
| POST | `/api/v1/orders` | `{confirmation_id, confirm_high_value?}` |
| GET | `/api/v1/orders` · `/{id}` · `/{id}/track` | |
| GET | `/api/v1/orders/{id}/stream` | SSE: `status` events, then `done` |
| POST | `/api/v1/orders/{id}/cancel` | PLACED/ACCEPTED only |
| POST/GET | `/api/v1/chat/sessions`, `/sessions/{id}/messages` | |
| POST | `/api/v1/chat/sessions/{id}/messages?stream=true` | SSE events `user_message, text, tool_start, tool_result, done, error`; `stream=false` returns JSON; body `{content}` or `{action:"confirm_order"}` |

## Example
```powershell
$h = @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Uri "<backend-url>/api/v1/restaurants?city=Mumbai&diet=veg&max_price=300" -Headers $h
Invoke-RestMethod -Method Post -Uri "<backend-url>/api/v1/cart/items" -Headers $h -ContentType "application/json" -Body '{"dish_id":"D0001","quantity":2}'
$p = Invoke-RestMethod -Method Post -Uri "<backend-url>/api/v1/orders/preview" -Headers $h
Invoke-RestMethod -Method Post -Uri "<backend-url>/api/v1/orders" -Headers $h -ContentType "application/json" -Body (@{confirmation_id=$p.confirmation_id} | ConvertTo-Json)
```

## Error codes
`unauthorized, forbidden, not_found, conflict, rate_limited, validation_error, email_taken, token_reuse, restaurant_not_found, dish_not_found, cart_item_not_found, cart_empty, restaurant_mismatch, quantity_limit, diet_violation, allergen_violation, allergen_unknown, budget_exceeded, restaurant_closed, dish_unavailable, invalid_confirmation, confirmation_used, confirmation_expired, confirmation_stale, price_changed, high_value_confirmation_required, order_not_found, already_cancelled, not_cancellable, invalid_id, llm_not_configured`