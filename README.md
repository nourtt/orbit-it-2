Orbit IT — Assignment 2
=======================

Orbit IT compares two React implementations of a dashboard for 5,000 synthetic IT course enrolments. Both support search, sorting, course and status filters, saved records and an insights dialog. No account, database, external API or student data is required. Saved IDs live in React state and reset on a page reload.

Quick start from the ZIP
------------------------

Extract the entire folder. Open a terminal in the directory containing package.json. With Node.js 20 or newer and npm installed, the included production builds run offline.

```sh
npm run preview
```

Open [the performance lab](http://127.0.0.1:4173/). The [initial application](http://127.0.0.1:4173/initial/) and [optimized application](http://127.0.0.1:4173/optimized/) can also be opened directly. Stop the local server with Ctrl+C. The server binds to loopback only. If the port is busy on macOS or Linux, use `PORT=4174 npm run preview` and follow the printed address. The JavaScript modules need HTTP, so opening index.html directly from disk will not start the application.

Building from source
--------------------

For a fresh Git checkout or after editing source, install the pinned direct dependencies, run the unit tests and start a new build. The tested build used Node.js 26.10.0, React 18.3.1, esbuild 0.25.12, Luxon 3.7.2 and Lucide React 0.553.0. The standalone lab adds React DevTools Core 6.1.5. A fresh install requires access to the npm registry.

```sh
npm install
npm test
npm start
```

To rebuild without starting the server, use `npm run build`. This regenerates dist and prints raw and gzip sizes for each JavaScript file. The source, tests, reports and saved measurements are separate from the generated directory.

Reproducing the experiment
---------------------------

Use a foreground tab with browser extensions disabled to avoid duplicate profiling hooks. On the lab page, choose Profile updates. It tests the baseline, a virtualization-only control and the optimized build. Each toggles IT-00001 seven times. Save raw JSON before starting a different test. The lab embeds the React DevTools profiling backend in the profiling builds and uses a custom results table. It does not require the browser extension.

Test startup runs five pairs of production trials, alternating the order. Each trial opens a new document, saves IT-00001, searches for Database Systems and opens Course insights. The lab checks for 667 matches, verifies that the histogram covers the same 667 records and checks the number of new scripts on opening the dialog. Wait for the completion message. Browser speed, cache state and load can change the medians.

The mount metric uses performance.mark in a layout effect. Interaction durations use a MutationObserver followed by a geometry read and performance.measure. These are controlled action-to-layout intervals. They exclude paint and should not be interpreted as INP, LCP or Lighthouse scores.

```sh
npm run verify
```

This command needs no installed dependencies. It checks the saved medians, row counts, monthly totals, script requests and comparison percentages. When dist is present it also starts a temporary loopback server, checks the routes and JavaScript sizes, then stops the server. To compare a new run, keep the original evidence files and save the new downloads separately.

Lighthouse and Chrome DevTools
------------------------------

The supplied results use real React DevTools backend data and browser timing APIs. A Lighthouse run and a native Chrome Performance panel capture were unavailable in the measurement environment. The following command runs a separate local audit. It needs Chrome, npm and network access for npx to fetch Lighthouse 12.8.2 on first use. It serves the two production builds on a temporary loopback port. No public deployment is involved.

```sh
npm run audit
```

The script requests three desktop performance audits per build, alternating order. For a quick single pair on macOS or Linux, use `RUNS=1 npm run audit`. On completion, open the timestamped local-audits directory. It contains a comparison CSV, a JSON summary and per-run folders with Lighthouse HTML and JSON, traces and DevTools logs. The script also extracts the page image if Lighthouse returned one. Open an HTML report to capture the score panel. Keep local scores separate from the supplied browser timings.

For a manual browser trace, open the initial app in Chrome DevTools, choose Performance and start a recording. Reload, save IT-00001, search for Database Systems and open Course insights. Stop recording. Inspect the main thread and the orbit-mounted mark. Repeat with the optimized app under the same conditions. In Network, select JS, disable cache and reload. The optimized build requests the Insights module only after opening the panel. Capture the two views for comparison. See [Chrome Performance](https://developer.chrome.com/docs/devtools/performance/reference/) and the [Lighthouse CLI](https://github.com/GoogleChrome/lighthouse#cli-options).

Source map
----------

The baseline is in src/initial/App.jsx and the final version is in src/optimized/App.jsx. The control uses the baseline with WINDOW_ONLY enabled only for its profiling build. The dataset and range calculation are in src/shared/model.js. WindowedGrid.jsx mounts a fixed-height slice with four rows of overscan on each side. Insights.jsx and months.js group the current results by course and calendar month. The at-risk label is an illustrative rule. It is not an academic prediction.

The lab directory contains the benchmark driver and the in-page DevTools connection. scripts/build.mjs configures the separate entry points and follows every static import in the esbuild metafile. scripts/verify.mjs recomputes the comparison. scripts/audit.mjs runs the optional Lighthouse pass.

Evidence and documents
----------------------

[Technical report](docs/Orbit-IT-Report.pdf) covers the method, measurements and interpretation. [Oral defense notes](docs/Orbit-IT-Defense.pdf) include an English demonstration and Russian rehearsal notes. The [comparison CSV](evidence/comparison.csv) gives the exact before and after figures. Positive percentages are reductions. A negative number means the optimized value is larger.

[React recording](evidence/Orbit-React-Profiler.jpg) and [production timings](evidence/Orbit-Production.jpg) are browser screenshots of the lab. The raw exports are [profile.json](evidence/profile.json) and [production.json](evidence/production.json). [bundles.json](evidence/bundles.json) lists each minified file, its gzip estimate and the contribution from Luxon. The complete esbuild metafiles are included in dist. The dashboard screenshots show the initial viewport, final row and insights dialog.

Private GitHub setup
--------------------

No repository has been published. The ZIP contains the repository contents and a prebuilt dist directory for offline use. The .gitignore excludes generated files, node_modules and local audit runs. To preserve both implementations, keep src/initial and src/optimized together. If creating a GitHub repository later, initialize Git in the extracted folder and choose private visibility. Rebuild after a fresh clone.
