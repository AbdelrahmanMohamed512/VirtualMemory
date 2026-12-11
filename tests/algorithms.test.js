// Tests for app/algorithms.js.  Run:  node tests/algorithms.test.js
// The expected numbers are the well-known textbook answers.
const assert = require("assert");
const path = require("path");
const { simulate, parseReferenceString, faultsByFrameCount, nextUse } = require(path.join(__dirname, "../app/algorithms.js"));

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log("  ok   " + name);
  } catch (error) {
    console.log("  FAIL " + name + "\n       " + error.message);
    process.exitCode = 1;
  }
}

const TEXTBOOK = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];
const BELADY = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];

console.log("Page replacement tests");

test("textbook string, 3 frames: FIFO has 15 faults", () => {
  const run = simulate("FIFO", TEXTBOOK, 3);
  assert.strictEqual(run.faults, 15);
  assert.strictEqual(run.hits, 5);
});

test("textbook string, 3 frames: LRU has 12 faults", () => {
  assert.strictEqual(simulate("LRU", TEXTBOOK, 3).faults, 12);
});

test("textbook string, 3 frames: Optimal has 9 faults", () => {
  assert.strictEqual(simulate("OPTIMAL", TEXTBOOK, 3).faults, 9);
});

test("faults + hits = number of requests", () => {
  for (const algorithm of ["FIFO", "LRU", "OPTIMAL"]) {
    const run = simulate(algorithm, TEXTBOOK, 4);
    assert.strictEqual(run.faults + run.hits, TEXTBOOK.length);
  }
});

test("FIFO frame contents after each request match the textbook table", () => {
  const frames = simulate("FIFO", TEXTBOOK, 3).steps.map((step) => step.frames.join(","));
  assert.deepStrictEqual(frames.slice(0, 8), ["7", "7,0", "7,0,1", "2,0,1", "2,0,1", "2,3,1", "2,3,0", "4,3,0"]);
});

test("LRU removes the least recently used page", () => {
  // 1 2 3 then 1 is used again, so 2 is now the least recently used.
  const step = simulate("LRU", [1, 2, 3, 1, 4], 3).steps[4];
  assert.strictEqual(step.victim, 2);
  assert.deepStrictEqual(step.frames, [1, 4, 3]);
});

test("Optimal removes the page that is used farthest in the future", () => {
  // At page 4: 1 is used next at step 6, 2 at step 7, 3 never again -> remove 3.
  const step = simulate("OPTIMAL", [1, 2, 3, 4, 1, 2], 3).steps[3];
  assert.strictEqual(step.victim, 3);
});

test("Belady's anomaly: FIFO has MORE faults with 4 frames than with 3", () => {
  assert.strictEqual(simulate("FIFO", BELADY, 3).faults, 9);
  assert.strictEqual(simulate("FIFO", BELADY, 4).faults, 10);
});

test("LRU and Optimal never get more faults when frames are added", () => {
  for (const algorithm of ["LRU", "OPTIMAL"]) {
    const faults = faultsByFrameCount(algorithm, BELADY, 6);
    for (let i = 1; i < faults.length; i++) assert.ok(faults[i] <= faults[i - 1], algorithm + " " + faults);
  }
});

test("Optimal is never worse than FIFO or LRU", () => {
  for (let frames = 1; frames <= 6; frames++) {
    const optimal = simulate("OPTIMAL", TEXTBOOK, frames).faults;
    assert.ok(optimal <= simulate("FIFO", TEXTBOOK, frames).faults);
    assert.ok(optimal <= simulate("LRU", TEXTBOOK, frames).faults);
  }
});

test("a step records the hit, the victim and the frame used", () => {
  const steps = simulate("FIFO", [1, 2, 1, 3], 2).steps;
  assert.strictEqual(steps[2].hit, true);
  assert.strictEqual(steps[3].victim, 1);
  assert.strictEqual(steps[3].slot, 0);
});

test("nextUse finds the next request, or Infinity", () => {
  assert.strictEqual(nextUse([1, 2, 1], 1, 0), 2);
  assert.strictEqual(nextUse([1, 2, 1], 2, 1), Infinity);
});

test("parseReferenceString accepts spaces and commas", () => {
  assert.deepStrictEqual(parseReferenceString("7, 0 1;2"), [7, 0, 1, 2]);
});

test("parseReferenceString rejects bad input with a clear message", () => {
  assert.throws(() => parseReferenceString("1 a 2"), /not a page number/);
  assert.throws(() => parseReferenceString("   "), /Type a reference string/);
  assert.throws(() => parseReferenceString("100"), /too big/);
});

test("1 frame: every change of page is a fault", () => {
  assert.strictEqual(simulate("LRU", [1, 1, 2, 2, 1], 1).faults, 3);
});

test("an unknown algorithm or 0 frames is refused", () => {
  assert.throws(() => simulate("RANDOM", [1], 3));
  assert.throws(() => simulate("FIFO", [1], 0));
});

console.log(`\n${passed} tests passed` + (process.exitCode ? ", some FAILED" : ""));
