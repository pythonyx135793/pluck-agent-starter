#!/usr/bin/env node
// Pluck agent starter: free /api/v1 previews, MCP over HTTP, and x402 price discovery.
// Node 18+ (built-in fetch). No dependencies.
const BASE = process.env.PLUCK_BASE || "https://plucklive.com";

async function getJson(path) {
  const res = await fetch(BASE + path, { headers: { accept: "application/json" } });
  const text = await res.text();
  let body; try { body = JSON.parse(text); } catch { body = text.slice(0, 500); }
  return { status: res.status, body, headers: res.headers };
}

async function mcp(method, params = {}) {
  const res = await fetch(BASE + "/api/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params }),
  });
  const text = await res.text();
  const line = text.trim().startsWith("{") ? text : (text.split("\n").find((l) => l.startsWith("data:")) || "").slice(5);
  return JSON.parse(line);
}

// Decode the x402 v2 PAYMENT-REQUIRED header so an agent knows the price before paying.
async function x402Quote(path) {
  const r = await getJson(path);
  const hdr = r.headers.get("payment-required");
  if (r.status !== 402 || !hdr) return { status: r.status };
  const req = JSON.parse(Buffer.from(hdr, "base64").toString("utf8"));
  return {
    status: 402,
    description: req.resource && req.resource.description,
    accepts: (req.accepts || []).map((a) => ({ network: a.network, amountAtomic: a.amount, asset: a.asset, payTo: a.payTo })),
  };
}

async function main() {
  const [cmd = "demo", ...rest] = process.argv.slice(2);
  const arg = rest.join(" ");
  let out;
  if (cmd === "hook") out = (await getJson("/api/v1/score-hook?hook=" + encodeURIComponent(arg || "Stop scrolling if your skin hates winter"))).body;
  else if (cmd === "tools") out = (await mcp("tools/list")).result.tools.map((t) => t.name);
  else if (cmd === "mcp") out = await mcp("tools/call", { name: rest[0], arguments: JSON.parse(rest.slice(1).join(" ") || "{}") });
  else if (cmd === "quote") out = await x402Quote(rest[0] || "/api/x402/score-hook?hook=test");
  else {
    out = {
      hookPreview: (await getJson("/api/v1/score-hook?hook=" + encodeURIComponent("Stop scrolling if your skin hates winter"))).body,
      mcpTools: (await mcp("tools/list")).result.tools.map((t) => t.name),
      x402Quote: await x402Quote("/api/x402/shopify-extract?url=" + encodeURIComponent("https://plucklive.com/for/skincare")),
    };
  }
  console.log(JSON.stringify(out, null, 2));
}
main().catch((e) => { console.error(e.message); process.exit(1); });
