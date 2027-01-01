// Browser uploads to /api/upload (Pages Function → R2). Images are resized and converted to WebP first.

export type UploadKind = "avatar" | "teaching" | "video" | "community" | "material" | "brand" | "document" | "ask" | "solve" | "payment" | "note" | "preview" | "pages" | "question";

/** Read by a model that is sure of JPEG only; a photo from any phone becomes one here. */
const JPEG = new Set<UploadKind>(["solve"]);
const MAX_DIM: Partial<Record<UploadKind, number>> = { avatar: 480, teaching: 1600, community: 1600, payment: 1600, ask: 2000, solve: 1500, document: 2200, brand: 800 };

/** Downscale a photo to fit `max` px and re-encode as WebP (keeps PNG/SVG logos untouched). */
async function shrink(file: File, max: number, jpeg = false): Promise<Blob> {
  if (!jpeg && !/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return file;
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = new OffscreenCanvas(Math.round(bmp.width * scale), Math.round(bmp.height * scale));
  const ink = canvas.getContext("2d")!;
  if (jpeg) { ink.fillStyle = "#fff"; ink.fillRect(0, 0, canvas.width, canvas.height); }
  ink.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const out = await canvas.convertToBlob({ type: jpeg ? "image/jpeg" : "image/webp", quality: 0.86 });
  if (jpeg) return out;
  return out.size < file.size || scale < 1 ? out : file;
}

export async function uploadFile(kind: UploadKind, file: File): Promise<{ key: string; url: string | null }> {
  const body = MAX_DIM[kind] ? await shrink(file, MAX_DIM[kind]!, JPEG.has(kind)) : file;
  const res = await fetch(`/api/upload?kind=${kind}`, {
    method: "POST",
    headers: { "content-type": body.type || file.type },
    body,
  });
  const json = (await res.json().catch(() => ({}))) as { key?: string; url?: string | null; error?: string };
  if (!res.ok || !json.key) throw Object.assign(new Error(json.error ?? "upload failed"), { status: res.status });
  return { key: json.key, url: json.url ?? null };
}

/** Fetches a private file with the user's session and returns a temporary object URL. */
export async function privateFileUrl(key: string): Promise<string> {
  const res = await fetch(`/api/file?key=${encodeURIComponent(key)}`);
  if (!res.ok) throw new Error(`file ${res.status}`);
  return URL.createObjectURL(await res.blob());
}

export const publicMediaUrl = (key: string) => `https://media.tscmmh.bd/${key}`;

/** A free note, or a writer's and an admin's own look at a file. Sold notes open at /read/<code>. */
export async function noteFileUrl(code: string): Promise<string> {
  const res = await fetch(`/api/note?code=${encodeURIComponent(code)}`);
  if (!res.ok) throw new Error(`note ${res.status}`);
  return URL.createObjectURL(await res.blob());
}
