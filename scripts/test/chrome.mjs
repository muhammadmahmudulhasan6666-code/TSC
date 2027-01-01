// A small driver for the installed Chrome: open(port) gives goto, eval, shot, size, close.
import { spawn } from "node:child_process";
import fs from "node:fs";
export async function open(port = 9333, dir = process.env.TEMP + "/cdp-" + port) {
  const p = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--mute-audio", `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, "about:blank"], { stdio: "ignore" });
  let t;
  for (let i = 0; i < 60 && !t; i++) { await new Promise((r) => setTimeout(r, 250)); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === "page"); } catch {} }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const w = new Map(), errors = [];
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) w.get(m.id)?.(m), w.delete(m.id); if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description?.slice(0, 300) ?? m.params.exceptionDetails.text); if (m.method === "Network.responseReceived" && m.params.response.status >= 400) errors.push(m.params.response.status + " " + m.params.response.url.slice(0, 140)); };
  const send = (method, params = {}) => new Promise((r) => { w.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  for (const d of ["Page", "Runtime", "Network"]) await send(d + ".enable");
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const ev = async (js) => { const r = await send("Runtime.evaluate", { expression: js, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text); return r.result?.result?.value; };
  return { send, wait, eval: ev, errors,
    size: (width, height, mobile = false, scale = 1) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile }),
    goto: async (url, ms = 1500) => { await send("Page.navigate", { url }); for (let i = 0; i < 60; i++) { await wait(150); if ((await ev("document.readyState").catch(() => "")) === "complete") break; } await wait(ms); },
    shot: async (file, opt = {}) => { const r = await send("Page.captureScreenshot", { format: "png", ...opt }); fs.writeFileSync(file, Buffer.from(r.result.data, "base64")); },
    close: () => { ws.close(); p.kill(); } };
}
