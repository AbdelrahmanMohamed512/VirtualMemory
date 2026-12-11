# Virtual Memory Management Simulator

Operating Systems project (Chapter 6: Virtual Memory).

The simulator shows how virtual memory handles page requests with three page replacement
algorithms: **FIFO**, **LRU** and **Optimal**. It displays the frame contents after each page
request and calculates the total number of page faults and page hits.

## How to run

Open `app/index.html` in any browser (double-click it). Nothing has to be installed and no
internet connection is needed.

1. Type a reference string, for example `7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1`,
   or choose one from **Examples** or press **Random**.
2. Set the number of frames (1 to 10) and choose an algorithm.
3. Press **Run simulation**. Use the player buttons (or the arrow keys and Space) to go step by step.
4. Open **Compare** to run all three algorithms on the same input, and **How it works** for a short explanation.

## Tests

With Node.js installed:

```
node tests/algorithms.test.js
```

## Files

| Path | What it is |
|---|---|
| `app/algorithms.js` | FIFO, LRU, Optimal and the simulation (the operating-system part) |
| `app/app.js` | The screen: input, frame table, statistics, comparison and chart |
| `app/index.html`, `app/style.css` | Page layout and design |
| `tests/algorithms.test.js` | 16 tests against the textbook answers |
| `docs/Project_Report.pdf` | The written report |
| `docs/Presentation.pptx` | The presentation |
| `docs/Demo_Video.mp4` | Short video of the project running |
| `tools/` | Scripts that build the report, the slides, the video and the ZIP |

## Team

| Name | ID | Part of the project |
|---|---|---|
| Abdelrahman Mohamed | 192400296 | Team lead: user interface, demo video |
| Youssef Ashraf | 192400298 | FIFO and LRU algorithms |
| Ebrahem Mohamed | 192400527 | Optimal algorithm, comparison chart |
| Rokaia Ebrahem | 192400365 | Testing, written report |
