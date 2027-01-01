import { uploadFile } from "./upload";

/** Five pages of a big note, one or two of a small one. Kept in step with workers/core/thirst.ts. */
export const previewPages = (pages: number) => (pages >= 15 ? 5 : pages >= 5 ? 2 : 1);

/** The first pages of a PDF with a mark across them, made in this browser and uploaded as a public preview. */
export async function makePreview(pdf: ArrayBuffer, pagesOf: (total: number) => number): Promise<{ key: string; pages: number }> {
  const { PDFDocument, StandardFonts, degrees, rgb } = await import("pdf-lib");
  const src = await PDFDocument.load(pdf, { ignoreEncryption: true }), out = await PDFDocument.create(), total = src.getPageCount();
  const pages = await out.copyPages(src, [...Array(Math.min(total, pagesOf(total))).keys()]), font = await out.embedFont(StandardFonts.HelveticaBold);
  for (const p of pages) {
    out.addPage(p);
    const { width, height } = p.getSize(), size = Math.min(width, height) / 9;
    for (const y of [0.2, 0.5, 0.8]) p.drawText("TSC Preview", { x: width * 0.16, y: height * y - size, size, font, color: rgb(0.79, 0.06, 0.23), opacity: 0.2, rotate: degrees(25) });
  }
  const file = new File([(await out.save()) as BlobPart], "preview.pdf", { type: "application/pdf" });
  return { key: (await uploadFile("preview", file)).key, pages: total };
}
