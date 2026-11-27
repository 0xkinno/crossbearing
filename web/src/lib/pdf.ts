/** The pre-arrival report as a PDF, built on this device. One page per deck. */
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import serifUrl from "@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff?url";
import { PSC_SOURCE, type ReportModel, type ReportRow } from "@crossbearing/core";
import { StandardFonts } from "pdf-lib";

export interface Evidence {
  /** JPEG bytes of the photo behind an item, from this device. */
  [itemId: string]: Uint8Array | undefined;
}

const W = 842;
const H = 595;
const INK = rgb(0.055, 0.106, 0.169);
const SIGNAL = rgb(0.8, 0.24, 0.05);
const COLUMNS = [
  ["Item", 40, 62],
  ["Equipment and location", 104, 210],
  ["PSC code", 316, 50],
  ["Holds until", 368, 74],
  ["Status", 446, 160],
  ["How fixed", 610, 112],
  ["Evidence", 726, 76],
] as const;

function fit(text: string, font: PDFFont, size: number, width: number): string {
  let out = text.replace(/[^\x20-\x7e -ÿ]/g, "?");
  while (out.length > 1 && font.widthOfTextAtSize(out, size) > width) out = out.slice(0, -2) + ".";
  return out;
}

export async function reportPdf(model: ReportModel, sentences: Record<string, string>, evidence: Evidence): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const display = await pdf.embedFont(await (await fetch(serifUrl)).arrayBuffer());
  const body = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const text = (p: PDFPage, s: string, x: number, y: number, size = 9, font = body, color = INK) =>
    p.drawText(s.replace(/[^\x20-\x7e -ÿ°′]/g, "?"), { x, y, size, font, color });

  const newPage = (deck: string) => {
    const p = pdf.addPage([W, H]);
    p.drawRectangle({ x: 20, y: 20, width: W - 40, height: H - 40, borderColor: INK, borderWidth: 0.8 });
    for (let x = 40; x < W - 30; x += 24) p.drawLine({ start: { x, y: H - 20 }, end: { x, y: H - 26 }, thickness: 0.5, color: INK });
    text(p, "Pre-arrival safety equipment report", 40, H - 60, 24, display);
    const s = model.ship;
    text(p, `${s.name}. Arrival ${s.etaPort}, ${s.eta}. Prepared ${model.preparedOn} by ${model.officer}.`, 40, H - 80, 10);
    const c = model.counts;
    text(
      p,
      `${c.total} items: ${c.ready} ready, ${c.open} open, ${c.twoBearings} fixed by two bearings, ${c.officer} by the officer, ${c.rectified} replaced, ${c.expired} expired, ${c.lapsing} lapsing before arrival.`,
      40,
      H - 94,
      9,
    );
    text(p, deck, 40, H - 124, 16, display);
    for (const [name, x] of COLUMNS) text(p, name, x, H - 142, 8, bold);
    p.drawLine({ start: { x: 40, y: H - 147 }, end: { x: W - 40, y: H - 147 }, thickness: 0.8, color: INK });
    return p;
  };

  const footer = (p: PDFPage) => {
    p.drawLine({ start: { x: 520, y: 64 }, end: { x: W - 40, y: 64 }, thickness: 0.6, color: INK });
    text(p, `Signature, ${model.officer}`, 520, 52, 8);
    text(p, model.notice, 40, 52, 7);
    text(p, `Codes: ${PSC_SOURCE.title}`, 40, 40, 7);
  };

  const row = async (p: PDFPage, r: ReportRow, y: number) => {
    const cells = [r.tag, `${r.itemName}, ${r.location}`, r.pscCode, r.validUntil, r.statusLabel, r.how];
    cells.forEach((value, i) => {
      const [, x, width] = COLUMNS[i]!;
      text(p, fit(value, body, 9, width - 4), x, y, 9, i === 0 ? bold : body, i === 4 && !r.ready ? SIGNAL : INK);
    });
    const sentence = sentences[r.itemId];
    if (sentence) text(p, fit(sentence, body, 8, 600), 104, y - 12, 8);
    const jpg = evidence[r.itemId];
    if (jpg) {
      const image = await pdf.embedJpg(jpg);
      const s = Math.min(70 / image.width, 26 / image.height);
      p.drawImage(image, { x: 726, y: y - 16, width: image.width * s, height: image.height * s });
    } else {
      text(p, "no photo here", 726, y, 7);
    }
    p.drawLine({ start: { x: 40, y: y - 20 }, end: { x: W - 40, y: y - 20 }, thickness: 0.3, color: INK, opacity: 0.3 });
  };

  for (const deck of model.decks) {
    let page = newPage(deck.name);
    let y = H - 162;
    for (const r of deck.rows) {
      if (y < 96) {
        footer(page);
        page = newPage(`${deck.name}, continued`);
        y = H - 162;
      }
      await row(page, r, y);
      y -= 34;
    }
    footer(page);
  }
  pdf.setTitle(`Pre-arrival report, ${model.ship.name}`);
  pdf.setAuthor(model.officer);
  return pdf.save();
}
