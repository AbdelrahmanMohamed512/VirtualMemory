// Builds the presentation: docs/Presentation.pptx
//   node tools/make-deck.cjs      (needs pptxgenjs and sharp on NODE_PATH)
"use strict";
const path = require("path");
const pptxgen = require("pptxgenjs");
const sharp = require("sharp");
const { simulate } = require("../app/algorithms.js");

const ROOT = path.resolve(__dirname, "..");
const SHOT = (file) => path.join(ROOT, "docs/screenshots", file);
const OUT = path.join(ROOT, "docs/Presentation.pptx");

const TEAM = [
  ["Abdelrahman Mohamed", "192400296", "Team lead: user interface, demo video"],
  ["Youssef Ashraf", "192400298", "FIFO and LRU algorithms"],
  ["Ebrahem Mohamed", "192400527", "Optimal algorithm, comparison chart"],
  ["Rokaia Ebrahem", "192400365", "Testing, written report"],
];
const TEAM_LINE = [process.env.TEAM_NO && `Team ${process.env.TEAM_NO}`, process.env.TEAM_NAME].filter(Boolean).join("  ·  ");

// The same colours as the app: red = fault, green = hit, one colour per algorithm.
const C = {
  ink: "1B1E27", muted: "646B7A", line: "E3E1DA", soft: "F4F3EF", white: "FFFFFF", accent: "3B4FD8",
  fault: "D63C3C", faultSoft: "FDE8E6", hit: "23905A", hitSoft: "E3F4EA",
  FIFO: "D9822B", LRU: "138A9C", OPTIMAL: "7A4FE0",
};
const FONT = "Segoe UI", MONO = "Consolas", M = 0.7, W = 13.333;

async function picture(file, crop) {
  let image = sharp(file);
  if (crop) image = image.extract(crop);
  const png = await image.png({ compressionLevel: 9 }).toBuffer();
  const meta = await sharp(png).metadata();
  return { data: "image/png;base64," + png.toString("base64"), w: meta.width, h: meta.height };
}
const fit = (img, box) => {
  const s = Math.min(box.w / img.w, box.h / img.h);
  return { x: box.x + (box.w - img.w * s) / 2, y: box.y + (box.h - img.h * s) / 2, w: img.w * s, h: img.h * s };
};

async function main() {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.title = "Virtual Memory Management Simulator";
  pres.author = TEAM_LINE || "OS project team";
  pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
  const S = pres.shapes;

  pres.defineSlideMaster({
    title: "Content", background: { color: C.white },
    objects: [{ text: { text: "Virtual Memory Simulator  ·  Operating Systems", options: { x: M, y: 7.0, w: 7, h: 0.28, fontSize: 10, color: C.muted, fontFace: FONT, margin: 0 } } }],
    slideNumber: { x: 12.03, y: 7.0, w: 0.6, h: 0.28, fontSize: 10, color: C.muted, fontFace: FONT, align: "right", margin: 0 },
  });

  const T = (slide, text, opts) => slide.addText(text, Object.assign({ isTextBox: true, margin: 0, fontFace: FONT, fontSize: 18, color: C.ink, valign: "top" }, opts));
  const box = (slide, x, y, w, h, fill = C.soft, line = null) => slide.addShape(S.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.1, fill: { color: fill }, line: { color: line || fill, width: 1 } });
  const content = (kicker, title, color = C.accent) => {
    const slide = pres.addSlide({ masterName: "Content" });
    T(slide, kicker.toUpperCase(), { x: M, y: 0.5, w: 11.9, h: 0.3, fontSize: 12, bold: true, color, charSpacing: 2 });
    T(slide, title, { x: M, y: 0.85, w: 11.9, h: 0.8, fontSize: 32, bold: true });
    return slide;
  };
  // A memory cell: a rounded square with a page number.
  const cell = (slide, x, y, text, { fill = C.white, line = C.line, color = C.ink, size = 0.62, fontSize = 22 } = {}) => {
    box(slide, x, y, size, size, fill, line);
    T(slide, String(text), { x, y, w: size, h: size, align: "center", valign: "middle", fontFace: MONO, fontSize, bold: true, color });
  };
  const bullets = (slide, items, opts) => T(slide, items.map((t, i) => ({ text: t, options: { bullet: { indent: 18 }, breakLine: i < items.length - 1 } })),
    Object.assign({ fontSize: 18, paraSpaceAfter: 10 }, opts));

  // ---- 1. Title ----
  {
    const slide = pres.addSlide();
    slide.background = { color: C.ink };
    // the logo: four memory cells
    [[C.white, 0], [C.fault, 1], [C.hit, 2], [C.white, 3]].forEach(([color, i]) =>
      slide.addShape(S.ROUNDED_RECTANGLE, { x: M + (i % 2) * 0.42, y: 0.9 + Math.floor(i / 2) * 0.42, w: 0.34, h: 0.34, rectRadius: 0.06, fill: { color }, line: { color } }));
    T(slide, "OPERATING SYSTEMS  ·  CHAPTER 6", { x: M, y: 2.0, w: 11, h: 0.35, fontSize: 14, bold: true, color: "9AA3FF", charSpacing: 2 });
    T(slide, "Virtual Memory Management Simulator", { x: M, y: 2.45, w: 12.0, h: 0.85, fontSize: 40, bold: true, color: C.white, fit: "shrink" });
    T(slide, "Page replacement with FIFO, LRU and Optimal", { x: M, y: 3.4, w: 11, h: 0.6, fontSize: 24, color: "C9CCD6" });
    if (TEAM_LINE) T(slide, TEAM_LINE, { x: M, y: 4.15, w: 11, h: 0.4, fontSize: 18, bold: true, color: C.white });
    TEAM.forEach(([name, id], i) => {
      const x = M + (i % 2) * 4.6, y = 5.05 + Math.floor(i / 2) * 0.75;
      T(slide, name, { x, y, w: 4.4, h: 0.36, fontSize: 18, bold: true, color: C.white });
      T(slide, id, { x, y: y + 0.36, w: 4.4, h: 0.3, fontSize: 13, color: "9AA0AD" });
    });
  }

  // ---- 2. The problem ----
  {
    const slide = content("The problem", "Programs are bigger than RAM");
    T(slide, "Virtual memory splits a program into pages and RAM into frames. Only the pages that are needed now are kept in RAM; the rest stay on the disk.",
      { x: M, y: 1.85, w: 11.9, h: 0.9, fontSize: 20, color: C.muted });
    const cards = [
      ["Page hit", "The page is already in a frame. It is used straight away.", C.hit, C.hitSoft],
      ["Page fault", "The page is not in RAM. The OS loads it from the disk, which is very slow.", C.fault, C.faultSoft],
      ["Page replacement", "RAM is full, so the OS must choose a page to remove: the victim.", C.accent, "ECEFFE"],
    ];
    cards.forEach(([title, text, color, fill], i) => {
      const x = M + i * 4.05;
      box(slide, x, 3.1, 3.8, 2.9, fill);
      slide.addShape(S.RECTANGLE, { x, y: 3.1, w: 3.8, h: 0.1, fill: { color }, line: { color } });
      T(slide, title, { x: x + 0.3, y: 3.5, w: 3.2, h: 0.5, fontSize: 24, bold: true, color });
      T(slide, text, { x: x + 0.3, y: 4.15, w: 3.2, h: 1.6, fontSize: 17 });
    });
    T(slide, "Goal of a good algorithm: as few page faults as possible.", { x: M, y: 6.3, w: 11.9, h: 0.45, fontSize: 20, bold: true });
  }

  // ---- 3. What we built ----
  {
    const slide = content("Our project", "What the simulator does");
    const must = ["Simulates FIFO, LRU and Optimal", "Shows the frame contents after each page request", "Counts the total page faults and page hits"];
    const extra = ["Plays the steps one by one and explains each one", "Compares the three algorithms side by side", "Draws faults vs number of frames and finds Belady's anomaly", "Runs in any browser: open one file, nothing to install"];
    T(slide, "REQUIRED", { x: M, y: 1.95, w: 5.8, h: 0.3, fontSize: 12, bold: true, color: C.hit, charSpacing: 2 });
    must.forEach((t, i) => {
      box(slide, M, 2.35 + i * 1.05, 5.8, 0.85, C.hitSoft);
      T(slide, "✓", { x: M + 0.25, y: 2.35 + i * 1.05, w: 0.4, h: 0.85, valign: "middle", fontSize: 22, bold: true, color: C.hit });
      T(slide, t, { x: M + 0.8, y: 2.35 + i * 1.05, w: 4.8, h: 0.85, valign: "middle", fontSize: 18, bold: true });
    });
    T(slide, "EXTRA", { x: 7.0, y: 1.95, w: 5.6, h: 0.3, fontSize: 12, bold: true, color: C.accent, charSpacing: 2 });
    bullets(slide, extra, { x: 7.0, y: 2.45, w: 5.6, h: 3.8, fontSize: 18, paraSpaceAfter: 16 });
  }

  // ---- 4-6. One slide per algorithm, on the same situation ----
  // Textbook string, 3 frames, step 6: memory holds 2 0 1 and page 3 is requested.
  const algoSlide = (key, title, rule, label, info, pros, cons) => {
    const textbook = simulate(key, [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1], 3);
    const victim = textbook.steps[5].victim;   // step 6: Optimal needs the whole string to see the future
    const slide = content(title.full, title.short, C[key]);
    T(slide, rule, { x: M, y: 1.85, w: 11.9, h: 0.6, fontSize: 22, bold: true, color: C[key] });

    box(slide, M, 2.7, 6.5, 3.9, C.soft);
    T(slide, "Example: memory is full (2, 0, 1) and page 3 is requested", { x: M + 0.3, y: 2.9, w: 6, h: 0.35, fontSize: 14, bold: true, color: C.muted });
    T(slide, "Requests so far:  7  0  1  2  0  → 3", { x: M + 0.3, y: 3.3, w: 6, h: 0.35, fontSize: 15, fontFace: MONO });
    T(slide, label, { x: M + 2.1, y: 3.85, w: 3.6, h: 0.3, fontSize: 13, bold: true, color: C.muted });
    [2, 0, 1].forEach((page, i) => {
      const y = 4.2 + i * 0.75;
      const out = page === victim;
      T(slide, `Frame ${i + 1}`, { x: M + 0.3, y, w: 1.0, h: 0.6, valign: "middle", fontSize: 13, color: C.muted });
      cell(slide, M + 1.3, y, page, out ? { fill: C.faultSoft, line: "F0A8A3", color: C.fault } : {});
      T(slide, info[page], { x: M + 2.1, y, w: 2.75, h: 0.6, valign: "middle", fontSize: 15, fontFace: MONO });
      if (out) T(slide, "← victim", { x: M + 4.95, y, w: 1.4, h: 0.6, valign: "middle", fontSize: 16, bold: true, color: C.fault });
    });

    T(slide, "+  " + pros, { x: 7.6, y: 2.8, w: 5.0, h: 1.4, fontSize: 18, color: C.ink });
    T(slide, "−  " + cons, { x: 7.6, y: 4.3, w: 5.0, h: 1.6, fontSize: 18, color: C.ink });
    slide.addShape(S.RECTANGLE, { x: 7.35, y: 2.85, w: 0.06, h: 0.9, fill: { color: C.hit }, line: { color: C.hit } });
    slide.addShape(S.RECTANGLE, { x: 7.35, y: 4.35, w: 0.06, h: 1.2, fill: { color: C.fault }, line: { color: C.fault } });
    T(slide, `Textbook example, 3 frames: ${textbook.faults} page faults`,
      { x: 7.6, y: 6.05, w: 5.3, h: 0.4, fontSize: 17, bold: true, color: C[key] });
  };
  algoSlide("FIFO", { full: "Algorithm 1 · First In, First Out", short: "FIFO" }, "Remove the page that was loaded first (the oldest).", "loaded at step",
    { 2: "step 4", 0: "step 2  (oldest)", 1: "step 3" }, "Very simple: the OS only needs a queue.", "Can remove a page that is still used a lot, and suffers from Belady's anomaly.");
  algoSlide("LRU", { full: "Algorithm 2 · Least Recently Used", short: "LRU" }, "Remove the page that was used longest ago.", "last used at step",
    { 2: "step 4", 0: "step 5", 1: "step 3  (oldest)" }, "Close to Optimal in practice, and no Belady's anomaly.", "The OS must record when every page was used, which costs time or hardware.");
  algoSlide("OPTIMAL", { full: "Algorithm 3 · OPT", short: "Optimal" }, "Remove the page that will not be needed for the longest time.", "next used at step",
    { 2: "step 9", 0: "step 7", 1: "step 14  (farthest)" }, "The fewest page faults possible.", "Needs to know the future, so a real OS cannot use it. It is the yardstick for the others.");

  // ---- 7. The simulator ----
  {
    const slide = content("The simulator", "One screen: input, statistics, frame table, explanation");
    const img = await picture(SHOT("1-simulate-fifo.png"));
    const r = fit(img, { x: M, y: 1.85, w: 11.9, h: 5.0 });
    slide.addImage({ data: img.data, ...r });
    slide.addShape(S.ROUNDED_RECTANGLE, { ...r, rectRadius: 0.05, fill: { type: "none" }, line: { color: C.line, width: 1 } });
  }

  // ---- 8. Reading the frame table ----
  {
    const slide = content("Frame contents after each request", "Reading the frame table");
    const img = await picture(SHOT("2-frame-table.png"), { left: 0, top: 0, width: 1250, height: 816 });
    const r = fit(img, { x: M, y: 1.8, w: 8.3, h: 4.9 });
    slide.addShape(S.ROUNDED_RECTANGLE, { ...r, rectRadius: 0.05, fill: { type: "none" }, line: { color: C.line, width: 1 } });
    slide.addImage({ data: img.data, ...r });
    const keys = [
      [C.faultSoft, "F0A8A3", "Pink cell", "page loaded by a page fault"],
      [C.hitSoft, "8FD0AB", "Green cell", "page found: a page hit"],
      [C.accent, C.accent, "Blue column", "the current request"],
      [C.fault, C.fault, "F / H", "fault or hit for each request"],
      [C.white, C.line, "Removed", "the victim page (crossed out)"],
    ];
    keys.forEach(([fill, line, title, text], i) => {
      const y = 2.0 + i * 0.95;
      box(slide, 9.35, y + 0.05, 0.45, 0.45, fill, line);
      T(slide, title, { x: 9.95, y, w: 2.9, h: 0.32, fontSize: 16, bold: true });
      T(slide, text, { x: 9.95, y: y + 0.32, w: 2.9, h: 0.5, fontSize: 14, color: C.muted });
    });
  }

  // ---- 9. The code ----
  {
    const slide = content("How it works inside", "One loop, three ways to choose the victim");
    const code = (x, y, w, h, lines, title) => {
      box(slide, x, y, w, h, C.soft);
      if (title) T(slide, title, { x: x + 0.3, y: y + 0.2, w: w - 0.6, h: 0.3, fontSize: 13, bold: true, color: C.muted });
      const runs = lines.map((line, i) => {
        const end = i < lines.length - 1;
        const cut = line.indexOf("//");
        const keep = (s) => s.replace(/^ +/, (sp) => " ".repeat(sp.length));
        return cut < 0 ? [{ text: keep(line) || " ", options: { color: C.ink, breakLine: end } }]
          : [{ text: keep(line.slice(0, cut)), options: { color: C.ink } }, { text: line.slice(cut), options: { color: C.muted, italic: true, breakLine: end } }];
      }).flat();
      slide.addText(runs, { isTextBox: true, x: x + 0.3, y: y + (title ? 0.6 : 0.3), w: w - 0.6, h: h - 0.8, fontFace: MONO, fontSize: 13, valign: "top", margin: 0, lineSpacingMultiple: 1.1 });
    };
    code(M, 1.85, 6.6, 4.9, [
      "for each page in the reference string:",
      "  if page is in frames:          // HIT",
      "    hits++",
      "  else:                          // FAULT",
      "    faults++",
      "    if a frame is empty:",
      "      put page in the empty frame",
      "    else:",
      "      victim = chooseVictim()",
      "      put page in the victim's frame",
      "  save a copy of the frames      // for the table",
    ], "simulate()  in algorithms.js");
    const pick = [
      ["FIFO", "victim = queue[0]", "the front of the queue"],
      ["LRU", "victim = smallest lastUsed", "used longest ago"],
      ["OPTIMAL", "victim = farthest nextUse", "or never used again"],
    ];
    pick.forEach(([key, line, note], i) => {
      const y = 1.85 + i * 1.68;
      box(slide, 7.6, y, 5.0, 1.48, C.white, C.line);
      slide.addShape(S.RECTANGLE, { x: 7.6, y: y + 0.12, w: 0.08, h: 1.24, fill: { color: C[key] }, line: { color: C[key] } });
      T(slide, key === "OPTIMAL" ? "Optimal" : key, { x: 7.95, y: y + 0.17, w: 4.4, h: 0.35, fontSize: 17, bold: true, color: C[key] });
      T(slide, line, { x: 7.95, y: y + 0.58, w: 4.5, h: 0.35, fontSize: 15, fontFace: MONO });
      T(slide, note, { x: 7.95, y: y + 0.96, w: 4.5, h: 0.32, fontSize: 13, color: C.muted });
    });
  }

  // ---- 10. Results ----
  {
    const slide = content("Results", "Textbook example: 20 requests, 3 frames");
    const TEXT = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];
    T(slide, "7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1", { x: M, y: 1.8, w: 11.9, h: 0.4, fontSize: 18, fontFace: MONO, color: C.muted });
    const runs = ["FIFO", "LRU", "OPTIMAL"].map((k) => simulate(k, TEXT, 3));
    const max = 20, barX = 3.0, barW = 7.4;
    runs.forEach((r, i) => {
      const y = 2.65 + i * 1.25;
      T(slide, r.algorithm === "OPTIMAL" ? "Optimal" : r.algorithm, { x: M, y, w: 2.2, h: 0.8, valign: "middle", fontSize: 24, bold: true, color: C[r.algorithm] });
      box(slide, barX, y + 0.1, barW, 0.6, C.soft);
      box(slide, barX, y + 0.1, (barW * r.faults) / max, 0.6, C[r.algorithm]);
      T(slide, `${r.faults} faults`, { x: barX + 0.2, y: y + 0.1, w: 3, h: 0.6, valign: "middle", fontSize: 17, bold: true, color: C.white });
      T(slide, `${r.hits} hits  ·  ${Math.round((r.faults / 20) * 100)}% faults`, { x: barX + barW + 0.25, y, w: 2.6, h: 0.8, valign: "middle", fontSize: 16, color: C.muted });
    });
    T(slide, "Optimal is the best (9), LRU is close (12), FIFO has the most (15): the same numbers as the textbook.",
      { x: M, y: 6.25, w: 11.9, h: 0.45, fontSize: 17, bold: true });
  }

  // ---- 11. Belady's anomaly ----
  {
    const slide = content("A surprise", "Belady's anomaly: more frames, more faults", C.FIFO);
    const img = await picture(SHOT("6-belady-chart.png"));
    const r = fit(img, { x: M, y: 1.8, w: 7.6, h: 5.0 });
    slide.addImage({ data: img.data, ...r });
    T(slide, "1 2 3 4 1 2 5 1 2 3 4 5", { x: 8.7, y: 2.0, w: 4.0, h: 0.4, fontSize: 18, fontFace: MONO, bold: true });
    box(slide, 8.7, 2.65, 1.85, 1.4, C.soft);
    box(slide, 10.8, 2.65, 1.85, 1.4, C.faultSoft);
    T(slide, "3 frames", { x: 8.7, y: 2.75, w: 1.85, h: 0.3, align: "center", fontSize: 13, color: C.muted });
    T(slide, "9", { x: 8.7, y: 3.05, w: 1.85, h: 0.6, align: "center", fontSize: 34, bold: true, fontFace: MONO });
    T(slide, "4 frames", { x: 10.8, y: 2.75, w: 1.85, h: 0.3, align: "center", fontSize: 13, color: C.muted });
    T(slide, "10", { x: 10.8, y: 3.05, w: 1.85, h: 0.6, align: "center", fontSize: 34, bold: true, fontFace: MONO, color: C.fault });
    T(slide, "FIFO page faults", { x: 8.7, y: 4.15, w: 4, h: 0.3, fontSize: 13, color: C.muted });
    T(slide, "Adding memory made FIFO worse. LRU and Optimal never do this, and the simulator finds it automatically.",
      { x: 8.7, y: 4.75, w: 4.0, h: 1.8, fontSize: 17 });
  }

  // ---- 12. Conclusion ----
  {
    const slide = content("Conclusion", "What we learned");
    const rows = [
      ["OPTIMAL", "Optimal", "Fewest faults, but needs the future: a yardstick, not a real algorithm."],
      ["LRU", "LRU", "Close to Optimal and practical: the best real choice of the three."],
      ["FIFO", "FIFO", "Simplest, but the most faults, and it can get worse with more memory."],
    ];
    rows.forEach(([key, name, text], i) => {
      const y = 2.0 + i * 1.35;
      box(slide, M, y, 11.9, 1.1, C.soft);
      slide.addShape(S.RECTANGLE, { x: M, y: y + 0.15, w: 0.09, h: 0.8, fill: { color: C[key] }, line: { color: C[key] } });
      T(slide, name, { x: M + 0.4, y, w: 2.2, h: 1.1, valign: "middle", fontSize: 24, bold: true, color: C[key] });
      T(slide, text, { x: M + 2.7, y, w: 8.9, h: 1.1, valign: "middle", fontSize: 19 });
    });
    T(slide, "The simulator shows every step, so the difference between the algorithms can be seen, not just calculated.",
      { x: M, y: 6.1, w: 11.9, h: 0.5, fontSize: 17, bold: true });
  }

  // ---- 13. Team + demo ----
  {
    const slide = pres.addSlide();
    slide.background = { color: C.ink };
    T(slide, "Live demo", { x: M, y: 1.0, w: 11, h: 0.9, fontSize: 44, bold: true, color: C.white });
    T(slide, "Open app/index.html in any browser", { x: M, y: 1.9, w: 11, h: 0.5, fontSize: 20, color: "C9CCD6" });
    TEAM.forEach(([name, id, part], i) => {
      const y = 3.0 + i * 0.85;
      T(slide, name, { x: M, y, w: 4.2, h: 0.4, fontSize: 20, bold: true, color: C.white });
      T(slide, id, { x: M, y: y + 0.4, w: 4.2, h: 0.3, fontSize: 13, color: "9AA0AD" });
      T(slide, part, { x: 5.2, y, w: 7.4, h: 0.4, fontSize: 18, color: "C9CCD6" });
    });
    T(slide, "Thank you  ·  Questions?", { x: M, y: 6.55, w: 11, h: 0.5, fontSize: 20, bold: true, color: "9AA3FF" });
  }

  await pres.writeFile({ fileName: OUT });
  console.log("Wrote " + OUT);
}

main().catch((e) => { console.error(e); process.exit(1); });
