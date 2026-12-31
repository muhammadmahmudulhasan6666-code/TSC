"""Light WebP copies (360px) of the old site's profile photos, for lists and profile headers.
The originals stay untouched; copies live beside them on R2 as thumb/<same key>.webp.
Usage: python scripts/thumbs.py <tsc.sqlite> <out-dir>   then upload the out-dir (see the printed list)."""
import io, os, sqlite3, sys, urllib.request
from PIL import Image, ImageOps
db, out = sys.argv[1:3]
c = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
urls = {u for t in ("teacher_profiles", "student_profiles") for (u,) in c.execute(f"select profile_photo_url from {t} where profile_photo_url like 'https://media.tscmmh.bd/profile-photos/%'")}
before = after = 0
for u in sorted(urls):
    key = u.split("media.tscmmh.bd/")[1].split("?")[0]
    for n in range(4):
        try: raw = urllib.request.urlopen(urllib.request.Request(u, headers={"user-agent": "Mozilla/5.0"}), timeout=40).read(); break
        except Exception as e:
            if n == 3: raise SystemExit(f"{key}: {e}")
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw)))
    im = im.convert("RGBA" if "A" in im.getbands() or "transparency" in im.info else "RGB")
    s = 360 / min(im.size)
    if s < 1: im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    p = os.path.join(out, "thumb", key + ".webp"); os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, "WEBP", quality=80, method=6)
    before += len(raw); after += os.path.getsize(p)
print(len(urls), "photos", before // 1024, "KB ->", after // 1024, "KB")
