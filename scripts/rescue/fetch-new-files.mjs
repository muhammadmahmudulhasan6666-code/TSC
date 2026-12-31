// Downloads storage files that are new since the previous dump (GET only on the old project) into
// data-backup/<date>/storage, ready for upload-media.mjs. Usage: node … <new backup dir> <previous backup dir>
import fs from "node:fs";
import path from "node:path";
const [, , DIR, PREV] = process.argv;
const OLD = "pipxumfqykczzwcvfgua";
const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);
const load = (d) => JSON.parse(fs.readFileSync(path.join(d, "db/_storage_objects.json"), "utf8"));
const id = (o) => `${o.bucket_id}/${o.name}`;
const had = new Set(load(PREV).map(id));
const todo = load(DIR).filter((o) => !had.has(id(o)));
const keys = await (await fetch(`https://api.supabase.com/v1/projects/${OLD}/api-keys?reveal=true`, { headers: { Authorization: `Bearer ${env.SUPABASE_ACCESS_TOKEN}` } })).json();
const key = keys.find((k) => k.name === "service_role").api_key;
// Files already on R2 from earlier runs stay marked as done.
const map = path.join(DIR, "media-map.json");
if (!fs.existsSync(map)) fs.copyFileSync(path.join(PREV, "media-map.json"), map);
const res = await Promise.all(
  todo.map(async (o) => {
    const r = await fetch(`https://${OLD}.supabase.co/storage/v1/object/${o.bucket_id}/${o.name.split("/").map(encodeURIComponent).join("/")}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!r.ok) return `${r.status} ${id(o)}`;
    const buf = Buffer.from(await r.arrayBuffer());
    const size = Number(o.metadata?.size ?? buf.length);
    if (buf.length !== size) return `size mismatch ${id(o)}`;
    const f = path.join(DIR, "storage", o.bucket_id, o.name);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, buf);
    return null;
  }),
);
console.log(`downloaded ${res.filter((x) => !x).length}/${todo.length}`, res.filter(Boolean));
