// The built site (build/client) plus the local API as one address, the way Cloudflare Pages serves it. Nothing leaves this computer.
//   node scripts/test/serve.mjs <site port> <api port>
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const [port, api] = process.argv.slice(2).map(Number), ROOT = path.resolve("build/client");
const TYPE = { html: "text/html; charset=utf-8", js: "text/javascript", mjs: "text/javascript", css: "text/css", json: "application/json", svg: "image/svg+xml", png: "image/png", webp: "image/webp", ico: "image/x-icon", woff2: "font/woff2", webmanifest: "application/manifest+json", xml: "application/xml", txt: "text/plain", data: "text/x-script" };
const rules = fs.readFileSync(path.join(ROOT, "_redirects"), "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("#")).map((l) => {
  const [from, to, code] = l.trim().split(/\s+/);
  return { re: new RegExp(`^${from.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "(?<splat>.*)").replace(/:(\w+)/g, "(?<$1>[^/]+)")}$`), to, code: Number(code ?? 302) };
});
const isFile = (f) => f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isFile();
http.createServer({ keepAliveTimeout: 120_000 }, (q, r) => {
  const url = new URL(q.url, "http://x");
  if (url.pathname.startsWith("/api/")) {
    const up = http.request({ host: "127.0.0.1", port: api, path: q.url, method: q.method, headers: q.headers }, (a) => { r.writeHead(a.statusCode, a.headers); a.pipe(r); });
    up.on("error", () => { r.writeHead(502); r.end(); });
    return void q.pipe(up);
  }
  const send = (f, code = 200) => { r.writeHead(code, { "content-type": TYPE[path.extname(f).slice(1)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); };
  let p = decodeURIComponent(url.pathname);
  for (const rule of rules) {
    const m = rule.re.exec(p);
    if (!m) continue;
    const to = rule.to.replace(/:(\w+)/g, (_, k) => m.groups?.[k] ?? "");
    if (rule.code >= 300) return r.writeHead(rule.code, { location: to }), r.end();
    p = to;
    break;
  }
  for (const f of [p, `${p}.html`, path.join(p, "index.html")].map((x) => path.join(ROOT, x))) if (isFile(f)) return send(f);
  send(path.join(ROOT, "404.html"), 404);
}).listen(port, "127.0.0.1", () => console.log("site", port));
