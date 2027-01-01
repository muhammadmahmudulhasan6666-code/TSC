import { degrees, PDFDocument } from "pdf-lib";
import { expect, test } from "vitest";
import { frameNote } from "./note-frame";

test.each([0, 90, 180, 270])("the strips go above and below a page turned by %i", async (turn) => {
  const pdf = await PDFDocument.create(), page = pdf.addPage([600, 800]);
  page.setCropBox(10, 20, 500, 700);
  page.setRotation(degrees(turn));
  await frameNote(pdf, "Licensed to T1");
  const b = page.getCropBox(), side = turn % 180 !== 0, grown = side ? b.width - 500 : b.height - 700;
  expect(side ? b.height : b.width).toBe(side ? 700 : 500); // never wider for the reader
  expect(grown).toBeGreaterThan(60);
  expect(b.x).toBeLessThanOrEqual(10);
  expect(b.y).toBeLessThanOrEqual(20);
  expect(b.x + b.width).toBeGreaterThanOrEqual(510);
  expect(b.y + b.height).toBeGreaterThanOrEqual(720);
  expect(page.getMediaBox()).toEqual(b);
  expect((await pdf.save()).length).toBeGreaterThan(15_000); // both logos and the QR are inside
});
