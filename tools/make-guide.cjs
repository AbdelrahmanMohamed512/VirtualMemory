// Builds the presenter guide: docs/Presenter_Guide.docx (then LibreOffice makes the PDF)
//   node tools/make-guide.cjs        (needs the "docx" npm package on NODE_PATH)
"use strict";
const fs = require("fs");
const path = require("path");
const { Document, Packer, Paragraph, TextRun } = require("docx");
const K = require("./doc-kit.cjs");

const OUT = path.join(path.resolve(__dirname, ".."), "docs/Presenter_Guide.docx");
const TITLE = "Presenter Guide";

const qa = (q, a) => [K.h3(q), K.p(a)];

const children = [
  new Paragraph({ heading: "Title", children: [new TextRun("Presenter Guide")] }),
  K.p("Virtual Memory Management Simulator  ·  for the team only, not for submission", { run: { color: K.MUTED } }),

  K.h1("1. The idea in 4 sentences"),
  ...K.numbered([
    "RAM has a few **frames**; a program has many **pages**. Only some pages fit in RAM.",
    "If the page is in RAM it is a **hit**; if not it is a **fault** and the OS loads it from the disk (slow).",
    "If RAM is full, a **page replacement algorithm** picks a **victim** page to remove.",
    "Our simulator runs **FIFO, LRU and Optimal**, shows the frames after **every** request and counts **faults and hits**.",
  ]),

  K.h1("2. The three rules (learn these by heart)"),
  K.table(["Algorithm", "Removes...", "Remember it as"], [
    ["**FIFO**", "the page loaded **first**", "a queue at a bank: first in, first out"],
    ["**LRU**", "the page **used longest ago**", "the book you have not opened for the longest time"],
    ["**Optimal**", "the page **needed farthest in the future**", "cheating: it knows the future"],
  ], [1700, 3800, 4138]),
  K.gap(),
  K.p("**Textbook example** `7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1`, 3 frames: **FIFO 15, LRU 12, Optimal 9** faults."),
  K.p("**Belady's anomaly** `1 2 3 4 1 2 5 1 2 3 4 5`: FIFO has **9 faults with 3 frames, 10 with 4**."),

  K.h1("3. Live demo (about 2 minutes)"),
  ...K.numbered([
    "Open `app/index.html`. The textbook example is already loaded.",
    "Press **Run simulation** and let 4 or 5 steps play. Point at a pink cell (fault) and a green cell (hit), and read the sentence in the box under the table.",
    "Press pause, then use **Back** and **Next** to show one replacement. Say why that page was the victim.",
    "Click **LRU**, then **Optimal**: the fault count goes 15 → 12 → 9.",
    "Open **Compare**. Show the three cards and the chart.",
    "Choose **Examples → Belady's anomaly**. Show the orange note: 9 faults with 3 frames, 10 with 4.",
    "Type a wrong value like `1 2 x` and press Run: a clear red message appears and nothing breaks.",
  ]),

  K.h1("4. Where things are in the code"),
  K.table(["If they ask about...", "Open", "Look for"], [
    ["The main loop (hit / fault)", "`app/algorithms.js`", "`function simulate`"],
    ["FIFO", "`app/algorithms.js`", "`chooseFifoVictim` and the `queue` array"],
    ["LRU", "`app/algorithms.js`", "`chooseLruVictim` and the `lastUsed` map"],
    ["Optimal", "`app/algorithms.js`", "`chooseOptimalVictim` and `nextUse`"],
    ["The frames after each request", "`app/algorithms.js`", "`frames: frames.slice()` inside `steps.push`"],
    ["Counting faults and hits", "`app/algorithms.js`", "`faults++` and `hits++`"],
    ["The table on the screen", "`app/app.js`", "`function drawTable`"],
    ["Belady's anomaly check", "`app/app.js`", "`Belady's anomaly` in `renderCompare`"],
    ["Tests", "`tests/algorithms.test.js`", "run `node tests/algorithms.test.js`"],
  ], [3300, 2800, 3538]),

  K.h1("5. Questions they may ask"),
  ...qa("Q1. What is a page fault?", "The program asks for a page that is not in RAM, so the OS has to load it from the disk. It is slow, so we want as few as possible."),
  ...qa("Q2. What is the difference between a page and a frame?", "A page is a block of the program's (virtual) memory. A frame is a block of real RAM of the same size. Pages are loaded into frames."),
  ...qa("Q3. Why is Optimal not used in real operating systems?", "It needs to know which pages will be requested in the future, and a real OS cannot know that. We use it to compare: the closer an algorithm is to Optimal, the better."),
  ...qa("Q4. What is Belady's anomaly?", "Giving FIFO more frames can give more page faults. Example: 1 2 3 4 1 2 5 1 2 3 4 5 has 9 faults with 3 frames and 10 with 4. LRU and Optimal never do this (they are stack algorithms)."),
  ...qa("Q5. Which algorithm is best in practice?", "LRU. It is close to Optimal and does not need the future. Real systems use cheaper approximations of LRU, like the clock (second-chance) algorithm."),
  ...qa("Q6. How does your code know which page is the oldest for FIFO?", "It keeps a queue. Every new page is added at the end; the victim is always the first element, `queue[0]`."),
  ...qa("Q7. How does LRU know which page was used least recently?", "A map `lastUsed` stores the step number of the last use of every page. The victim is the page with the smallest number."),
  ...qa("Q8. How does Optimal look into the future?", "The simulator has the whole reference string. `nextUse` searches forward for the next request of each page in memory; the page whose next request is farthest (or never) is removed."),
  ...qa("Q9. What happens if two pages are never used again in Optimal?", "Either one gives the same number of faults. Our code takes the first one in frame order, so the result is always the same."),
  ...qa("Q10. How do you calculate the fault rate?", "Page faults divided by the number of requests, times 100. For FIFO in the textbook example: 15 / 20 = 75%. Faults + hits always equals the number of requests."),
  ...qa("Q11. Why does every algorithm have the same number of faults with many frames?", "When all the different pages fit in memory, nothing is ever removed. Only the first request of each page is a fault."),
  ...qa("Q12. Why the first faults with empty frames?", "At the start memory is empty, so the first request of each page is always a fault. These are called compulsory (cold-start) faults."),
  ...qa("Q13. How do you know the simulator is correct?", "16 automatic tests compare it with the textbook answers (15, 12, 9 faults and the FIFO table) and check Belady's anomaly."),
  ...qa("Q14. Why a web app?", "It runs on any computer by opening one file, it needs no installation, and the browser makes a clear interactive interface easy to build."),
  ...qa("Q15. What would you add next?", "More algorithms like Second Chance (Clock) and LFU, and an option to load a reference string from a file."),
];

Packer.toBuffer(new Document(K.documentOptions(TITLE, children))).then((buffer) => {
  fs.writeFileSync(OUT, buffer);
  console.log("Wrote " + OUT);
});
