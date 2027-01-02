// Everything under /api except sign-in (auth/) :
//   POST /api/rpc/<function>       JSON arguments in, JSON result out; workers/core/app.ts decides who may call what
//   GET  /api/live                 WebSocket that says when there is a new notification or message
//   POST /api/upload?kind=<kind>   body = the file (raw), Content-Type = its MIME
//   GET  /api/file?key=<key>       streams a private file when can_read_file allows it
//   GET  /api/note?code=<code>     a free note as a PDF; sold ones open only page by page, below
//   GET  /api/page?doc=&n=&lease=  one shuffled page of a sold document, for whoever may read it
//   POST /api/video?size=&type=    opens a course video upload; PUT ?key=&id=&part= sends a part; POST ?key=&id=&done=1 closes it
//   GET  /api/lesson?id=<lesson>   plays a course lesson for whoever may open it
import { type Env, core, foreign, json, oops, reply, session, sha256 } from "../_lib/core";

type Kind = { private: boolean; max: number; types: RegExp; folder: string };
const KINDS: Record<string, Kind> = {
  avatar: { private: false, max: 3 << 20, types: /^image\/(jpeg|png|webp)$/, folder: "avatars" },
  teaching: { private: false, max: 4 << 20, types: /^image\/(jpeg|png|webp)$/, folder: "teaching" },
  video: { private: false, max: 80 << 20, types: /^video\/(mp4|webm|quicktime)$/, folder: "videos" },
  community: { private: false, max: 4 << 20, types: /^image\/(jpeg|png|webp)$/, folder: "community" },
  material: { private: false, max: 30 << 20, types: /^(application\/pdf|image\/(jpeg|png|webp))$/, folder: "materials" },
  brand: { private: false, max: 3 << 20, types: /^image\/(jpeg|png|webp)$/, folder: "brand" },
  document: { private: true, max: 10 << 20, types: /^(application\/pdf|image\/(jpeg|png|webp))$/, folder: "documents" },
  ask: { private: true, max: 10 << 20, types: /^(application\/pdf|image\/(jpeg|png|webp))$/, folder: "documents" },
  payment: { private: true, max: 6 << 20, types: /^image\/(jpeg|png|webp)$/, folder: "payments" },
  note: { private: true, max: 40 << 20, types: /^application\/pdf$/, folder: "notes" },
  preview: { private: false, max: 30 << 20, types: /^application\/pdf$/, folder: "note-previews" },
  pages: { private: true, max: 90 << 20, types: /^application\/octet-stream$/, folder: "reader" },
  question: { private: true, max: 6 << 20, types: /^(image\/(jpeg|png|webp)|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/, folder: "mathsprint" },
};
const EXT: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf",
  "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};

/** The declared Content-Type must match the file's real first bytes (stops HTML/script uploads disguised as images). */
function looksLike(type: string, b: Uint8Array): boolean {
  const at = (o: number, ...xs: number[]) => xs.every((x, i) => b[o + i] === x);
  const ascii = (o: number, str: string) => [...str].every((c, i) => b[o + i] === c.charCodeAt(0));
  switch (type) {
    case "image/jpeg": return at(0, 0xff, 0xd8, 0xff);
    case "image/png": return at(0, 0x89, 0x50, 0x4e, 0x47);
    case "image/webp": return ascii(0, "RIFF") && ascii(8, "WEBP");
    case "application/octet-stream": return ascii(0, "RIFF") && ascii(8, "WEBP"); // a bundle of pages starts with its first picture
    case "application/pdf": return ascii(0, "%PDF");
    case "video/mp4": case "video/quicktime": return ascii(4, "ftyp");
    case "video/webm": return at(0, 0x1a, 0x45, 0xdf, 0xa3);
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document": return at(0, 0x50, 0x4b, 0x03, 0x04);
    default: return false;
  }
}

async function upload(req: Request, env: Env, url: URL) {
  const kind = KINDS[url.searchParams.get("kind") ?? ""];
  if (!kind) return json({ error: "unknown kind" }, 400);
  const me = await session(req), db = core(env, req);
  const uid = me && ((await db.me(me)).data as { id: string } | null)?.id;
  if (!uid) return json({ error: "login required" }, 401);
  const type = (req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!kind.types.test(type)) return json({ error: "file type not allowed" }, 415);
  const size = Number(req.headers.get("content-length") ?? 0);
  if (!size || size > kind.max) return json({ error: "file too large", max: kind.max }, 413);

  const key = `${kind.folder}/${uid}/${crypto.randomUUID()}.${EXT[type] ?? "bin"}`;
  const bucket = kind.private ? env.PRIVATE_BUCKET : env.PUBLIC_BUCKET;
  const body = await req.arrayBuffer();
  if (body.byteLength > kind.max) return json({ error: "file too large", max: kind.max }, 413);
  if (!looksLike(type, new Uint8Array(body, 0, Math.min(16, body.byteLength)))) return json({ error: "file content does not match its type" }, 415);
  await bucket.put(key, body, {
    httpMetadata: { contentType: type, cacheControl: kind.private ? "private, no-store" : "public, max-age=31536000, immutable" },
    customMetadata: { owner: uid },
  });
  // Record it in the database (also enforces per-kind rules, e.g. only admins upload MathSprint questions).
  const reg = await db.rpc(me, "register_upload", { _key: key, _kind: url.searchParams.get("kind"), _mime: type, _size: body.byteLength, _private: kind.private });
  if (reg.error) {
    await bucket.delete(key);
    return json({ error: reg.error.message, code: reg.error.code }, 403);
  }
  return json({ key, url: kind.private ? null : `https://media.tscmmh.bd/${key}` });
}

async function file(req: Request, env: Env, url: URL) {
  const key = url.searchParams.get("key") ?? "";
  const me = await session(req);
  if (!key || !me) return json({ error: "login required" }, 401);
  // Database backups live in the same bucket and are never served.
  if (key.startsWith("backups/") || (await core(env, req).rpc(me, "can_read_file", { _key: key })).data !== true) return json({ error: "forbidden" }, 403);
  const obj = await env.PRIVATE_BUCKET.get(key);
  if (!obj) return json({ error: "not found" }, 404);
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("cache-control", "private, no-store");
  headers.set("x-content-type-options", "nosniff");
  headers.set("content-disposition", `inline; filename="${key.split("/").pop()}"`);
  return new Response(obj.body, { headers });
}

/** MyNotes: stamps every page with the buyer's TSC ID / email and the date, so shared copies are traceable. */
async function note(req: Request, env: Env, url: URL) {
  const code = url.searchParams.get("code") ?? "";
  const me = await session(req);
  if (!code || !me) return json({ error: "login required" }, 401);
  const info = await core(env, req).rpc(me, "note_download_info", { _code: code });
  const d = info.data as { key?: string; title?: string; code?: string; email?: string; tsc_id?: string | null; name?: string | null; free?: boolean } | null;
  if (!d?.key) return json({ error: "forbidden" }, 403);
  return stamped(env, d.key, d, "MyNotes");
}

/** One page for the in-site reader. Opened as an address, saved as a picture or fetched by another site it is of no use. */
async function page(req: Request, env: Env, url: URL) {
  const me = await session(req), q = (k: string) => url.searchParams.get(k), from = req.headers.get("sec-fetch-site"), to = req.headers.get("sec-fetch-dest");
  if (!me) return json({ error: "login required" }, 401);
  if ((from && from !== "same-origin") || (to && to !== "empty") || req.headers.get("x-tsc-reader") !== "1") return json({ error: "read this inside TSC" }, 403);
  const r = await core(env, req).rpc(me, "reader_page", { _doc: q("doc"), _n: Number(q("n")), _lease: q("lease"), _next: q("next") === "1" });
  if (r.error) return reply(r);
  const d = r.data as { slow?: true; key: string; from: number; length: number; place: number[] };
  if (d.slow) return json({ code: "TS429", message: "slow down" }, 429);
  const obj = await env.PRIVATE_BUCKET.get(d.key, { range: { offset: d.from, length: d.length } });
  if (!obj) return json({ error: "not found" }, 404);
  return new Response(obj.body, { headers: { "content-type": "application/octet-stream", "x-place": d.place.join("."), "cache-control": "private, no-store", "x-content-type-options": "nosniff", "cross-origin-resource-policy": "same-origin" } });
}

/** Puts the reader's TSC ID and e-mail on every page of a private PDF. */
async function stamped(env: Env, key: string, d: { title?: string; code?: string; email?: string; tsc_id?: string | null; free?: boolean }, from: string) {
  const obj = await env.PRIVATE_BUCKET.get(key);
  if (!obj) return json({ error: "not found" }, 404);
  const { PDFDocument, StandardFonts, rgb, degrees } = await import("pdf-lib");
  const pdf = await PDFDocument.load(await obj.arrayBuffer(), { ignoreEncryption: true });
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  // Standard PDF fonts are Latin-only: stamp ASCII identity (TSC ID + email), never a Bangla name.
  const ascii = (s?: string | null) => (s ?? "").replace(/[^\x20-\x7E]/g, "").trim();
  const who = [ascii(d.tsc_id), ascii(d.email)].filter(Boolean).join(" · ");
  // A free note is there to be passed on: it carries TSC's address, not the reader's.
  const stamp = d.free ? `TSC ${from} ${ascii(d.code)} · tscmmh.bd` : `${who} · ${new Date().toISOString().slice(0, 10)} · TSC ${from} ${ascii(d.code)}`;
  const note = from === "MyNotes", line = d.free ? `Free on tscmmh.bd/mynotes/${ascii(d.code)}` : `Licensed to ${who} — sharing is not allowed`;
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    const size = Math.max(10, Math.min(width, height) / 32);
    page.drawText(stamp, { x: width * 0.12, y: height * 0.3, size, font, color: rgb(0.8, 0.1, 0.2), opacity: 0.12, rotate: degrees(35) });
    if (!note) page.drawText(line, { x: 24, y: 14, size: 7, font, color: rgb(0.4, 0.4, 0.4), opacity: 0.8 });
  }
  if (note) await (await import("../../workers/core/note-frame")).frameNote(pdf, line);
  pdf.setTitle(d.title ? ascii(d.title) || `TSC ${from}` : `TSC ${from}`);
  pdf.setAuthor("TSC — tscmmh.bd");
  pdf.setSubject(d.free ? "Free note" : `Licensed to ${who}`);
  const bytes = await pdf.save();
  return new Response(bytes, {
    headers: {
      "content-type": "application/pdf",
      "cache-control": "private, no-store",
      "content-disposition": `inline; filename="TSC-${ascii(d.code)}.pdf"`,
      "x-content-type-options": "nosniff",
    },
  });
}

/** Course videos come in parts, so a weak connection only repeats the part that failed. */
const PART = 16 << 20, PIECE = 4 << 20;
async function video(req: Request, env: Env, url: URL) {
  const me = await session(req), db = core(env, req), q = (k: string) => url.searchParams.get(k) ?? "";
  if (!me) return json({ error: "login required" }, 401);
  if (req.method === "POST" && !q("key")) {
    const type = q("type");
    if (!["video/mp4", "video/webm", "video/quicktime"].includes(type)) return json({ error: "file type not allowed" }, 415);
    const ok = await db.rpc(me, "course_upload_ok", { _size: Number(q("size")) });
    if (ok.error) return reply(ok);
    const key = `courses/${ok.data}/${crypto.randomUUID()}.${EXT[type]}`;
    const up = await env.PRIVATE_BUCKET.createMultipartUpload(key, { httpMetadata: { contentType: type, cacheControl: "private, no-store" }, customMetadata: { owner: String(ok.data) } });
    return json({ key, id: up.uploadId, part: PART });
  }
  const uid = ((await db.me(me)).data as { id: string } | null)?.id, key = q("key");
  if (!uid || !key.startsWith(`courses/${uid}/`)) return json({ error: "forbidden" }, 403);
  const up = env.PRIVATE_BUCKET.resumeMultipartUpload(key, q("id"));
  if (req.method === "PUT") {
    const n = Number(q("part")), body = await req.arrayBuffer();
    if (!Number.isInteger(n) || n < 1 || n > 40 || !body.byteLength || body.byteLength > PART) return json({ error: "bad part" }, 400);
    if (n === 1 && !["video/mp4", "video/webm"].some((t) => looksLike(t, new Uint8Array(body, 0, Math.min(16, body.byteLength))))) return json({ error: "file content does not match its type" }, 415);
    return json({ etag: (await up.uploadPart(n, body)).etag });
  }
  if (q("stop")) return await up.abort(), json(true);
  const parts = (((await req.json().catch(() => null)) as { parts?: string[] } | null)?.parts ?? []).map((etag, i) => ({ partNumber: i + 1, etag: String(etag) }));
  const obj = await up.complete(parts);
  // The size said at the start was only a promise; this one is measured.
  let bad = await db.rpc(me, "course_upload_ok", { _size: obj.size });
  if (!bad.error) bad = await db.rpc(me, "register_upload", { _key: key, _kind: "course", _mime: `video/${key.endsWith(".webm") ? "webm" : "mp4"}`, _size: obj.size, _private: true });
  if (bad.error) return await env.PRIVATE_BUCKET.delete(key), reply(bad);
  return json({ key });
}

/** The player asks for small ranges, and each one is checked, so an address that is passed on plays nothing. */
async function lesson(req: Request, env: Env, url: URL) {
  const me = await session(req);
  if (!me) return json({ error: "login required" }, 401);
  const d = (await core(env, req).rpc(me, "course_file", { _lesson: url.searchParams.get("id"), _next: url.searchParams.get("next") === "1" })).data as { key: string; own: boolean; kind: string; title: string; code: string; tsc_id: string | null; email: string } | null;
  if (!d) return json({ error: "forbidden" }, 403);
  if (d.kind === "pdf") return d.own ? stamped(env, d.key, d, "Course") : json({ error: "read this inside TSC" }, 403); // a student reads it at /read
  const from0 = req.headers.get("sec-fetch-site"), dest = req.headers.get("sec-fetch-dest");
  if ((from0 && from0 !== "same-origin") || (dest && dest !== "video")) return json({ error: "watch this inside TSC" }, 403);
  // At most a few MB at a time, so one request never carries a whole lesson away. Players simply ask for the next piece.
  const m = (req.headers.get("range") ?? "").match(/^bytes=(\d+)-(\d*)$/), at = m ? Number(m[1]) : 0;
  const obj = await env.PRIVATE_BUCKET.get(d.key, { range: { offset: at, length: Math.min(m?.[2] ? Number(m[2]) - at + 1 : PIECE, PIECE) } }).catch(() => null);
  if (!obj) return json({ error: "not found" }, 404);
  const h = new Headers();
  obj.writeHttpMetadata(h);
  if (d.key.endsWith(".mov")) h.set("content-type", "video/mp4"); // same container; browsers only play it under this name
  h.set("accept-ranges", "bytes");
  h.set("cache-control", "private, no-store");
  h.set("x-content-type-options", "nosniff");
  h.set("content-disposition", "inline");
  const n = (obj.range as { length?: number } | undefined)?.length ?? Math.min(PIECE, obj.size - at);
  h.set("content-range", `bytes ${at}-${at + n - 1}/${obj.size}`);
  h.set("content-length", String(n));
  return new Response(obj.body, { status: 206, headers: h });
}

/** Plain public lists. A visitor without a session may get an answer two minutes old, and the last one known when the server is over its daily limit:
 *  from this data centre's cache, else from the copy in private storage ("guest/…", renewed every six hours; first filled by scripts/core/guest.mjs). */
const GUEST = new Set("service_prices list_portfolio_slugs portfolio_offer get_portfolio get_public_settings get_home_stats search_teachers get_teacher_filters list_public_teacher_ids get_public_teacher resolve_portfolio_slug resolve_teacher_ref note_facets note_seller list_notes get_note list_tuition_posts ms_overview ms_leaderboard ms_schools sprint_schools champions school_total get_teacher_reviews get_teacher_extras list_free_materials community_feed list_success_stories list_tutorials mcq_home mcq_standing mcq_models mcq_index mcq_subject list_courses get_course companions".split(" "));
const FRESH = 120e3, KEPT = 6 * 3600e3;
async function forGuest(env: Env, req: Request, fn: string, args: unknown, later: (p: Promise<unknown>) => void): Promise<Response> {
  const id = `${fn}/${await sha256(JSON.stringify(args))}`, store = await caches.open("guest"), key = `${new URL(req.url).origin}/_guest/${id}`, real = new URL(req.url).hostname !== "test.tscmmh.pages.dev";
  const old = await store.match(key).catch(() => undefined), at = Number(old?.headers.get("x-at") ?? 0);
  const give = async () => json(await old!.json(), 200, { "x-tsc-from": "cache" });
  if (old && Date.now() - at < FRESH) return give();
  let r: Response;
  try { r = reply(await core(env, req).rpc(null, fn, args as Record<string, unknown>)); } catch (e) { r = oops(e); }
  if (r.status === 503) {
    if (old) return give();
    const kept = real ? await env.PRIVATE_BUCKET.get(`guest/${id}.json`).catch(() => null) : null;
    if (kept) return new Response(kept.body, { headers: { "content-type": "application/json", "cache-control": "no-store", "x-tsc-from": "kept" } });
  }
  if (r.status === 200) {
    const keep = new Response(r.clone().body, { headers: { "content-type": "application/json", "cache-control": "public, max-age=172800", "x-at": String(Date.now()) } });
    later(store.put(key, keep).catch(() => {}));
    const body = await r.clone().text();
    if (real && body.length < 3e6)
      later(env.PRIVATE_BUCKET.head(`guest/${id}.json`).then((h) => (h && Date.now() - h.uploaded.getTime() < KEPT ? null : env.PRIVATE_BUCKET.put(`guest/${id}.json`, body, { httpMetadata: { contentType: "application/json" } }))).catch(() => {}));
  }
  return r;
}

export const onRequest: PagesFunction<Env> = async ({ request, env, waitUntil }) => {
  const url = new URL(request.url);
  try {
    // Mail apps post here themselves (one-click unsubscribe); a person first sees a page with a button.
    if (url.pathname === "/api/mail-off") {
      const t = url.searchParams.get("t") ?? "";
      if (!/^[0-9a-f]{32}$/.test(t)) return json({ error: "not found" }, 404);
      const done = request.method === "POST" && (await core(env, request).mailOff(t)).data === true;
      const page = (h: string, p: string, b = "") => new Response(`<!doctype html><html lang="bn"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>TSC</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#faf3f1;color:#1b1214;font-family:Kalpurush,'Noto Sans Bengali',serif;text-align:center"><main style="max-width:420px;margin:20px;padding:32px;background:#fff;border-radius:22px"><img src="/brand/icon-192.png" width="72" height="72" alt="TSC" style="border-radius:18px"><h1 style="font-size:24px">${h}</h1><p style="font-size:17px;line-height:1.7">${p}</p>${b}<p><a href="/" style="color:#c90f3b;font-weight:700">TSC-তে যান</a></p></main>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer" } });
      if (done) return page("Email বন্ধ হয়েছে", "App-এর ভেতরে notification আগের মতোই পাবেন। Profile থেকে যেকোনো সময় email আবার চালু করা যায়।");
      return page("TSC-র email বন্ধ করবেন?", "Password-এর email ছাড়া বাকিগুলো বন্ধ হবে।", `<form method="post"><button style="padding:14px 26px;border:0;border-radius:14px;background:#c90f3b;color:#fff;font:700 17px inherit;font-family:inherit;cursor:pointer">হ্যাঁ, বন্ধ করুন</button></form>`);
    }
    if (request.method !== "GET" && foreign(request)) return json({ code: "TS403", message: "forbidden" }, 403);
    const fn = url.pathname.match(/^\/api\/rpc\/([a-z_]{3,60})$/)?.[1];
    if (fn && request.method === "POST") {
      const args = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
      const me = await session(request);
      if (!me && GUEST.has(fn)) return await forGuest(env, request, fn, args, waitUntil);
      return reply(await core(env, request).rpc(me, fn, args));
    }
    if (url.pathname === "/api/live") {
      if (request.headers.get("upgrade") !== "websocket" || foreign(request)) return json({ code: "TS403", message: "forbidden" }, 403);
      const h = new Headers(request.headers);
      h.set("x-tsc-session", (await session(request)) ?? "");
      return await core(env, request).fetch(new Request(request, { headers: h }));
    }
    if (url.pathname === "/api/upload" && request.method === "POST") return await upload(request, env, url);
    if (url.pathname === "/api/file" && request.method === "GET") return await file(request, env, url);
    if (url.pathname === "/api/note" && request.method === "GET") return await note(request, env, url);
    if (url.pathname === "/api/page" && request.method === "GET") return await page(request, env, url);
    if (url.pathname === "/api/video" && (request.method === "POST" || request.method === "PUT")) return await video(request, env, url);
    if (url.pathname === "/api/lesson" && request.method === "GET") return await lesson(request, env, url);
    return json({ error: "not found" }, 404);
  } catch (e) {
    console.error(e);
    return oops(e);
  }
};
