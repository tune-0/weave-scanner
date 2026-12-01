# Weave Scanner

Photograph a woven fabric and the app names the weave, finds the repeat, estimates thread count
and exports a weave draft (WIF, PNG, CSV). It is an installable web app (PWA) that works offline.
Photos never leave the device. There is no build step and nothing to install except an editor.

[![Tests](https://github.com/tune-0/weave-scanner/actions/workflows/test.yml/badge.svg)](https://github.com/tune-0/weave-scanner/actions/workflows/test.yml)

<p>
  <img src="docs/screenshots/scan.png" alt="Scan tab" width="240" />
  <img src="docs/screenshots/result.png" alt="A result: 2/2 twill, with its draft and closest matches" width="240" />
  <img src="docs/screenshots/guide.png" alt="Weave guide" width="240" />
</p>

## Privacy

Everything runs in the browser. Photos are analysed on the device and are never uploaded. Saved scans live in this
browser's storage, and there is no server, account or tracking.

## Deploy

It is a static site with no build step, so any static host works. On Vercel, import the repo, choose the **Other**
preset and leave the build settings empty. Pushes to `main` redeploy it. Bump `CACHE_VERSION` in `sw.js` with every
release so installed copies update and show the "new version is ready" bar.

## Set up in VS Code

1. Install [VS Code](https://code.visualstudio.com/) and [Node.js 20+](https://nodejs.org/) (Node is only needed for the tests).
2. Unzip this folder, then in VS Code choose **File > Open Folder** and pick it.
3. Click **Install** when VS Code offers the recommended extensions (Live Server, Prettier, EditorConfig).
4. Open `index.html`, right-click in the editor and choose **Open with Live Server**.
   The app opens at http://127.0.0.1:8000 and reloads when you save.
   No Live Server? Run `npm start` in the terminal and open http://localhost:8000.
5. Run `npm test` in the terminal. All tests should pass.
6. Optional: `git init`, then commit.

## Design

A quiet, editorial look: warm monochrome, a serif for headlines, a sans for the interface and monospace for numbers.
Cards are 1px hairlines with an 8px radius and no shadows. Colour is rare: pale green and yellow for status, and
clay only inside drawings. Dark mode follows the system setting.

Fonts are system fonts by default (Newsreader, Geist and Geist Mono are used if installed). To self-host them,
put `.woff2` files in a `fonts/` folder, add `@font-face` rules at the top of `styles.css`, list the files in
`PRECACHE` in `sw.js` and bump `CACHE_VERSION`, so they also work offline.

## Tabs and History

The app has four tabs: **Scan**, **History**, **Identify** and **Guide**. The tab is kept in the URL hash
(`#scan`, `#history`, `#identify`, `#guide`), so the Back button works and the installed app's
long-press shortcuts (Scan, Saved scans) open the right tab.

- **Save** on a result stores the scan in History: photo with marks, one-repeat draft, weave name, match, repeat size
  and thread counts (if the photo width was entered). Saving again after a correction replaces that scan instead of duplicating it.
- **History** shows totals, a search box, filter chips (All, Recognised, Needs check) and one card per scan.
  Tap a card for the detail sheet: export WIF, PNG or CSV, or delete (with confirmation). **Clear all** empties it.
- **Recent scans** on the Scan tab shows the last three.
- Scans live in this browser's localStorage (newest 40), so they never leave the device.
  Scans saved by v7 still open; they just have no match or time recorded.

## Backup and restore

**Back up** (History tab) saves every scan, with its photo and draft, to one `.json` file. **Restore** adds the scans
from such a file; scans already saved are left alone, and the 40-scan limit still applies. Use it to move scans to a
new phone or to keep a copy, because clearing the browser's site data deletes the saved scans. The file format is
checked on import (`src/app/backup.js`).

## Sharing and names

On a phone or tablet that can share files, the **Export WIF / PNG / CSV** buttons and **Back up** open the share
sheet (Files, Drive, Mail, a weaving app). On a computer, or where sharing is not available, they download as before.
Closing the share sheet does nothing. Open a saved scan to give it a **Name** and **Notes**; both show in History,
are searched by the search box, are used for export file names and are kept in backups. Code: `saveFile` in `download.js`.

## WIF preview

**Preview the WIF file** (under the result, and in a saved scan) shows what the export contains: shafts and treadles,
the threading, the treadling and the tie-up, plus the raw file text with a **Copy** button. WIF is only read by weaving
software, so on a phone this is the way to check a draft; **PNG** shows it as a picture. Code: `wifpreview.js`;
`describeDraft` in `src/engine/export.js` feeds both the preview and the file.

## Tap to focus

On cameras that report a focus mode (mostly Android Chrome, rear camera), tapping the viewfinder focuses there and
shows a ring, then returns to continuous focus. Where it is not supported (iPhone, computers) taps do nothing.

## Updates and installing

When a new version is deployed, a bar offers **Reload**. The app never reloads by itself, so a scan in progress is
safe. On iPhone and iPad the **Install** button explains Share, then Add to Home Screen, since iOS has no install prompt.
On a phone held sideways the bottom tab bar stays, so the screen height goes to the content.

## Guide

The Guide shows one card per weave: a diagram (charcoal = warp, bone = weft, clay = extra yarn), name, also-known-as,
how to recognise it, examples and a collapsible **Care** note. Weaves with variants (rib, twill, pile) show small labelled
diagrams. The search box matches names, also-known-as, descriptions and examples. Identify results use the same cards.
Diagrams are schematic, not loom-ready drafts.

## Scanner Lab (testing on real fabric)

`lab.html` is a developer page, not part of the installed app. Open it with Live Server, add photos of fabrics
whose weave you know, pick each true weave, and press **Run all**. It shows pass or miss per photo, the repeat and
thread size found, and the runner-up guesses, and exports everything as CSV. Send that CSV (or the misses) when tuning
the constants in `crossings.js`, `period.js` and `angle.js`.

`npm run stress` is a second check: it renders known weaves under bad lighting, noise, blur, yarn twist and
two-colour cloth and reports how many the engine still names correctly. It names the six core weaves (plain, twill, satin, sateen,
basket) correctly in every condition except when threads are under about 6 pixels wide. Honeycomb is the least robust of
the textured weaves (its large floats blur together in two-colour cloth and heavy noise).

## Textured weaves and the Guide link

Besides plain, twill, satin, sateen, rib and basket, the scanner now names **honeycomb (waffle)**, **huckaback** and
**Bedford cord** from the pattern of crossings on the face. They use the same patterns as their Guide diagrams
(a test keeps the two in step), so they are schematic: real cloth of these types varies a lot, and a close match
is a hint, not proof. Check against the label or the Identify questions.

A result shows **See in Guide**, which opens the Guide at that weave's card and highlights it. The address
`#guide/twill` does the same from anywhere (route code in `route.js`).

## PDF

**PDF** (under a result, and in a saved scan) opens the browser's print dialog on a clean one-page sheet: the photo,
the draft, weave and match, repeat, thread counts, the loom draft (shafts, treadles, threading, treadling, tie-up) and
your notes. Choose **Save as PDF** there (on iPhone: Share, then Save to Files). It works offline and needs no library.
A saved scan prints its small saved thumbnail, so print from the Scan tab right after scanning for a sharper photo.
Code: `printsheet.js` (the words are plain data and tested) and the `@media print` section of `styles.css`.

## Saving limits

History keeps the newest 40 scans. Saving the 41st removes the oldest and the toast says so, with a reminder to use Back up.

## Checks and releases

- `npm test` runs the unit tests (no install needed), and `npm run stress` renders known weaves under bad light, noise and blur.
- `npm run e2e` is a browser smoke test: every tab at 320, 390, 768 and 1280 px (no sideways scroll, no console errors),
  scan, save, PDF, tab routing and offline use. It needs Playwright, which is not an app dependency:
  `npm install --no-save playwright && npx playwright install chromium`. GitHub Actions runs all three.
- `npm run release -- patch` (or `minor` / `major`) raises the version in `package.json` and the cache name in `sw.js`
  together, so installed copies update. `.vercelignore` keeps `lab.html`, `tools/`, `tests/`, `e2e/` and `docs/` off the live site.

## Best guess and confidence

The app always shows its closest weave, even when it is not a firm match, so there is never an empty answer. A match
under 80% is badged **Best guess**, and one near what random marks would score is badged **Low-confidence guess**
with a stronger caution. That level depends on the number of crossings read (`lowConfidenceBelow` in `explain.js`):
noise scores at most 54% on a normal photo but up to 70% on a tiny view, so a small view needs a higher score before
it counts as medium. **All weave types** lists Plain, Twill, Satin, Rib and Basket with their match, best first.
A guess is saved to History under its closest weave and marked **Check**.

## Zoom

Two Zoom sliders, label on the left and the value (1.0×) on the right:

- **Live camera:** uses the phone's own zoom when the browser offers it (Android Chrome usually does), which is sharper.
  Where it does not (most iPhones), the preview and the captured square are magnified digitally instead.
- **Check the detection:** crops the middle of the original photo (kept at up to 3600 px) and re-analyses it at full
  detail. Zooming in lowers the threads in view and makes each thread wider in pixels, which helps thin-thread warnings.
  Manual crossing corrections are cleared when the zoom changes.

## Automatic zoom

A new photo is analysed at 1.0×. If the threads come out thinner than about 6 pixels (or no rhythm is found), the app
zooms into the middle of the original by itself, up to 4×, and tries again, then keeps the first zoom that reads well.
The Zoom slider moves to the chosen value and a note says so. Moving the slider yourself switches the automatic choice off.
Zooming only helps while the photo still has detail: when a zoom no longer widens the threads, or would leave fewer than
8 threads in view, the search stops and the best earlier attempt is kept (with the usual "threads are only about N pixels
wide" caution). Code: `analyzeAuto` in `src/engine/autoscale.js`; the app passes it a function that crops the original.

## Cross-check of other areas

After the main reading, the engine reads the weave again from four overlapping windows (each 65% of the photo, one per corner),
each with its own tilt, spacing and grid position. The result card says how many agree ("All 4 other areas of the photo read
as the same weave."). If a clear majority names a different weave, a caution says so. A crease, shadow or lens edge usually
spoils one area, not all four, so this catches many wrong answers. It is a check, not a vote: the marks you can correct always
belong to the main reading. Code: `src/engine/consensus.js`; the wording is `areaCheckText` in `explain.js`.

## Camera

"Take photo" opens a live camera view with a square framing guide, a hint line (lighting and focus),
and Light / Flip buttons when the device supports them. Only the square is captured and analysed.

- The browser asks for camera permission the first time. If it is refused, the app says how to allow it.
- Browsers only allow the camera on **HTTPS** pages or **localhost / 127.0.0.1**. Live Server qualifies.
  On any other plain-HTTP address the button falls back to the file picker (which opens the camera app on phones).
- No camera, or a blocked one, never dead-ends: "Choose image" always works.

## How the code is organised

    index.html, styles.css       page and design (one stylesheet, sections in reading order)
    sw.js, manifest.webmanifest  offline support and installability
    src/engine/                  the analysis. No browser code, so it is testable in Node.
      image.js                   grayscale, blur, rotate
      angle.js                   how tilted are the threads?
      period.js                  thread spacing and grid position
      autoscale.js               picks the zoom when threads are too thin
      consensus.js               re-reads four areas of the photo as a cross-check
      crossings.js               warp or weft on top, per crossing
      draft.js                   draft matrix and repeat finder
      weaves.js                  library of known weaves + matcher
      export.js, measure.js      WIF/CSV and thread counts
      quality.js                 lighting and focus measurements
      analyze.js                 runs the steps above in order
      synthetic.js               fake fabric images for tests and the sample button
    src/app/                     the interface
      main.js                    wires buttons to the engine
      camera.js                  live camera, framing square, focus and light hints
      render.js                  canvas drawing
      loom.js                    the self-weaving swatch in the hero
      catalog.js, guide.js, identify.js  the Guide and Identify tabs (guide.js builds the weave cards)
      diagrams.js                weave diagrams (SVG) for the Guide cards. No DOM code, so it is tested
      history.js                 History tab, Recent scans card, detail sheet
      backup.js                  backup file: build, check and merge (no DOM, tested)
      records.js                 filtering, totals and date formatting for saved scans (no DOM, tested)
      route.js                   which tab a URL hash names (#History, #guide?x=1 all work)
      printsheet.js              the printable PDF sheet
      zoom.js                    zoom maths (crop region, camera zoom range). No DOM code, so it is tested
      icons.js                   every icon the app draws
      storage.js, download.js, source.js, sample.js
    tests/                       npm test

## Common changes

| I want to...                         | Edit                                                          |
| ------------------------------------ | ------------------------------------------------------------- |
| Add or change a card's text (also known as, examples, care) | `INFO` in `src/app/catalog.js` |
| Add or change a weave diagram        | `DIAGRAMS` in `src/app/diagrams.js` (a tile grid, or a free drawing) |
| Recognise another weave              | `src/engine/weaves.js`, add a line in `buildLibrary()`        |
| Make matching stricter or looser     | `RECOGNISED_AT` in `weaves.js`                                |
| Tune detection on real fabric        | constants at the top of `crossings.js`, `period.js`, `angle.js` |
| Change colours or fonts              | the tokens at the top of `styles.css`; diagram colours are `PALETTE` in `diagrams.js` |
| Restyle buttons, cards or tabs       | the matching section of `styles.css` (Controls: `.button--*`; Components: `.card*`; Navigation: `.tabs`) |
| Add a button style                   | add a `.button--name` rule, then use `class="button button--name"` |
| Add another tab                      | a `data-tab` button in `index.html`, a `data-panel` section, and the name in `TABS` in `main.js` |
| Add a new source file                | add it to `PRECACHE` in `sw.js` (a test reminds you)         |

## Testing while you edit

- The offline cache is switched off on localhost, so you always see your latest code.
- To test offline mode locally, open `http://127.0.0.1:8000/index.html?sw=1`, load the page once,
  then in Chrome DevTools > Network choose **Offline** and reload.
- Before publishing a change, bump `CACHE_VERSION` in `sw.js` so installed copies update.

## Testing on a phone

Install and camera access need **HTTPS**. Deploy the folder to Netlify Drop, GitHub Pages or Cloudflare Pages
(all free, no build settings needed). Android Chrome: menu > Install app. iPhone Safari: Share > Add to Home Screen.
To try your local copy on an Android phone without deploying, use Chrome DevTools "Remote devices" with port forwarding,
which lets the phone open `localhost:8000`.

## Known limits

- Reliable on plain, twill, satin/sateen and basket weaves. Anything else is reported as unrecognised.
- Needs a sharp, flat, evenly lit photo. The app zooms in by itself when threads are thin, but it cannot add detail the photo does not have: if threads stay under about 6 pixels wide, take the photo closer.
- Only tested on generated fabric images so far. Real fabric will need tuning of the constants above.
