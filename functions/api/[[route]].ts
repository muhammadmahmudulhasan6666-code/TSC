// Cloudflare Pages Functions: authenticated uploads to R2 and access-checked private downloads.
//   POST /api/upload?kind=<kind>   body = the file (raw), Content-Type = its MIME, Authorization: Bearer <supabase jwt>
//   GET  /api/file?key=<key>       Authorization header or ?token= (for <img>/<a> links); streams a private file
// Who may read a private file is decided in the database (public.can_read_file), never here.

interface Env {
  PUBLIC_BUCKET: R2Bucket;
  PRIVATE_BUCKET: R2Bucket;
  SUPABASE_URL: string;
  SUPABASE_KEY: string;
}

type Kind = { private: boolean; max: number; types: RegExp; folder: string };
const KINDS: Record<string, Kind> = {
  avatar: { private: false, max: 3 << 20, types: /^image\/(jpeg|png|webp)$/, folder: "avatars" },
  teaching: { private: false, max: 4 << 20, types: /^image\/(jpeg|png|webp)$/, folder: "teaching" },
  video: { private: false, max: 80 << 20, types: /^video\/(mp4|webm|quicktime)$/, folder: "videos" },
  community: { private: false, max: 4 << 20, types: /^image\/(jpeg|png|webp)$/, folder: "community" },
  material: { private: false, max: 30 << 20, types: /^(application\/pdf|image\/(jpeg|png|webp))$/, folder: "materials" },
  brand: { private: false, max: 3 << 20, types: /^image\/(jpeg|png|webp)$/, folder: "brand" },
  document: { private: true, max: 10 << 20, types: /^(application\/pdf|image\/(jpeg|png|webp))$/, folder: "documents" },
  payment: { private: true, max: 6 << 20, types: /^image\/(jpeg|png|webp)$/, folder: "payments" },
  note: { private: true, max: 40 << 20, types: /^application\/pdf$/, folder: "notes" },
  question: { private: true, max: 6 << 20, types: /^(image\/(jpeg|png|webp)|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/, folder: "mathsprint" },
};
const EXT: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf",
  "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

/** Calls a Supabase RPC as the user (their JWT), so RLS/SECURITY DEFINER checks apply. */
async function rpc(env: Env, token: string, fn: string, args: Record<string, unknown>) {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: env.SUPABASE_KEY, authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(args),
  });
  const body = await res.json().catch(() => null);
  return { ok: res.ok, body };
}

async function userId(env: Env, token: string | null) {
  if (!token) return null;
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: env.SUPABASE_KEY, authorization: `Bearer ${token}` } });
  if (!res.ok) return null;
  return ((await res.json()) as { id?: string }).id ?? null;
}

/** The declared Content-Type must match the file's real first bytes (stops HTML/script uploads disguised as images). */
function looksLike(type: string, b: Uint8Array): boolean {
  const at = (o: number, ...xs: number[]) => xs.every((x, i) => b[o + i] === x);
  const ascii = (o: number, str: string) => [...str].every((c, i) => b[o + i] === c.charCodeAt(0));
  switch (type) {
    case "image/jpeg": return at(0, 0xff, 0xd8, 0xff);
    case "image/png": return at(0, 0x89, 0x50, 0x4e, 0x47);
    case "image/webp": return ascii(0, "RIFF") && ascii(8, "WEBP");
    case "application/pdf": return ascii(0, "%PDF");
    case "video/mp4": case "video/quicktime": return ascii(4, "ftyp");
    case "video/webm": return at(0, 0x1a, 0x45, 0xdf, 0xa3);
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document": return at(0, 0x50, 0x4b, 0x03, 0x04);
    default: return false;
  }
}

const bearer = (req: Request) => req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || null;

async function upload(req: Request, env: Env, url: URL) {
  const kind = KINDS[url.searchParams.get("kind") ?? ""];
  if (!kind) return json({ error: "unknown kind" }, 400);
  const token = bearer(req);
  const uid = await userId(env, token);
  if (!uid || !token) return json({ error: "login required" }, 401);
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
  const reg = await rpc(env, token, "register_upload", { _key: key, _kind: url.searchParams.get("kind"), _mime: type, _size: body.byteLength, _private: kind.private });
  if (!reg.ok) {
    await bucket.delete(key);
    return json({ error: "not allowed" }, 403);
  }
  return json({ key, url: kind.private ? null : `https://media.tscmmh.bd/${key}` });
}

async function file(req: Request, env: Env, url: URL) {
  const key = url.searchParams.get("key") ?? "";
  const token = bearer(req) ?? url.searchParams.get("token");
  if (!key || !token) return json({ error: "login required" }, 401);
  const can = await rpc(env, token, "can_read_file", { _key: key });
  if (!can.ok || can.body !== true) return json({ error: "forbidden" }, 403);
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
  const token = bearer(req) ?? url.searchParams.get("token");
  if (!code || !token) return json({ error: "login required" }, 401);
  const info = await rpc(env, token, "note_download_info", { _code: code });
  const d = info.body as { key?: string; title?: string; code?: string; email?: string; tsc_id?: string | null; name?: string | null } | null;
  if (!info.ok || !d?.key) return json({ error: "forbidden" }, 403);
  const obj = await env.PRIVATE_BUCKET.get(d.key);
  if (!obj) return json({ error: "not found" }, 404);
  const { PDFDocument, StandardFonts, rgb, degrees } = await import("pdf-lib");
  const pdf = await PDFDocument.load(await obj.arrayBuffer(), { ignoreEncryption: true });
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  // Standard PDF fonts are Latin-only: stamp ASCII identity (TSC ID + email), never a Bangla name.
  const ascii = (s?: string | null) => (s ?? "").replace(/[^\x20-\x7E]/g, "").trim();
  const who = [ascii(d.tsc_id), ascii(d.email)].filter(Boolean).join(" · ");
  const stamp = `${who} · ${new Date().toISOString().slice(0, 10)} · TSC MyNotes ${ascii(d.code)}`;
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    const size = Math.max(10, Math.min(width, height) / 32);
    page.drawText(stamp, { x: width * 0.12, y: height * 0.3, size, font, color: rgb(0.8, 0.1, 0.2), opacity: 0.12, rotate: degrees(35) });
    page.drawText(`Licensed to ${who} — sharing is not allowed`, { x: 24, y: 14, size: 7, font, color: rgb(0.4, 0.4, 0.4), opacity: 0.8 });
  }
  pdf.setTitle(d.title ? ascii(d.title) || "TSC MyNotes" : "TSC MyNotes");
  pdf.setAuthor("TSC — tscmmh.bd");
  pdf.setSubject(`Licensed to ${who}`);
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

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  try {
    if (url.pathname === "/api/upload" && request.method === "POST") return await upload(request, env, url);
    if (url.pathname === "/api/file" && request.method === "GET") return await file(request, env, url);
    if (url.pathname === "/api/note" && request.method === "GET") return await note(request, env, url);
    return json({ error: "not found" }, 404);
  } catch (e) {
    console.error(e);
    return json({ error: "server error" }, 500);
  }
};
