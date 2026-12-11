// =====================================================================================
//  algorithms.js  -  the operating-system part of the project.
//
//  Virtual memory: a process has many pages, but only a few physical FRAMES in RAM.
//  When the process asks for a page:
//    - the page is already in a frame   ->  PAGE HIT   (nothing to do)
//    - the page is not in any frame     ->  PAGE FAULT (the OS must load it)
//        - if a frame is empty, the page goes there
//        - if all frames are full, a PAGE REPLACEMENT ALGORITHM picks a "victim" page
//          to remove, and the new page takes its frame
//
//  This file has the three algorithms the project asks for:
//    FIFO     - remove the page that was loaded FIRST (the oldest one in memory)
//    LRU      - remove the page that was used LEAST RECENTLY
//    Optimal  - remove the page that will not be needed for the LONGEST time in the future
//
//  simulate() runs one algorithm and returns one "step" for every page request, so the
//  screen can show the frame contents after each request.
//  The file has no screen code, so it also runs in Node.js for the tests.
// =====================================================================================

const ALGORITHMS = {
  FIFO: "First In, First Out",
  LRU: "Least Recently Used",
  OPTIMAL: "Optimal",
};

// ---- Choosing the victim: one small function per algorithm ----------------------------
// Each one gets the pages now in memory and returns the page to remove.

// FIFO: the page at the front of the queue is the one that was loaded first.
function chooseFifoVictim(queue) {
  return queue[0];
}

// LRU: the page whose last use is the oldest (smallest step number).
function chooseLruVictim(frames, lastUsed) {
  let victim = frames[0];
  for (const page of frames) {
    if (lastUsed.get(page) < lastUsed.get(victim)) victim = page;
  }
  return victim;
}

// Optimal: look ahead in the reference string. The page that is never used again, or used
// the farthest in the future, is removed. If several are never used again, the first one
// (in frame order) is taken.
function chooseOptimalVictim(frames, pages, now) {
  let victim = frames[0];
  let farthest = -1;
  for (const page of frames) {
    const next = nextUse(pages, page, now);
    if (next === Infinity) return page;          // never used again: the best choice
    if (next > farthest) {
      farthest = next;
      victim = page;
    }
  }
  return victim;
}

// The position of the next request for `page` after position `now` (Infinity if none).
function nextUse(pages, page, now) {
  for (let i = now + 1; i < pages.length; i++) {
    if (pages[i] === page) return i;
  }
  return Infinity;
}

// ---- The simulation --------------------------------------------------------------------

/**
 * Runs one page replacement algorithm.
 * @param {"FIFO"|"LRU"|"OPTIMAL"} algorithm
 * @param {number[]} pages       the reference string, for example [7, 0, 1, 2, 0, 3]
 * @param {number} frameCount    how many frames the process has in RAM
 * @returns {{steps: object[], faults: number, hits: number}}
 */
function simulate(algorithm, pages, frameCount) {
  if (!ALGORITHMS[algorithm]) throw new Error("Unknown algorithm: " + algorithm);
  if (!Number.isInteger(frameCount) || frameCount < 1) throw new Error("The number of frames must be 1 or more.");

  const frames = [];            // the frames: frames[0] is frame 1, frames[1] is frame 2, ...
  const queue = [];             // FIFO: the pages in the order they were loaded
  const lastUsed = new Map();   // LRU: page -> the step when it was last used
  const steps = [];
  let faults = 0;
  let hits = 0;

  pages.forEach((page, now) => {
    let hit = false;
    let victim = null;          // the page that was removed (only when memory was full)
    let slot;                   // the frame that holds the requested page after this step

    if (frames.includes(page)) {
      // PAGE HIT: the page is already in memory.
      hit = true;
      hits++;
      slot = frames.indexOf(page);
    } else {
      // PAGE FAULT: the page must be loaded.
      faults++;
      if (frames.length < frameCount) {
        frames.push(page);                        // there is still an empty frame
        slot = frames.length - 1;
      } else {
        if (algorithm === "FIFO") victim = chooseFifoVictim(queue);
        if (algorithm === "LRU") victim = chooseLruVictim(frames, lastUsed);
        if (algorithm === "OPTIMAL") victim = chooseOptimalVictim(frames, pages, now);
        slot = frames.indexOf(victim);
        frames[slot] = page;                      // the new page takes the victim's frame
        queue.splice(queue.indexOf(victim), 1);
      }
      queue.push(page);
    }
    lastUsed.set(page, now);

    steps.push({
      index: now,               // 0-based position in the reference string
      page,
      hit,
      victim,
      slot,
      frames: frames.slice(),   // a copy: the frame contents AFTER this request
      faults,                   // running totals up to this step
      hits,
      reason: explain(algorithm, { page, hit, victim, slot, now, pages, lastUsed, frames, frameCount }),
    });
  });

  return { algorithm, frameCount, pages: pages.slice(), steps, faults, hits };
}

// A sentence that explains what happened in one step (shown under the table).
function explain(algorithm, { page, hit, victim, slot, now, pages, lastUsed }) {
  const frame = "frame " + (slot + 1);
  if (hit) return `Page ${page} is already in ${frame}, so this is a page hit. Nothing is loaded.`;
  if (victim === null) return `Page ${page} is not in memory: page fault. ${capital(frame)} is empty, so page ${page} is loaded into it.`;

  let why;
  if (algorithm === "FIFO") why = `FIFO removes page ${victim}, because it has been in memory the longest.`;
  if (algorithm === "LRU") why = `LRU removes page ${victim}, because it is the least recently used page.`;
  if (algorithm === "OPTIMAL") {
    const next = nextUse(pages, victim, now);
    why = next === Infinity
      ? `Optimal removes page ${victim}, because it is never requested again.`
      : `Optimal removes page ${victim}, because its next request (step ${next + 1}) is the farthest away.`;
  }
  return `Page ${page} is not in memory: page fault. All frames are full. ${why} Page ${page} goes into ${frame}.`;
}

function capital(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ---- Helpers for the screen ------------------------------------------------------------

/**
 * Reads a reference string typed by the user: "7 0 1 2", "7,0,1,2" or "7, 0, 1, 2".
 * @returns {number[]} the pages
 * @throws {Error} with a message the screen can show
 */
function parseReferenceString(text) {
  const parts = String(text).trim().split(/[\s,;]+/).filter(Boolean);
  if (parts.length === 0) throw new Error("Type a reference string, for example: 7 0 1 2 0 3");
  const pages = parts.map((part) => {
    if (!/^\d+$/.test(part)) throw new Error(`"${part}" is not a page number. Use whole numbers like 0, 1, 2.`);
    const page = Number(part);
    if (page > 99) throw new Error(`Page ${page} is too big. Use page numbers from 0 to 99.`);
    return page;
  });
  if (pages.length > 40) throw new Error(`The string has ${pages.length} pages. Use at most 40 so the table fits.`);
  return pages;
}

/** A random reference string with some locality (pages near each other are reused). */
function randomReferenceString(length = 20, maxPage = 9) {
  const pages = [];
  let current = Math.floor(Math.random() * (maxPage + 1));
  for (let i = 0; i < length; i++) {
    // 60%: stay near the last page (locality of reference), 40%: jump anywhere.
    if (Math.random() < 0.6) current = Math.min(maxPage, Math.max(0, current + Math.floor(Math.random() * 3) - 1));
    else current = Math.floor(Math.random() * (maxPage + 1));
    pages.push(current);
  }
  return pages;
}

/** Runs all three algorithms on the same input (for the comparison screen). */
function compareAll(pages, frameCount) {
  return Object.keys(ALGORITHMS).map((algorithm) => simulate(algorithm, pages, frameCount));
}

/** The number of page faults for 1..maxFrames frames, for one algorithm (for the chart). */
function faultsByFrameCount(algorithm, pages, maxFrames) {
  const result = [];
  for (let n = 1; n <= maxFrames; n++) result.push(simulate(algorithm, pages, n).faults);
  return result;
}

// Lets Node.js (the tests) use this file too. In the browser this part is skipped.
if (typeof module !== "undefined") {
  module.exports = { ALGORITHMS, simulate, nextUse, parseReferenceString, randomReferenceString, compareAll, faultsByFrameCount };
}
