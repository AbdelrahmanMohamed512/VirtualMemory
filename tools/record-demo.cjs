// Records the demo video and the screenshots used in the report and the slides.
//   node tools/record-demo.cjs        (needs Playwright with Chromium, and ffmpeg for the .mp4)
const { chromium } = require("playwright");
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const APP = "file://" + path.join(ROOT, "app/index.html");
const SHOTS = path.join(ROOT, "docs/screenshots");
const VIDEO_DIR = path.join(ROOT, "docs/.video-tmp");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function screenshots(browser) {
  const page = await browser.newPage({ viewport: { width: 1360, height: 860 }, deviceScaleFactor: 2 });
  await page.goto(APP);
  const shot = (name, options = {}) => page.screenshot({ path: path.join(SHOTS, name), ...options });

  await page.click("#firstBtn");
  for (let i = 0; i < 7; i++) await page.click("#nextBtn");
  await shot("1-simulate-fifo.png", { fullPage: true });
  await page.locator(".table-card").screenshot({ path: path.join(SHOTS, "2-frame-table.png") });

  await page.click('#algoPicker [data-algo="LRU"]');
  await shot("3-simulate-lru.png", { fullPage: true });
  await page.click('#algoPicker [data-algo="OPTIMAL"]');
  await shot("4-simulate-optimal.png", { fullPage: true });

  await page.click('.tab[data-view="compare"]');
  await page.locator(".compare-cards").screenshot({ path: path.join(SHOTS, "5-compare-cards.png") });
  await page.selectOption("#examples", "belady");
  await page.locator("#view-compare > .card").first().screenshot({ path: path.join(SHOTS, "6-belady-chart.png") });
  await page.click('.tab[data-view="learn"]');
  await shot("7-how-it-works.png", { fullPage: true });
  await page.close();
}

async function video(browser) {
  fs.rmSync(VIDEO_DIR, { recursive: true, force: true });
  const context = await browser.newContext({ viewport: { width: 1360, height: 1000 }, recordVideo: { dir: VIDEO_DIR, size: { width: 1360, height: 1000 } } });
  const page = await context.newPage();
  await page.goto(APP);
  await wait(2500);

  // 1. Type a reference string and run FIFO step by step.
  await page.fill("#refString", "");
  await page.type("#refString", "7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1", { delay: 45 });
  await page.selectOption("#speed", "800");
  await page.click("#runBtn");
  await wait(20 * 800 + 2500);

  // 2. Step backwards and forwards by hand.
  await page.click("#firstBtn"); await wait(800);
  for (let i = 0; i < 5; i++) { await page.click("#nextBtn"); await wait(900); }
  await page.click("#lastBtn"); await wait(1500);

  // 3. The same input with LRU and Optimal.
  await page.click('#algoPicker [data-algo="LRU"]'); await wait(3000);
  await page.click('#algoPicker [data-algo="OPTIMAL"]'); await wait(3000);

  // 4. Change the number of frames.
  await page.click("#framesUp"); await wait(2200);
  await page.click("#framesDown"); await wait(1500);

  // 5. Compare all three, then Belady's anomaly.
  await page.click('.tab[data-view="compare"]'); await wait(3500);
  await page.mouse.wheel(0, 500); await wait(2500);
  await page.mouse.wheel(0, -500); await wait(800);
  await page.selectOption("#examples", "belady"); await wait(2000);
  await page.mouse.wheel(0, 420); await wait(4500);
  await page.mouse.wheel(0, -420); await wait(800);

  // 6. Wrong input shows a clear message.
  await page.click('.tab[data-view="simulate"]'); await wait(800);
  await page.fill("#refString", "1 2 x 3"); await page.click("#runBtn"); await wait(2500);
  await page.click('#algoPicker [data-algo="FIFO"]'); await wait(600);
  await page.fill("#refString", ""); await page.type("#refString", "1 2 3 4 1 2 5 1 2 3 4 5", { delay: 40 });
  await page.click("#runBtn"); await wait(12 * 800 + 1500);

  // 7. How it works.
  await page.click('.tab[data-view="learn"]'); await wait(4000);

  const recorded = await page.video().path();
  await context.close();
  const out = path.join(ROOT, "docs/Demo_Video.mp4");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", recorded, "-c:v", "libx264", "-preset", "slow", "-crf", "22", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out]);
  fs.rmSync(VIDEO_DIR, { recursive: true, force: true });
  console.log("Video: " + out);
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch();
  await screenshots(browser);
  await video(browser);
  await browser.close();
})();
