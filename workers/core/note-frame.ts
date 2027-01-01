import { degrees, rgb, StandardFonts, type PDFDocument, type PDFPage } from "pdf-lib";
import { MYNOTES_JPG, QR_PNG, TSC_JPG } from "./note-marks";

/**
 * TSC's logo top left, MyNotes' logo top right and the MyNotes QR at the foot of every page.
 * The page grows by two strips, so nothing the writer made is covered. `line` is small Latin text beside the QR.
 */
export async function frameNote(pdf: PDFDocument, line?: string, pages: PDFPage[] = pdf.getPages()) {
  const [tsc, my, qr, bold, plain] = await Promise.all([pdf.embedJpg(TSC_JPG), pdf.embedJpg(MYNOTES_JPG), pdf.embedPng(QR_PNG), pdf.embedFont(StandardFonts.HelveticaBold), pdf.embedFont(StandardFonts.Helvetica)]);
  const ink = rgb(0.13, 0.1, 0.11), soft = rgb(0.42, 0.37, 0.39), red = rgb(0.75, 0.07, 0.24);
  for (const page of pages) {
    const b = page.getCropBox(), turn = ((page.getRotation().angle % 360) + 360) % 360, side = turn % 180 !== 0;
    const w = side ? b.height : b.width, h = side ? b.width : b.height, u = Math.min(w, h * 1.5) / 100, head = u * 8, foot = u * 11.5;
    // (x, y) as the reader sees the page, from the lower left corner of the writer's own sheet
    const at = (x: number, y: number) =>
      turn === 90 ? { x: b.x + b.width - y, y: b.y + x } : turn === 180 ? { x: b.x + b.width - x, y: b.y + b.height - y } : turn === 270 ? { x: b.x + y, y: b.y + b.height - x } : { x: b.x + x, y: b.y + y };
    const p = at(0, -foot), q = at(w, h + head), box = [Math.min(p.x, q.x), Math.min(p.y, q.y), Math.abs(p.x - q.x), Math.abs(p.y - q.y)] as const;
    page.setMediaBox(...box);
    for (const set of ["setCropBox", "setBleedBox", "setTrimBox", "setArtBox"] as const) page[set](...box);
    const rotate = degrees(turn), fill = (x: number, y: number, width: number, height: number, color = rgb(1, 1, 1)) => page.drawRectangle({ ...at(x, y), width, height, color, rotate });
    const text = (s: string, x: number, y: number, size: number, font = bold, color = ink, right = false) => page.drawText(s, { ...at(right ? x - font.widthOfTextAtSize(s, size) : x, y), size, font, color, rotate });
    const edge = u * 4, logo = u * 6;
    fill(0, h, w, head);
    fill(0, -foot, w, foot);
    fill(edge, h + u * 0.3, w - edge * 2, u * 0.16, red);
    fill(edge, -u * 0.5, w - edge * 2, u * 0.16, red);
    page.drawImage(tsc, { ...at(edge, h + u * 1.2), width: logo, height: logo, rotate });
    page.drawImage(my, { ...at(w - edge - logo, h + u * 1.2), width: logo, height: logo, rotate });
    text("TSC", edge + logo + u * 1.2, h + u * 4.3, u * 2.4);
    text("Trust | Success | Care", edge + logo + u * 1.2, h + u * 2.2, u * 1.35, plain, soft);
    text("MyNotes", w - edge - logo - u * 1.2, h + u * 4.3, u * 2.4, bold, ink, true);
    text("tscmmh.bd/mynotes", w - edge - logo - u * 1.2, h + u * 2.2, u * 1.35, plain, soft, true);
    page.drawImage(qr, { ...at(w - edge - u * 9, -u * 10), width: u * 9, height: u * 9, rotate });
    text("More notes on TSC MyNotes", edge, -u * 4, u * 1.9);
    text("Scan the code, or open tscmmh.bd/mynotes", edge, -u * 6.3, u * 1.45, plain, soft);
    if (line) text(line, edge, -u * 8.4, Math.min(u * 1.2, ((w - edge * 2 - u * 11) / plain.widthOfTextAtSize(line, 100)) * 100), plain, soft);
  }
}
