// Serves the public functions of workers/core from the newest export on http://localhost:8799, for a build before the API is deployed.
import http from "node:http";
import { call } from "../../workers/core/app.ts";
import { openCore } from "../../workers/core/test/load.mjs";
const { tx } = openCore();
http.createServer(async (q, r) => {
  let b = ""; for await (const c of q) b += c;
  try { const d = tx(null, (c) => call(c, q.url.split("/").pop(), JSON.parse(b || "{}"))); r.setHeader("content-type", "application/json"); r.end(JSON.stringify(d)); }
  catch (e) { r.statusCode = 422; r.end(JSON.stringify({ code: e.code, message: String(e.message) })); }
}).listen(8799, () => console.log("ready"));
