// Both ends of the in-site reader: drawing a PDF into shuffled pages (an admin's browser, once), and putting a page back together.
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import { COLS, ROWS, order } from "../../workers/core/scramble";
import { call } from "./backend";
import { uploadFile } from "./upload";

export interface Opened { title: string; back: string; ready: boolean; stamp: { id: string; mail: string }; lease?: string; cols: number; rows: number; pages: [number, number][] }
export interface Todo { doc: string; title: string; src: string; preview?: string }
const WIDTH = 1440; // six tiles of 240: a multiple of 16, so the picture's own blocks never straddle two tiles

/** Cuts a picture into tiles and lays them in the order `at` (tile i of the page goes to place at[i]). */
function shuffle(from: CanvasImageSource, w: number, h: number, at: number[], back = false, to: HTMLCanvasElement = document.createElement("canvas")) {
  const tw = w / COLS, th = h / ROWS, g = (to.width = w, to.height = h, to.getContext("2d")!);
  at.forEach((p, i) => {
    const [a, b] = back ? [p, i] : [i, p];
    g.drawImage(from, (a % COLS) * tw, Math.floor(a / COLS) * th, tw, th, (b % COLS) * tw, Math.floor(b / COLS) * th, tw, th);
  });
  return to;
}

/** A note gets the two logos and the QR. A file pdf-lib cannot rewrite is read as it is: a plain page beats none. */
async function framed(raw: ArrayBuffer) {
  try {
    const [{ PDFDocument }, { frameNote }] = await Promise.all([import("pdf-lib"), import("../../workers/core/note-frame")]), doc = await PDFDocument.load(raw.slice(0));
    await frameNote(doc);
    return await doc.save();
  } catch (e) {
    console.warn("no logos on this file", e);
    return raw;
  }
}

/** Draws every page of a stored PDF, shuffles it and sends one bundle to private storage. */
export async function makePages(t: Todo, tell: (done: number, all: number) => void) {
  const res = await fetch(`/api/file?key=${encodeURIComponent(t.src)}`);
  if (!res.ok || !(res.headers.get("content-type") ?? "").includes("pdf")) throw new Error(`file ${res.status}`);
  const lib = await import("pdfjs-dist/legacy/build/pdf.min.mjs");
  lib.GlobalWorkerOptions.workerSrc = workerUrl;
  const raw = await res.arrayBuffer(), pdf = await lib.getDocument({ data: /^[BL]-/.test(t.doc) ? raw : await framed(raw), isEvalSupported: false }).promise;
  const seed = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join(""), parts: Blob[] = [], pages: number[][] = [], sheet = document.createElement("canvas");
  let at = 0;
  for (let n = 0; n < pdf.numPages; n++) {
    const page = await pdf.getPage(n + 1), one = page.getViewport({ scale: 1 }), view = page.getViewport({ scale: WIDTH / one.width }), h = Math.ceil(view.height / (ROWS * 16)) * ROWS * 16;
    sheet.width = WIDTH;
    sheet.height = h;
    const g = sheet.getContext("2d", { alpha: false })!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, WIDTH, h);
    await page.render({ canvasContext: g, viewport: view }).promise;
    const mixed = shuffle(sheet, WIDTH, h, order(seed, n)), blob = await new Promise<Blob | null>((ok) => mixed.toBlob(ok, "image/webp", 0.84));
    if (blob?.type !== "image/webp") throw new Error("this browser cannot make webp");
    parts.push(blob);
    pages.push([at, blob.size, WIDTH, h]);
    at += blob.size;
    page.cleanup();
    tell(n + 1, pdf.numPages);
  }
  await pdf.destroy();
  if (t.preview) { // an old preview, from before the two logos
    const { makePreview, notePreview } = await import("./pdf-preview"), { key } = await makePreview(raw, notePreview);
    await call("admin_note_step", { _id: t.preview, _do: "preview", _key: key });
  }
  const { key } = await uploadFile("pages", new File(parts, "pages.bin", { type: "application/octet-stream" }));
  await call("reader_save", { _p: { doc: t.doc, src: t.src, key, seed, pages } });
}

/** The reader's own mark, drawn into the picture itself: TSC ID, e-mail and the moment, across the whole page. */
function mark(g: CanvasRenderingContext2D, w: number, h: number, stamp: Opened["stamp"], n: number) {
  const text = `${stamp.id} · ${stamp.mail} · ${new Date().toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })}`, size = w / 46;
  g.save();
  g.font = `700 ${size}px sans-serif`;
  g.fillStyle = "rgba(190, 18, 60, 0.15)";
  const step = h / 6, wide = g.measureText(text).width + size * 4;
  for (let y = -step / 2 + ((n * 37) % 90); y < h + step * 2; y += step) {
    g.save();
    g.translate(0, y);
    g.rotate(-0.38);
    for (let x = -wide / 2 + ((n * 131 + y) % 200); x < w * 1.3; x += wide) g.fillText(text, x, 0);
    g.restore();
  }
  g.font = `600 ${w / 62}px sans-serif`;
  g.fillStyle = "rgba(70, 60, 64, 0.75)";
  g.textAlign = "center";
  g.fillText(`TSC · tscmmh.bd · ${text}`, w / 2, h - w / 90);
  g.restore();
}

/** One page onto the canvas. Fails with the server's code: TS409 = open elsewhere, TS429 = too fast. */
export async function drawPage(to: HTMLCanvasElement, doc: string, o: Opened, n: number, next: boolean, signal: AbortSignal) {
  const res = await fetch(`/api/page?doc=${encodeURIComponent(doc)}&n=${n}&lease=${o.lease}${next ? "&next=1" : ""}`, { headers: { "x-tsc-reader": "1" }, signal, cache: "no-store" });
  if (!res.ok) throw Object.assign(new Error("page"), { code: ((await res.json().catch(() => ({}))) as { code?: string }).code ?? `HTTP ${res.status}` });
  const place = res.headers.get("x-place")!.split(".").map(Number), pic = await createImageBitmap(new Blob([await res.arrayBuffer()], { type: "image/webp" })), [w, h] = o.pages[n];
  if (signal.aborted) return pic.close();
  shuffle(pic, w, h, place, true, to);
  pic.close();
  mark(to.getContext("2d")!, w, h, o.stamp, n);
}
