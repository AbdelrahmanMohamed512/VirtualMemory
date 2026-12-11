// Builds the written report: docs/Project_Report.docx  (then LibreOffice makes the PDF)
//   node tools/make-report.cjs        (needs the "docx" npm package on NODE_PATH)
"use strict";
const fs = require("fs");
const path = require("path");
const { AlignmentType, Document, ExternalHyperlink, Packer, Paragraph, TextRun } = require("docx");
const K = require("./doc-kit.cjs");
const { simulate, faultsByFrameCount } = require("../app/algorithms.js");

const ROOT = path.resolve(__dirname, "..");
const SHOT = (file) => path.join(ROOT, "docs/screenshots", file);
const OUT = path.join(ROOT, "docs/Project_Report.docx");
const TITLE = "Virtual Memory Management Simulator";
const REPO = "https://github.com/AbdelrahmanMohamed512/VirtualMemory";

// A clickable link to the GitHub repository.
function repoLink(label, opts = {}) {
  return new Paragraph({
    alignment: opts.align || AlignmentType.LEFT,
    spacing: { before: opts.before || 0, after: 120 },
    children: [
      ...(label ? [new TextRun({ text: label, bold: true, size: 22 })] : []),
      new ExternalHyperlink({ link: REPO, children: [new TextRun({ text: REPO, color: "2457A6", underline: {}, size: 22 })] }),
    ],
  });
}

const TEXTBOOK = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];
const BELADY = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
const NAMES = { FIFO: "FIFO", LRU: "LRU", OPTIMAL: "Optimal" };
const pct = (a, b) => `${Math.round((a / b) * 1000) / 10}%`;

function cover() {
  const line = (text, opts) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 }, children: [new TextRun({ text, ...opts })] });
  const out = [
    new Paragraph({ spacing: { before: 1600 }, children: [] }),
    line("Operating Systems", { size: 26, color: K.MUTED }),
    new Paragraph({ heading: "Title", alignment: AlignmentType.CENTER, spacing: { before: 200, after: 120 }, children: [new TextRun(TITLE)] }),
    line("Page replacement with FIFO, LRU and Optimal", { size: 28, color: K.MUTED }),
    line("Project Report  ·  Chapter 6: Virtual Memory", { size: 22, color: K.MUTED }),
  ];
  if (K.TEAM_NAME || K.TEAM_NO) out.push(line([K.TEAM_NO && `Team ${K.TEAM_NO}`, K.TEAM_NAME].filter(Boolean).join("  ·  "), { size: 24, bold: true }));
  out.push(new Paragraph({ spacing: { before: 600 }, children: [] }));
  out.push(K.table(["Name", "ID", "Part of the project"], K.TEAM, [3000, 1700, 4938]));
  out.push(repoLink("GitHub repository:  ", { align: AlignmentType.CENTER, before: 480 }));
  return out;
}

function resultsTable(pages, frames) {
  return K.table(["Algorithm", "Page faults", "Page hits", "Fault rate", "Hit ratio"],
    ["FIFO", "LRU", "OPTIMAL"].map((a) => {
      const r = simulate(a, pages, frames);
      return [`**${NAMES[a]}**`, String(r.faults), String(r.hits), pct(r.faults, pages.length), pct(r.hits, pages.length)];
    }), [2400, 1800, 1800, 1800, 1838]);
}

function byFramesTable(pages, max) {
  const head = ["Frames", ...Array.from({ length: max }, (_, i) => String(i + 1))];
  const w = Math.floor(9638 / (max + 1));
  return K.table(head, ["FIFO", "LRU", "OPTIMAL"].map((a) => [`**${NAMES[a]}**`, ...faultsByFrameCount(a, pages, max).map(String)]),
    [9638 - w * max, ...Array(max).fill(w)]);
}

function fifoStepTable() {
  // The first 10 steps of FIFO on the textbook string, as a frame table.
  const run = simulate("FIFO", TEXTBOOK, 3);
  const steps = run.steps.slice(0, 10);
  const w = 820, first = 9638 - w * steps.length;
  const rows = [0, 1, 2].map((f) => [`Frame ${f + 1}`, ...steps.map((s) => (s.frames[f] === undefined ? "–" : (s.slot === f && !s.hit ? `**${s.frames[f]}**` : String(s.frames[f]))))]);
  rows.push(["Result", ...steps.map((s) => (s.hit ? "Hit" : "**Fault**"))]);
  rows.push(["Removed", ...steps.map((s) => (s.victim === null ? "" : String(s.victim)))]);
  return K.table(["Request", ...steps.map((s) => `**${s.page}**`)], rows, [first, ...Array(steps.length).fill(w)]);
}

const children = [
  ...cover(),

  K.h1("1. Introduction", true),
  K.p("A computer has a limited amount of RAM, but programs can be much bigger than it. **Virtual memory** solves this: a program is split into fixed-size **pages**, RAM is split into **frames** of the same size, and only the pages that the program needs right now are kept in frames. The other pages stay on the disk."),
  K.p("When the program asks for a page that is not in RAM, a **page fault** happens and the operating system must load the page from the disk. If all frames are already full, the OS must first choose a page to remove. The rule that makes this choice is called a **page replacement algorithm**. Because the disk is thousands of times slower than RAM, a good algorithm should cause as few page faults as possible."),
  K.h2("Project goal"),
  K.p("Our project is a simulator that shows, step by step, how the three classic page replacement algorithms work. As the project description asks, it:"),
  ...K.bullets([
    "simulates **FIFO**, **LRU** and **Optimal** page replacement on any reference string and any number of frames,",
    "**displays the frame contents after each page request**,",
    "**calculates the total number of page faults and page hits** (and the fault rate and hit ratio).",
  ]),
  K.p("On top of this, it compares the three algorithms on the same input, draws a chart of page faults against the number of frames, and detects **Belady's anomaly** automatically."),

  K.h1("2. Background"),
  K.h2("2.1 Key terms"),
  K.table(["Term", "Meaning"], [
    ["Page", "A fixed-size block of a program's memory."],
    ["Frame", "A block of physical memory (RAM) of the same size as a page."],
    ["Reference string", "The list of pages the program asks for, in order, for example 7 0 1 2 0 3."],
    ["Page hit", "The requested page is already in a frame. No disk access is needed."],
    ["Page fault", "The requested page is not in RAM, so the OS loads it from the disk."],
    ["Victim", "The page that is removed from a full memory to make room for the new page."],
  ], [2600, 7038]),
  K.p("The results are measured with these formulas:"),
  ...K.code([
    "Page faults + Page hits = Number of requests",
    "Fault rate = Page faults / Number of requests x 100%",
    "Hit ratio  = Page hits   / Number of requests x 100%",
  ]),
  K.h2("2.2 FIFO (First In, First Out)"),
  K.p("FIFO removes the page that has been in memory the **longest**. The OS only needs a queue: a new page joins the back of the queue, and the victim is always the page at the front."),
  ...K.bullets(["**Advantage:** very simple and cheap to implement.", "**Disadvantage:** the oldest page may still be used often, so it can be removed at a bad time. FIFO also suffers from **Belady's anomaly** (section 2.5)."]),
  K.h2("2.3 LRU (Least Recently Used)"),
  K.p("LRU removes the page that was **used longest ago**. The idea is that the recent past predicts the near future: a page that has not been used for a long time is probably not needed soon (locality of reference)."),
  ...K.bullets(["**Advantage:** gives results close to Optimal in practice and never shows Belady's anomaly.", "**Disadvantage:** the OS must record when every page was last used, which needs extra hardware support or time."]),
  K.h2("2.4 Optimal (OPT)"),
  K.p("Optimal removes the page that will **not be used for the longest time in the future**. If a page is never requested again, it is the best victim."),
  ...K.bullets(["**Advantage:** it gives the lowest possible number of page faults for any reference string.", "**Disadvantage:** a real OS cannot know the future requests, so Optimal cannot be used in practice. It is used as a benchmark: the closer another algorithm is to Optimal, the better it is."]),
  K.h2("2.5 Belady's anomaly"),
  K.p("We expect that more frames always means fewer page faults. For FIFO this is not always true. With the reference string `1 2 3 4 1 2 5 1 2 3 4 5`, FIFO has **9 faults with 3 frames but 10 faults with 4 frames**. This surprising result is called Belady's anomaly. LRU and Optimal are \"stack algorithms\", so they never show it."),

  K.h1("3. System design"),
  K.p("The simulator is a web application written in **HTML, CSS and JavaScript**. It runs in any browser by opening one file (`app/index.html`), with no installation and no internet connection."),
  K.h2("3.1 Files"),
  K.table(["File", "What it does"], [
    ["`app/algorithms.js`", "The operating-system part: FIFO, LRU, Optimal and the simulation. It has no screen code, so it is also tested on its own."],
    ["`app/app.js`", "The screen: reads the input, calls the simulation, draws the frame table, the statistics, the comparison and the chart."],
    ["`app/index.html`", "The page layout: input area, three tabs (Simulate, Compare, How it works)."],
    ["`app/style.css`", "Colours and layout. Red always means page fault and green always means page hit."],
    ["`tests/algorithms.test.js`", "16 automatic tests that check the algorithms against known textbook answers."],
  ], [3200, 6438]),
  K.h2("3.2 How the simulation works"),
  K.p("The function `simulate(algorithm, pages, frameCount)` goes through the reference string one request at a time:"),
  ...K.numbered([
    "If the page is already in a frame, it is a **hit**.",
    "Otherwise it is a **fault**. If there is an empty frame, the page is loaded into it.",
    "If all frames are full, the chosen algorithm picks a **victim**, and the new page takes the victim's frame.",
    "The frame contents, the result and the running totals are saved as one **step**, together with a sentence that explains what happened.",
  ]),
  ...K.code([
    "pages.forEach((page, now) => {",
    "  if (frames.includes(page)) {            // PAGE HIT",
    "    hits++;",
    "  } else {                                // PAGE FAULT",
    "    faults++;",
    "    if (frames.length < frameCount) frames.push(page);   // empty frame",
    "    else {",
    "      victim = chooseVictim(...);          // FIFO, LRU or Optimal",
    "      frames[frames.indexOf(victim)] = page;",
    "    }",
    "  }",
    "  steps.push({ page, hit, victim, frames: frames.slice(), faults, hits });",
    "});",
  ]),
  K.h2("3.3 Choosing the victim"),
  K.table(["Algorithm", "Data it keeps", "Victim"], [
    ["**FIFO**", "A queue of pages in the order they were loaded", "The page at the front of the queue"],
    ["**LRU**", "For each page, the step when it was last used", "The page with the oldest last use"],
    ["**Optimal**", "The whole reference string (the future)", "The page whose next use is farthest away, or never"],
  ], [1800, 4200, 3638]),
  K.p("A page keeps its frame until it is removed, so the table on the screen looks exactly like the tables in the textbook."),

  K.h1("4. User interface"),
  K.p("The interface is built to be clear on a projector. It has one input area and three tabs."),
  K.h2("4.1 Simulate"),
  K.p("The user types a reference string (or picks an example or a random one), sets the number of frames from 1 to 10 and chooses an algorithm. **Run simulation** plays the requests one by one. The player buttons go to the first step, back, play or pause, forward and to the last step; the keyboard arrows and Space do the same."),
  ...K.image(SHOT("1-simulate-fifo.png"), 16.5, "Figure 1. FIFO with 3 frames, at step 7 of the textbook example.", [2720, 1954]),
  K.p("The **frame table** has one column for every request. Pink cells are pages loaded by a page fault, green cells are pages found by a hit, and the blue column is the current request. Under the table, the **Result** row shows F (fault) or H (hit) and the **Removed** row shows the victim. The four tiles above the table show the page faults, page hits, fault rate and hit ratio so far, and the box below explains the current step in one sentence."),
  ...K.image(SHOT("2-frame-table.png"), 16.5, "Figure 2. The frame table: the frame contents after each page request.", [2352, 816]),
  K.h2("4.2 Compare"),
  K.p("This tab runs all three algorithms on the same input. It shows their faults, hits and fault rate, marks the one with the fewest faults, and draws the full frame table of each algorithm."),
  ...K.image(SHOT("5-compare-cards.png"), 16.5, "Figure 3. The three algorithms on the textbook example with 3 frames.", [2352, 330]),
  K.p("The chart shows the number of page faults for 1 to 10 frames. When FIFO gets more faults with more frames, the simulator shows a note that Belady's anomaly was found."),
  ...K.image(SHOT("6-belady-chart.png"), 15, "Figure 4. Page faults against the number of frames, with Belady's anomaly found.", [2352, 1142]),
  K.h2("4.3 How it works"),
  K.p("A short explanation of virtual memory, the three algorithms with their advantages and disadvantages, and the formulas. It helps a user who is new to the topic."),
  K.h2("4.4 Input checks"),
  K.p("Wrong input never breaks the program. The simulator accepts page numbers from 0 to 99 separated by spaces or commas, up to 40 requests, and 1 to 10 frames. Anything else shows a clear red message, for example: \"x\" is not a page number. Use whole numbers like 0, 1, 2."),

  K.h1("5. Results"),
  K.h2("5.1 Textbook example"),
  K.p("Reference string `7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1` (20 requests) with 3 frames:", { paragraph: { keepNext: true } }),
  resultsTable(TEXTBOOK, 3),
  K.gap(),
  K.p("The first 10 steps of FIFO (bold = the page loaded by the fault):", { paragraph: { keepNext: true } }),
  fifoStepTable(),
  K.gap(),
  K.p("Optimal has the fewest faults (9), LRU is second (12) and FIFO is last (15). These are the same values as in the textbook, which shows that the simulator is correct."),
  K.h2("5.2 Effect of the number of frames"),
  K.p("Page faults for the same string with 1 to 7 frames:", { paragraph: { keepNext: true } }),
  byFramesTable(TEXTBOOK, 7),
  K.gap(),
  K.p("More frames mean fewer faults. With 1 frame every request is a fault (20), and once all 6 different pages fit in memory, only the first use of each page is a fault (6), whatever the algorithm."),
  K.h2("5.3 Belady's anomaly"),
  K.p("Reference string `1 2 3 4 1 2 5 1 2 3 4 5` with 1 to 6 frames:", { paragraph: { keepNext: true } }),
  byFramesTable(BELADY, 6),
  K.gap(),
  K.note("FIFO goes **up** from 9 faults with 3 frames to 10 faults with 4 frames: this is Belady's anomaly. LRU and Optimal only go down."),

  K.h1("6. Testing"),
  K.p("The file `tests/algorithms.test.js` checks the algorithms automatically (`node tests/algorithms.test.js`). All **16 tests pass**. They check:"),
  ...K.bullets([
    "the textbook answers: FIFO 15, LRU 12 and Optimal 9 faults with 3 frames,",
    "the frame contents of FIFO after each request, compared with the textbook table,",
    "that LRU removes the least recently used page and Optimal the page used farthest in the future,",
    "Belady's anomaly for FIFO (9 faults with 3 frames, 10 with 4), and that LRU and Optimal never show it,",
    "that Optimal is never worse than FIFO or LRU, and that faults + hits always equals the number of requests,",
    "that wrong input (letters, empty text, numbers above 99, 0 frames) is refused with a clear message.",
  ]),
  K.p("We also tested the interface by hand in the browser, on a laptop screen and on a phone-sized screen."),

  K.h1("7. Conclusion"),
  K.p("We built a simulator that shows how virtual memory handles page faults, using the three page replacement algorithms of Chapter 6. It displays the frames after every request and counts page faults and hits, as the project requires, and it compares the algorithms and shows Belady's anomaly."),
  K.p("The results confirm the theory: **Optimal** always has the fewest faults but cannot be built in a real system; **LRU** comes close to it and is the most practical good choice; **FIFO** is the simplest but has the most faults and can even get worse with more memory."),

  K.h1("8. How to run"),
  K.p("The full source code, the tests, this report, the presentation and the demo video are on GitHub:"),
  repoLink(""),
  ...K.numbered([
    "Open the folder `app` and double-click `index.html`. It opens in the browser.",
    "Type a reference string or choose an example, set the frames, choose an algorithm and press **Run simulation**.",
    "To run the tests, install Node.js and run `node tests/algorithms.test.js` in the project folder.",
  ]),
];

const doc = new Document(K.documentOptions(TITLE, children));
Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync(OUT, buffer);
  console.log("Wrote " + OUT);
});
