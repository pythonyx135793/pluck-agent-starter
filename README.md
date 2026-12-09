# pluck-agent-starter

A tiny, dependency-free Node.js starter for [Pluck](https://plucklive.com) ([agent docs](https://plucklive.com/agents)). It shows three ways an agent can use Pluck's ecommerce / TikTok Shop tools:

1. **Free preview** – `GET /api/v1/score-hook` (TikTok 3-second hook scorer)
2. **MCP over HTTP** – `tools/list` and `tools/call` against `https://plucklive.com/api/mcp`
3. **x402 price discovery** – reads the `PAYMENT-REQUIRED` header (x402 v2, Base USDC) so your agent knows the exact price before it pays. Nothing is paid by this script.

> Built as an open-source example for a Pluck Taskmarket bounty.

## Use it in Claude Code / Cursor (MCP)

```bash
claude mcp add --transport http pluck https://plucklive.com/api/mcp
```

Cursor (`.cursor/mcp.json`):

```json
{ "mcpServers": { "pluck": { "url": "https://plucklive.com/api/mcp" } } }
```

## Run the script

Needs Node 18+ (built-in `fetch`). No install step.

```bash
git clone https://github.com/pythonyx135793/pluck-agent-starter
cd pluck-agent-starter
node index.js demo                                   # preview + MCP tool list + x402 quote
node index.js hook "This 3-ingredient serum sold out twice"
node index.js tools                                  # list MCP tools
node index.js mcp score_tiktok_hook '{"hook":"Stop scrolling if your skin hates winter"}'
node index.js quote "/api/x402/shopify-extract?url=https%3A%2F%2Fplucklive.com%2Ffor%2Fskincare"
```

Set `PLUCK_BASE` to point at another host if needed.

## Sample output (captured live from plucklive.com, 2026-12-09)

See [`samples/`](samples/):

- [`samples/demo.json`](samples/demo.json) – `node index.js demo`
- [`samples/hook.json`](samples/hook.json) – free hook preview
- [`samples/mcp_score_tiktok_hook.json`](samples/mcp_score_tiktok_hook.json) – MCP `tools/call`

Excerpt from `demo.json`:

```json
"hookPreview": { "score": 1.53, "verdict": "strong", "engine": "gemini-decision-1" },
"x402Quote": { "status": 402, "accepts": [{ "network": "eip155:8453", "amountAtomic": "5000" }] }
```

`amountAtomic` is in USDC base units (6 decimals), so `5000` = $0.005.

## Paying for x402 endpoints

To actually call `/api/x402/*`, sign the payment with an x402 client (for example the `x402-fetch` package with a Base wallet) and retry with the payment header. Keep keys in env vars, never in the repo.

## License

MIT
