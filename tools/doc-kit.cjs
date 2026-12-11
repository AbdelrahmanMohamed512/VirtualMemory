// Small helpers for the Word documents of this project (report and presenter guide).
// One look for both: Calibri, dark text, light grey table headers, one amber accent.
"use strict";
const fs = require("fs");
const {
  AlignmentType, BorderStyle, Footer, ImageRun, LevelFormat, PageNumber, Paragraph, ShadingType,
  Table, TableCell, TableRow, TextRun, WidthType,
} = require("docx");

const INK = "1F2328", MUTED = "5B6470", LINE = "D0D5DB", SOFT = "F2F4F6", ACCENT = "E0A800", CODE_BG = "F5F6F8";
const FONT = "Calibri", MONO = "Consolas";
const PAGE_WIDTH = 9638; // A4 text width with 2 cm margins, in twentieths of a point

// "Plain **bold** and `code`" -> text runs.
function runs(text, base = {}) {
  return String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/).filter(Boolean).map((part) => {
    if (part.startsWith("**")) return new TextRun({ ...base, text: part.slice(2, -2), bold: true });
    if (part.startsWith("`")) return new TextRun({ ...base, text: part.slice(1, -1), font: MONO, size: (base.size || 22) - 2 });
    return new TextRun({ ...base, text: part });
  });
}

const p = (text, opts = {}) => new Paragraph({ children: runs(text, opts.run || {}), spacing: { after: 120, line: 300 }, ...opts.paragraph });
const h1 = (text, newPage = false) => new Paragraph({ heading: "Heading1", pageBreakBefore: newPage, children: [new TextRun(text)] });
const h2 = (text) => new Paragraph({ heading: "Heading2", children: [new TextRun(text)] });
const h3 = (text) => new Paragraph({ heading: "Heading3", children: [new TextRun(text)] });
const bullets = (items) => items.map((item) => new Paragraph({ numbering: { reference: "dots", level: 0 }, children: runs(item), spacing: { after: 60, line: 288 } }));
let listCount = 0;
// A numbered list that starts again at 1.
const numbered = (items, ref = "steps") => { const instance = ++listCount; return items.map((item) => new Paragraph({ numbering: { reference: ref, level: 0, instance }, children: runs(item), spacing: { after: 60, line: 288 } })); };
const gap = (after = 120) => new Paragraph({ children: [], spacing: { after } });

function cell(text, width, { header = false, shade = null } = {}) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    shading: header ? { type: ShadingType.CLEAR, color: "auto", fill: SOFT } : shade ? { type: ShadingType.CLEAR, color: "auto", fill: shade } : undefined,
    margins: { top: 70, bottom: 70, left: 110, right: 110 },
    children: [new Paragraph({ children: runs(text, header ? { bold: true, size: 20, color: INK } : { size: 20 }), spacing: { after: 0, line: 264 } })],
  });
}

// A simple grid: header row in light grey, thin grey lines.
function table(headers, rows, widths) {
  const total = widths.reduce((a, b) => a + b, 0);
  const line = { style: BorderStyle.SINGLE, size: 4, color: LINE };
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: widths,
    borders: { top: line, bottom: line, left: line, right: line, insideHorizontal: line, insideVertical: line },
    rows: [
      ...(headers ? [new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, widths[i], { header: true })) })] : []),
      ...rows.map((row) => new TableRow({ cantSplit: true, children: row.map((c, i) => cell(c, widths[i])) })),
    ],
  });
}

// A few lines of C++ in a light grey box.
function code(lines) {
  return lines.map((line, i) => new Paragraph({
    shading: { type: ShadingType.CLEAR, color: "auto", fill: CODE_BG },
    spacing: { after: i === lines.length - 1 ? 160 : 0, line: 250 },
    indent: { left: 160, right: 160 },
    keepNext: i < lines.length - 1,
    children: [new TextRun({ text: line.replace(/ /g, " ") || " ", font: MONO, size: 17, color: INK })],
  }));
}

// A highlighted one-paragraph note (amber line on the left).
function note(text) {
  return new Paragraph({
    children: runs(text, { size: 21 }),
    shading: { type: ShadingType.CLEAR, color: "auto", fill: "FFF8E1" },
    border: { left: { style: BorderStyle.SINGLE, size: 18, color: ACCENT, space: 8 } },
    indent: { left: 160 },
    spacing: { before: 60, after: 180, line: 288 },
  });
}

// A picture that is `widthCm` wide (height keeps the proportions), with a caption under it.
function image(file, widthCm, caption, pixelSize) {
  const [w, h] = pixelSize;
  const widthPx = Math.round(widthCm * 37.8);
  const out = [new Paragraph({
    alignment: AlignmentType.CENTER,
    keepNext: Boolean(caption),
    spacing: { before: 120, after: caption ? 60 : 200 },
    children: [new ImageRun({ type: file.endsWith(".png") ? "png" : "jpg", data: fs.readFileSync(file), transformation: { width: widthPx, height: Math.round((widthPx * h) / w) } })],
  })];
  if (caption) out.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 220 }, children: runs(caption, { size: 18, color: MUTED, italics: true }) }));
  return out;
}

function documentOptions(title, children) {
  return {
    title,
    creator: "OS project team",
    styles: {
      default: { document: { run: { font: FONT, size: 22, color: INK } } },
      paragraphStyles: [
        { id: "Title", name: "Title", basedOn: "Normal", run: { font: FONT, size: 52, bold: true, color: INK }, paragraph: { spacing: { before: 0, after: 80 }, keepNext: true } },
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 32, bold: true, color: INK }, paragraph: { spacing: { before: 360, after: 140 }, keepNext: true, outlineLevel: 0 } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 26, bold: true, color: INK }, paragraph: { spacing: { before: 260, after: 100 }, keepNext: true, outlineLevel: 1 } },
        { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 23, bold: true, color: INK }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 2 } },
      ],
    },
    numbering: {
      config: [
        { reference: "dots", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } }] },
        { reference: "steps", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 300 } } } }] },
      ],
    },
    sections: [{
      properties: { page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
          new TextRun({ text: `${title}   ·   `, size: 16, color: MUTED }),
          new TextRun({ children: [PageNumber.CURRENT], size: 16, color: MUTED }),
        ] })] }),
      },
      children,
    }],
  };
}

// Team members, in one place for every document: name, ID, part of the project.
const TEAM = [
  ["Abdelrahman Mohamed", "192400296", "Team lead: user interface, demo video"],
  ["Youssef Ashraf", "192400298", "FIFO and LRU algorithms"],
  ["Ebrahem Mohamed", "192400527", "Optimal algorithm, comparison chart"],
  ["Rokaia Ebrahem", "192400365", "Testing, written report"],
];
const TEAM_NAME = process.env.TEAM_NAME || "";
const TEAM_NO = process.env.TEAM_NO || "";

module.exports = { INK, MUTED, ACCENT, PAGE_WIDTH, TEAM, TEAM_NAME, TEAM_NO, runs, p, h1, h2, h3, bullets, numbered, gap, table, code, note, image, documentOptions };
