// =====================================================================================
//  app.js  -  the screen. It reads the input, calls simulate() from algorithms.js and
//  draws the result. All the operating-system logic is in algorithms.js.
// =====================================================================================

const EXAMPLES = {
  textbook: { pages: "7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1", frames: 3 },
  belady: { pages: "1 2 3 4 1 2 5 1 2 3 4 5", frames: 3 },
  locality: { pages: "1 2 1 3 1 2 4 5 4 6 4 5 7 8 7 9 7 8", frames: 3 },
  loop: { pages: "1 2 3 4 1 2 3 4 1 2 3 4", frames: 3 },
};

const RULES = {
  FIFO: "First In, First Out: when memory is full, the page that was loaded first is removed.",
  LRU: "Least Recently Used: when memory is full, the page that was used longest ago is removed.",
  OPTIMAL: "Optimal: when memory is full, the page that will not be needed for the longest time is removed.",
};
const NAMES = { FIFO: "FIFO", LRU: "LRU", OPTIMAL: "Optimal" };
const SUBTITLES = { FIFO: "First In, First Out", LRU: "Least Recently Used", OPTIMAL: "Farthest future use (OPT)" };
const COLORS = { FIFO: "var(--fifo)", LRU: "var(--lru)", OPTIMAL: "var(--optimal)" };
const TEXT_COLORS = { FIFO: "#a35b10", LRU: "#0e6f7d", OPTIMAL: "#7a4fe0" };   // darker, readable on white

const ICONS = {
  first: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="5" width="2.5" height="14" rx="1"/><path d="M19 5.5v13a1 1 0 0 1-1.5.86L8.5 13.2a1.4 1.4 0 0 1 0-2.4l9-6.16A1 1 0 0 1 19 5.5z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 5.5v13a1 1 0 0 1-1.5.86L5.5 13.2a1.4 1.4 0 0 1 0-2.4l9-6.16A1 1 0 0 1 16 5.5z"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.8v14.4a1 1 0 0 0 1.53.85l11.2-7.2a1 1 0 0 0 0-1.7L8.53 3.95A1 1 0 0 0 7 4.8z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1.2"/><rect x="14" y="4.5" width="4" height="15" rx="1.2"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l9-6.16a1.4 1.4 0 0 0 0-2.4l-9-6.16A1 1 0 0 0 8 5.5z"/></svg>',
  last: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="17.5" y="5" width="2.5" height="14" rx="1"/><path d="M5 5.5v13a1 1 0 0 0 1.5.86l9-6.16a1.4 1.4 0 0 0 0-2.4l-9-6.16A1 1 0 0 0 5 5.5z"/></svg>',
};

// Everything the screen needs to remember.
const state = {
  view: "simulate",     // "simulate", "compare" or "learn"
  algorithm: "FIFO",
  pages: [],
  frameCount: 3,
  run: null,            // the result of simulate()
  step: 0,              // how many requests are shown (0 = none yet)
  timer: null,          // the play timer
};

const $ = (id) => document.getElementById(id);

// ---- Reading the input -----------------------------------------------------------------

function readInput() {
  const error = $("errorBox");
  try {
    const pages = parseReferenceString($("refString").value);
    const frameCount = Number($("frames").value);
    if (!Number.isInteger(frameCount) || frameCount < 1 || frameCount > 10) throw new Error("The number of frames must be between 1 and 10.");
    state.pages = pages;
    state.frameCount = frameCount;
    error.hidden = true;
    return true;
  } catch (e) {
    error.textContent = e.message;
    error.hidden = false;
    return false;
  }
}

// Runs the chosen algorithm. animate = true starts from step 0 and plays.
function runSimulation(animate) {
  stop();
  if (!readInput()) return;
  state.run = simulate(state.algorithm, state.pages, state.frameCount);
  state.step = animate ? 0 : state.pages.length;
  render();
  if (animate && state.view === "simulate") play();
}

// ---- Playing the steps -----------------------------------------------------------------

function goTo(step) {
  if (!state.run) return;
  state.step = Math.max(0, Math.min(state.pages.length, step));
  if (state.step === state.pages.length) stop();
  renderSimulate();
}

function play() {
  if (!state.run) return;
  if (state.step >= state.pages.length) state.step = 0;   // replay from the start
  stop();
  state.timer = setInterval(() => goTo(state.step + 1), Number($("speed").value));
  goTo(state.step + 1);
  updatePlayButton();
}

function stop() {
  clearInterval(state.timer);
  state.timer = null;
  updatePlayButton();
}

function updatePlayButton() {
  const button = $("playBtn");
  button.innerHTML = state.timer ? ICONS.pause : ICONS.play;
  button.title = state.timer ? "Pause (Space)" : "Play (Space)";
}

// ---- Drawing ---------------------------------------------------------------------------

function render() {
  if (state.view === "simulate") renderSimulate();
  if (state.view === "compare") renderCompare();
}

function renderSimulate() {
  const { run, step } = state;
  if (!run) return;
  const total = run.pages.length;
  const last = step > 0 ? run.steps[step - 1] : null;
  const faults = last ? last.faults : 0;
  const hits = last ? last.hits : 0;

  $("tableTitle").textContent = `${NAMES[run.algorithm]} with ${run.frameCount} frame${run.frameCount > 1 ? "s" : ""}`;
  $("ruleText").textContent = RULES[run.algorithm];
  $("stepCount").textContent = `Step ${step} / ${total}`;

  $("stats").innerHTML = [
    statTile("Page faults", faults, "fault", step ? `out of ${step} request${step > 1 ? "s" : ""}` : "no requests yet", step ? faults / step : 0, "var(--fault)"),
    statTile("Page hits", hits, "hit", step ? `out of ${step} request${step > 1 ? "s" : ""}` : "no requests yet", step ? hits / step : 0, "var(--hit)"),
    statTile("Fault rate", percent(faults, step), "", "faults ÷ requests", step ? faults / step : 0, "var(--fault)"),
    statTile("Hit ratio", percent(hits, step), "", "hits ÷ requests", step ? hits / step : 0, "var(--hit)"),
  ].join("");

  drawTable($("frameTable"), run, step, true);

  const explain = $("explain");
  if (!last) {
    explain.innerHTML = `<span class="badge idle">READY</span><div><h3>Nothing requested yet</h3>
      <p>Press <b>Play</b> to watch every request, or <b>Next</b> to go one step at a time. All ${run.frameCount} frames start empty.</p></div>`;
  } else {
    const done = step === total
      ? `<p style="margin-top:8px"><b>Finished:</b> ${run.faults} page faults and ${run.hits} page hits for ${total} requests (fault rate ${percent(run.faults, total)}).</p>` : "";
    explain.innerHTML = `<span class="badge ${last.hit ? "hit" : "fault"}">${last.hit ? "HIT" : "FAULT"}</span>
      <div><h3>Step ${step}: page ${last.page} is requested</h3><p>${last.reason}</p>${done}</div>`;
  }
}

function statTile(label, value, kind, sub, fraction, color) {
  return `<div class="stat ${kind}"><div class="label">${label}</div><div class="value">${value}</div>
    <div class="sub">${sub}</div><div class="bar"><i style="transform:scaleX(${fraction.toFixed(3)});background:${color}"></i></div></div>`;
}

function percent(part, whole) {
  return whole ? `${Math.round((part / whole) * 1000) / 10}%` : "0%";
}

// The frame table: one column per request, one row per frame.
// Only the first `step` columns are filled in; the rest are shown as empty boxes.
function drawTable(table, run, step, clickable) {
  const n = run.pages.length;
  const rows = [];

  let numbers = '<tr><th></th>';
  let requests = '<tr><th class="row-label">Request</th>';
  for (let j = 0; j < n; j++) {
    numbers += `<th class="stepno">${j + 1}</th>`;
    const now = clickable && j === step - 1 ? " now" : "";
    requests += `<th><div class="ref${now}" ${clickable ? `data-step="${j + 1}" title="Go to step ${j + 1}"` : ""}>${run.pages[j]}</div></th>`;
  }
  rows.push(numbers + "</tr>", requests + "</tr>");

  for (let f = 0; f < run.frameCount; f++) {
    let row = `<tr><th class="row-label">Frame ${f + 1}</th>`;
    for (let j = 0; j < n; j++) {
      const s = run.steps[j];
      let cls = "cell";
      let text = s.frames[f] === undefined ? "–" : s.frames[f];
      if (j >= step) { cls += " future"; text = ""; }
      else if (s.slot === f) cls += s.hit ? " hit" : " new";
      else if (s.frames[f] === undefined) cls += " empty";
      if (clickable && j === step - 1) cls += " now";
      row += `<td class="${cls}">${text}</td>`;
    }
    rows.push(row + "</tr>");
  }

  let result = '<tr><th class="row-label">Result</th>';
  let removed = '<tr><th class="row-label">Removed</th>';
  for (let j = 0; j < n; j++) {
    const s = run.steps[j];
    const shown = j < step;
    result += `<td class="result">${shown ? `<span class="pill ${s.hit ? "H" : "F"}">${s.hit ? "H" : "F"}</span>` : ""}</td>`;
    removed += `<td class="out">${shown && s.victim !== null ? `<s>${s.victim}</s>` : ""}</td>`;
  }
  rows.push(result + "</tr>", removed + "</tr>");
  table.innerHTML = rows.join("");
}

// ---- Compare all three algorithms ------------------------------------------------------

function renderCompare() {
  if (!state.pages.length) return;
  const runs = compareAll(state.pages, state.frameCount);
  const best = Math.min(...runs.map((r) => r.faults));
  const total = state.pages.length;

  $("compareCards").innerHTML = runs.map((r) => `
    <div class="card algo-result ${r.algorithm.toLowerCase()}" style="--c:${COLORS[r.algorithm]}">
      ${r.faults === best ? '<span class="best">FEWEST FAULTS</span>' : ""}
      <h3>${NAMES[r.algorithm]}</h3><div class="full">${SUBTITLES[r.algorithm]}</div>
      <div class="numbers">
        <div><b style="color:var(--fault)">${r.faults}</b><span>Page faults</span></div>
        <div><b style="color:var(--hit)">${r.hits}</b><span>Page hits</span></div>
        <div><b>${percent(r.faults, total)}</b><span>Fault rate</span></div>
      </div>
      <div class="bar"><i style="transform:scaleX(${(r.faults / total).toFixed(3)});background:${COLORS[r.algorithm]}"></i></div>
    </div>`).join("");

  // The chart: faults for 1..maxFrames frames.
  const distinct = new Set(state.pages).size;
  const maxFrames = Math.max(state.frameCount, Math.min(10, Math.max(distinct, 3)));
  $("chartMax").textContent = maxFrames;
  const series = Object.keys(ALGORITHMS).map((a) => ({ algorithm: a, faults: faultsByFrameCount(a, state.pages, maxFrames) }));
  $("chart").innerHTML = lineChart(series, maxFrames, state.frameCount);

  // Belady's anomaly: FIFO gets MORE faults when a frame is added.
  const fifo = series[0].faults;
  const note = $("beladyNote");
  const k = fifo.findIndex((f, i) => i > 0 && f > fifo[i - 1]);
  if (k > 0) {
    note.innerHTML = `<b>Belady's anomaly found:</b> FIFO has ${fifo[k - 1]} faults with ${k} frames but ${fifo[k]} faults with ${k + 1} frames. More memory gave <b>more</b> page faults. LRU and Optimal never do this.`;
    note.hidden = false;
  } else {
    note.hidden = true;
  }

  $("compareTables").innerHTML = runs.map((r, i) =>
    `<div class="card"><h2>${NAMES[r.algorithm]}<span>${r.faults} faults, ${r.hits} hits</span></h2>
     <div class="table-scroll"><table class="frames" id="cmp${i}"></table></div></div>`).join("");
  runs.forEach((r, i) => drawTable($("cmp" + i), r, r.pages.length, false));
}

// A small SVG line chart (no library needed).
function lineChart(series, maxFrames, current) {
  const W = 760, H = 280, left = 44, right = 110, top = 16, bottom = 40;
  const maxY = Math.max(...series.flatMap((s) => s.faults));
  const x = (n) => left + ((n - 1) / Math.max(1, maxFrames - 1)) * (W - left - right);
  const y = (v) => top + (1 - v / maxY) * (H - top - bottom);
  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Page faults for each number of frames">`;

  const tick = Math.max(1, Math.ceil(maxY / 5));
  for (let v = 0; v <= maxY; v += tick) {
    svg += `<line x1="${left}" x2="${W - right}" y1="${y(v)}" y2="${y(v)}" stroke="#ebe9e3"/>`;
    svg += `<text x="${left - 10}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  }
  for (let n = 1; n <= maxFrames; n++) {
    svg += `<text x="${x(n)}" y="${H - bottom + 20}" text-anchor="middle"${n === current ? ' style="font-weight:700;fill:#1b1e27"' : ""}>${n}</text>`;
  }
  svg += `<text x="${(left + W - right) / 2}" y="${H - 4}" text-anchor="middle">Number of frames</text>`;
  svg += `<line x1="${x(current)}" x2="${x(current)}" y1="${top}" y2="${H - bottom}" stroke="#3b4fd8" stroke-dasharray="4 4" opacity=".5"/>`;

  // Lines are drawn with a small sideways offset so equal values do not hide each other.
  series.forEach((s, i) => {
    const dy = (i - 1) * 2.5;
    const points = s.faults.map((v, k) => `${x(k + 1)},${y(v) + dy}`).join(" ");
    const color = COLORS[s.algorithm];
    svg += `<polyline points="${points}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>`;
    s.faults.forEach((v, k) => {
      svg += `<circle cx="${x(k + 1)}" cy="${y(v) + dy}" r="4" fill="#fff" stroke="${color}" stroke-width="2.5"><title>${NAMES[s.algorithm]}, ${k + 1} frames: ${v} faults</title></circle>`;
    });
    const lastV = s.faults[s.faults.length - 1];
    svg += `<text x="${x(maxFrames) + 12}" y="${y(lastV) + dy + 4 + (i - 1) * 12}" style="fill:${TEXT_COLORS[s.algorithm]};font-weight:700">${NAMES[s.algorithm]}</text>`;
  });
  return svg + "</svg>";
}

// ---- Switching views -------------------------------------------------------------------

function showView(view) {
  stop();
  state.view = view;
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.view === view));
  for (const v of ["simulate", "compare", "learn"]) $("view-" + v).hidden = v !== view;
  $("inputCard").hidden = view === "learn";
  $("algoField").hidden = view !== "simulate";
  $("runBtn").textContent = view === "compare" ? "Compare" : "Run simulation";
  if (view === "simulate" && state.run) goTo(state.step);
  if (view === "compare") renderCompare();
}

function setAlgorithm(algorithm) {
  state.algorithm = algorithm;
  document.querySelectorAll("#algoPicker button").forEach((b) => b.classList.toggle("active", b.dataset.algo === algorithm));
}

function loadExample(name) {
  const example = EXAMPLES[name];
  $("refString").value = example.pages;
  $("frames").value = example.frames;
  runSimulation(false);
}

// ---- Buttons and keys ------------------------------------------------------------------

function init() {
  for (const [id, icon] of [["firstBtn", "first"], ["prevBtn", "prev"], ["nextBtn", "next"], ["lastBtn", "last"]]) $(id).innerHTML = ICONS[icon];
  updatePlayButton();

  document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => showView(t.dataset.view)));
  document.querySelectorAll("#algoPicker button").forEach((b) => b.addEventListener("click", () => {
    setAlgorithm(b.dataset.algo);
    runSimulation(false);
  }));

  $("runBtn").addEventListener("click", () => runSimulation(true));
  $("refString").addEventListener("keydown", (e) => { if (e.key === "Enter") runSimulation(true); });
  $("randomBtn").addEventListener("click", () => {
    $("refString").value = randomReferenceString(20, 7).join(" ");
    runSimulation(false);
  });
  $("examples").addEventListener("change", (e) => {
    if (e.target.value) loadExample(e.target.value);
    e.target.value = "";
  });

  const changeFrames = (delta) => {
    $("frames").value = Math.max(1, Math.min(10, (Number($("frames").value) || 3) + delta));
    runSimulation(false);
  };
  $("framesDown").addEventListener("click", () => changeFrames(-1));
  $("framesUp").addEventListener("click", () => changeFrames(1));
  $("frames").addEventListener("change", () => runSimulation(false));

  $("firstBtn").addEventListener("click", () => { stop(); goTo(0); });
  $("prevBtn").addEventListener("click", () => { stop(); goTo(state.step - 1); });
  $("nextBtn").addEventListener("click", () => { stop(); goTo(state.step + 1); });
  $("lastBtn").addEventListener("click", () => { stop(); goTo(state.pages.length); });
  $("playBtn").addEventListener("click", () => (state.timer ? stop() : play()));
  $("speed").addEventListener("change", () => { if (state.timer) play(); });
  $("frameTable").addEventListener("click", (e) => {
    const cell = e.target.closest("[data-step]");
    if (cell) { stop(); goTo(Number(cell.dataset.step)); }
  });

  document.addEventListener("keydown", (e) => {
    if (state.view !== "simulate" || e.target.matches("input, select")) return;
    if (e.key === " " && e.target.matches("button")) return;   // a focused button already handles Space
    const keys = {
      ArrowRight: () => { stop(); goTo(state.step + 1); },
      ArrowLeft: () => { stop(); goTo(state.step - 1); },
      Home: () => { stop(); goTo(0); },
      End: () => { stop(); goTo(state.pages.length); },
      " ": () => (state.timer ? stop() : play()),
    };
    if (keys[e.key]) { e.preventDefault(); keys[e.key](); }
  });

  loadExample("textbook");
}

init();
