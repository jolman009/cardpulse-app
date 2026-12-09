import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFImage,
  type PDFPage,
  type RGB,
} from "pdf-lib";
import { VERIFICATION_LABEL, cardTitle } from "@/lib/cards";
import { gradeLabel, topRows, type PortfolioReport, type ReportRow } from "@/lib/report";

const W = 612;
const H = 792;
const M = 48;
const RIGHT = W - M;
const INK = rgb(0.07, 0.09, 0.11);
const MUTED = rgb(0.4, 0.44, 0.48);
const LINE = rgb(0.86, 0.88, 0.9);
const SOFT = rgb(0.955, 0.965, 0.975);
const ACCENT = rgb(0, 0.58, 0.44);
const LOSS = rgb(0.8, 0.27, 0.22);
const TOP_HOLDINGS = 10;

export const DISCLAIMER =
  "Values in this report are estimates from AI, eBay asking prices or the owner's own entries. They are not sold prices or a professional appraisal, and CardPulse does not authenticate cards. An insurer may require an independent appraisal.";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

type TextOpts = {
  font?: PDFFont;
  size?: number;
  color?: RGB;
  max?: number;
  align?: "left" | "right";
};

export type ReportPdfOptions = {
  generatedAt: Date;
  owner?: string;
  /** JPEG bytes of card fronts keyed by card id; missing photos leave an empty frame. */
  photos?: Map<string, Uint8Array>;
};

export async function buildReportPdf(report: PortfolioReport, opts: ReportPdfOptions) {
  const doc = await PDFDocument.create();
  doc.setTitle("CardPulse portfolio valuation report");
  doc.setCreator("CardPulse");
  doc.setCreationDate(opts.generatedAt);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  // Standard PDF fonts only cover Latin-1; anything else would make drawText throw.
  const supported = new Set(regular.getCharacterSet());
  const clean = (s: string) =>
    [...s.replace(/\s+/g, " ").trim()]
      .map((ch) => (supported.has(ch.codePointAt(0) ?? 0) ? ch : "?"))
      .join("");
  const fit = (s: string, font: PDFFont, size: number, max: number) => {
    let t = clean(s);
    if (font.widthOfTextAtSize(t, size) <= max) return t;
    while (t.length > 1 && font.widthOfTextAtSize(`${t}...`, size) > max) t = t.slice(0, -1);
    return `${t.trimEnd()}...`;
  };
  const wrap = (s: string, font: PDFFont, size: number, max: number) => {
    const lines: string[] = [];
    let cur = "";
    for (const word of clean(s).split(" ")) {
      const next = cur ? `${cur} ${word}` : word;
      if (cur && font.widthOfTextAtSize(next, size) > max) {
        lines.push(cur);
        cur = word;
      } else cur = next;
    }
    if (cur) lines.push(cur);
    return lines;
  };

  let page: PDFPage = doc.addPage([W, H]);
  let y = H - M;
  let onNewPage: (() => void) | null = null;
  const newPage = () => {
    page = doc.addPage([W, H]);
    y = H - M;
    onNewPage?.();
  };
  const ensure = (height: number) => {
    if (y - height < M + 22) newPage();
  };
  const text = (s: string, x: number, yy: number, o: TextOpts = {}) => {
    const font = o.font ?? regular;
    const size = o.size ?? 9;
    const t = o.max ? fit(s, font, size, o.max) : clean(s);
    const dx = o.align === "right" ? x - font.widthOfTextAtSize(t, size) : x;
    page.drawText(t, { x: dx, y: yy, size, font, color: o.color ?? INK });
  };
  const rule = (yy: number, color = LINE) =>
    page.drawLine({ start: { x: M, y: yy }, end: { x: RIGHT, y: yy }, thickness: 0.6, color });
  const heading = (s: string) => {
    ensure(40);
    text(s.toUpperCase(), M, y, { font: bold, size: 8.5, color: ACCENT });
    y -= 8;
    rule(y);
    y -= 14;
  };

  // ---- Cover header
  page.drawRectangle({ x: 0, y: H - 6, width: W, height: 6, color: ACCENT });
  text("CARDPULSE", M, y - 6, { font: bold, size: 10, color: ACCENT });
  text("Portfolio valuation report", M, y - 32, { font: bold, size: 22 });
  const dateText = opts.generatedAt.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  text(
    [`Generated ${dateText}`, opts.owner ? `Prepared for ${opts.owner}` : ""]
      .filter(Boolean)
      .join("  |  "),
    M,
    y - 48,
    {
      size: 9,
      color: MUTED,
      max: RIGHT - M,
    },
  );
  y -= 68;

  // ---- Summary tiles
  const gap = 8;
  const tileW = (RIGHT - M - gap * 3) / 4;
  const tileH = 56;
  const gain = report.gain;
  const tiles: { label: string; value: string; note: string; color?: RGB }[] = [
    {
      label: "Estimated value",
      value: money(report.totalValue),
      note: `${report.valuedCount} of ${report.cardCount} cards valued`,
    },
    {
      label: "Cards",
      value: String(report.cardCount),
      note: `${report.gradedCount} graded, ${report.rawCount} raw`,
    },
    {
      label: "Cost basis",
      value: report.costedCount ? money(report.costBasis) : "-",
      note: `${report.costedCount} cards with a cost`,
    },
    {
      label: "Gain / loss on cost",
      value: gain == null ? "-" : `${gain >= 0 ? "+" : "-"}${money(Math.abs(gain))}`,
      note:
        gain == null || !report.costBasis
          ? "No purchase prices yet"
          : `${((gain / report.costBasis) * 100).toFixed(1)}% on cards with a cost`,
      ...(gain == null ? {} : { color: gain >= 0 ? ACCENT : LOSS }),
    },
  ];
  tiles.forEach((t, i) => {
    const x = M + i * (tileW + gap);
    page.drawRectangle({
      x,
      y: y - tileH,
      width: tileW,
      height: tileH,
      color: SOFT,
      borderColor: LINE,
      borderWidth: 0.6,
    });
    text(t.label.toUpperCase(), x + 8, y - 14, { size: 6.5, color: MUTED, font: bold });
    text(t.value, x + 8, y - 33, { size: 13, font: bold, max: tileW - 16, color: t.color ?? INK });
    text(t.note, x + 8, y - 46, { size: 6.5, color: MUTED, max: tileW - 16 });
  });
  y -= tileH + 16;

  text(
    `Graded cards: ${money(report.gradedValue)}   |   Raw cards: ${money(report.rawValue)}`,
    M,
    y,
    { size: 9, color: MUTED },
  );
  y -= 16;

  // ---- Disclaimer
  const noteLines = wrap(DISCLAIMER, regular, 8, RIGHT - M - 20);
  const noteH = noteLines.length * 11 + 12;
  page.drawRectangle({ x: M, y: y - noteH, width: RIGHT - M, height: noteH, color: SOFT });
  page.drawRectangle({ x: M, y: y - noteH, width: 3, height: noteH, color: ACCENT });
  noteLines.forEach((l, i) => text(l, M + 12, y - 15 - i * 11, { size: 8, color: MUTED }));
  y -= noteH + 22;

  // ---- Breakdown tables, side by side
  const colW = (RIGHT - M - 20) / 2;
  const table = (title: string, rows: ReportRow[], x: number, top: number) => {
    let yy = top;
    text(title.toUpperCase(), x, yy, { font: bold, size: 8.5, color: ACCENT });
    yy -= 8;
    page.drawLine({
      start: { x, y: yy },
      end: { x: x + colW, y: yy },
      thickness: 0.6,
      color: LINE,
    });
    yy -= 13;
    for (const r of rows) {
      text(r.label, x, yy, { size: 9, max: colW - 120 });
      text(`${r.count} ${r.count === 1 ? "card" : "cards"}`, x + colW - 70, yy, {
        size: 8,
        color: MUTED,
        align: "right",
      });
      text(money(r.value), x + colW, yy, { size: 9, font: bold, align: "right" });
      yy -= 14;
    }
    return yy;
  };
  const sportRows = topRows(report.bySport, 8);
  const gradeRows = topRows(report.byGrade, 8);
  ensure(Math.max(sportRows.length, gradeRows.length) * 14 + 30);
  const endA = table("Value by sport", sportRows, M, y);
  const endB = table("Value by grade", gradeRows, M + colW + 20, y);
  y = Math.min(endA, endB) - 12;

  // ---- Top holdings
  const images = new Map<string, PDFImage>();
  const top = report.holdings.filter((c) => c.estimated_value != null).slice(0, TOP_HOLDINGS);
  for (const c of top) {
    const bytes = opts.photos?.get(c.id);
    if (!bytes) continue;
    try {
      images.set(c.id, await doc.embedJpg(bytes));
    } catch {
      // unreadable photo: leave the frame empty rather than fail the report
    }
  }
  if (top.length) {
    heading(`Top holdings (${top.length})`);
    const rowH = 44;
    top.forEach((c, i) => {
      ensure(rowH);
      const frame = { x: M + 18, y: y - 30, width: 27, height: 38 };
      text(String(i + 1), M, y - 14, { size: 9, color: MUTED, font: bold });
      page.drawRectangle({ ...frame, color: SOFT, borderColor: LINE, borderWidth: 0.5 });
      const img = images.get(c.id);
      if (img) {
        const s = Math.min(frame.width / img.width, frame.height / img.height);
        const w = img.width * s;
        const h = img.height * s;
        page.drawImage(img, {
          x: frame.x + (frame.width - w) / 2,
          y: frame.y + (frame.height - h) / 2,
          width: w,
          height: h,
        });
      }
      const tx = M + 56;
      text(c.player, tx, y - 8, { font: bold, size: 10, max: RIGHT - tx - 100 });
      text(
        [cardTitle(c), c.card_number ? `#${c.card_number}` : "", c.category ?? ""]
          .filter(Boolean)
          .join("  |  "),
        tx,
        y - 20,
        {
          size: 8,
          color: MUTED,
          max: RIGHT - tx - 100,
        },
      );
      text(`${gradeLabel(c)}  |  ${VERIFICATION_LABEL[c.verification]}`, tx, y - 31, {
        size: 8,
        color: MUTED,
        max: RIGHT - tx - 100,
      });
      text(money(Number(c.estimated_value)), RIGHT, y - 10, {
        font: bold,
        size: 11,
        align: "right",
      });
      text("estimate", RIGHT, y - 21, { size: 7, color: MUTED, align: "right" });
      y -= rowH;
    });
  }

  // ---- Full inventory
  const col = {
    num: M,
    card: M + 20,
    grade: M + 258,
    status: M + 364,
    cost: M + 466,
    value: RIGHT,
  };
  const tableHead = () => {
    text("#", col.num, y, { size: 7, font: bold, color: MUTED });
    text("CARD", col.card, y, { size: 7, font: bold, color: MUTED });
    text("GRADE / CERT", col.grade, y, { size: 7, font: bold, color: MUTED });
    text("STATUS", col.status, y, { size: 7, font: bold, color: MUTED });
    text("COST", col.cost, y, { size: 7, font: bold, color: MUTED, align: "right" });
    text("EST. VALUE", col.value, y, { size: 7, font: bold, color: MUTED, align: "right" });
    y -= 6;
    rule(y);
    y -= 13;
  };
  if (report.holdings.length) {
    newPage();
    heading(`Full inventory (${report.cardCount} ${report.cardCount === 1 ? "card" : "cards"})`);
    tableHead();
    onNewPage = tableHead;
    report.holdings.forEach((c, i) => {
      ensure(24);
      text(String(i + 1), col.num, y, { size: 8, color: MUTED });
      text(c.player, col.card, y, { size: 8.5, font: bold, max: col.grade - col.card - 8 });
      text(
        [cardTitle(c), c.card_number ? `#${c.card_number}` : "", c.category ?? ""]
          .filter(Boolean)
          .join("  |  "),
        col.card,
        y - 10,
        {
          size: 7,
          color: MUTED,
          max: col.grade - col.card - 8,
        },
      );
      text(gradeLabel(c), col.grade, y, { size: 8.5, max: col.status - col.grade - 8 });
      if (c.cert_number)
        text(`Cert ${c.cert_number}`, col.grade, y - 10, {
          size: 7,
          color: MUTED,
          max: col.status - col.grade - 8,
        });
      text(VERIFICATION_LABEL[c.verification], col.status, y, { size: 8, max: 60 });
      text(c.purchase_price == null ? "-" : money(Number(c.purchase_price)), col.cost, y, {
        size: 8.5,
        align: "right",
      });
      text(
        c.estimated_value == null ? "Not valued" : money(Number(c.estimated_value)),
        col.value,
        y,
        { size: 8.5, font: bold, align: "right" },
      );
      y -= 16;
      rule(y, SOFT);
      y -= 11;
    });
    onNewPage = null;
    ensure(20);
    text("Total", col.card, y, { size: 9, font: bold });
    text(report.costedCount ? money(report.costBasis) : "-", col.cost, y, {
      size: 9,
      font: bold,
      align: "right",
    });
    text(money(report.totalValue), col.value, y, { size: 9, font: bold, align: "right" });
  }

  // ---- Footers
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    page = p;
    rule(M - 8);
    text(
      "CardPulse  |  cardpulse.app  |  Estimates only, not a professional appraisal",
      M,
      M - 20,
      { size: 7, color: MUTED },
    );
    text(`Page ${i + 1} of ${pages.length}`, RIGHT, M - 20, {
      size: 7,
      color: MUTED,
      align: "right",
    });
  });

  return { bytes: await doc.save(), pages: pages.length };
}
