# Manual Verification — Calculate Total Bill

Based on: architecture.md v2   Version: 1   Status: Draft

This record is completed by the human reviewer, not by an agent. No result below has been run. `Not Found` means the check has not been done and no value was invented. Replace each `Not Found` in `Browser and version`, `Viewport`, `Result`, `Date` and `Tester` only after you run the procedure yourself.

These checks cover NFR-1, NFR-2, NFR-3, NFR-4, NFR-8 and NFR-9. Node tests cannot prove them (`docs/architecture.md` section 9.2). The automated tests are proxies only. Until this record is filled in, the six requirements are reported as "Not verified in Node (manual)".

## How to run

1. Install Node.js 20 or later.
2. Run `npm start`. It prints `http://127.0.0.1:<port>`.
3. Open that address in each browser of the matrix below. Do not open `index.html` from disk (`file://` is not supported).

## Minimum browser matrix

| Item | Scope |
|------|-------|
| Chromium browser | Chrome or Edge, desktop |
| Firefox | Desktop |
| Safari | Only if available |
| Viewports | DevTools device emulation at 320, 768 and 1280 CSS px |

Accepted risks (confirmed at gate G3, 2026-12-01):

- Browsers and versions outside the matrix (for example Edge when Chrome was run, older versions, Chrome on Android, Safari on iOS).
- Real devices. The dev server binds to `127.0.0.1` and has no `--host` option, so a phone cannot reach it. A deployment to a static host that you open on a phone is optional.
- Repeat screen-reader announcements. A repeated identical result may not be announced a second time (risk R-8).

Record any browser, version or check you skip as an accepted-risk note in the `Result` cell of the matching row.

## Procedures

| NFR | Procedure |
|-----|-----------|
| NFR-1 (simple interface) | Load the page. Confirm it shows exactly 2 text inputs, 1 button and 1 result area, each input has a visible label, and a valid calculation takes 3 actions (type price, type quantity, click). |
| NFR-2 (100 ms response) | In Chrome DevTools Performance panel (or a `performance.now()` pair in the console), click Calculate Total with price `999999.99` and quantity `99999`, and again with invalid input. Confirm click to paint is 100 ms or less. |
| NFR-3 (messages and assistive technology) | With a screen reader (NVDA or VoiceOver), trigger each of the six messages. Confirm each message is announced on click, is read with its field, and is one sentence of 80 characters or fewer. |
| NFR-4 (320, 768 and 1280 px layout) | In the DevTools device toolbar at 320, 768 and 1280 CSS px, show all six messages and the largest total (price `999999.99`, quantity `99999`). Confirm no horizontal scrollbar and everything is visible and usable. At 320 px, measure the button and confirm it is at least 44 x 44 CSS px. |
| NFR-8 (no requests, no storage) | Open the DevTools Network tab, clear it after load, and click Calculate Total several times. Confirm 0 new requests. In the Application tab, confirm cookies, local storage and session storage are empty. |
| NFR-9 (browsers) | In each matrix browser, served over `http://`, run scenarios S-1 to S-6 from `docs/requirements.md`. Confirm each gives the expected total or message. Record the browser name and version. |

## Results

One row per NFR, browser and viewport run. Add a row for each extra run.

| NFR | Procedure | Browser and version | Viewport | Result | Date | Tester |
|-----|-----------|---------------------|----------|--------|------|--------|
| NFR-1 | See Procedures, NFR-1 | Not Found | Not Found | Not Found | Not Found | Not Found |
| NFR-2 | See Procedures, NFR-2 | Not Found | Not Found | Not Found | Not Found | Not Found |
| NFR-3 | See Procedures, NFR-3 | Not Found | Not Found | Not Found | Not Found | Not Found |
| NFR-4 | See Procedures, NFR-4 | Not Found | Not Found | Not Found | Not Found | Not Found |
| NFR-8 | See Procedures, NFR-8 | Not Found | Not Found | Not Found | Not Found | Not Found |
| NFR-9 | See Procedures, NFR-9 | Not Found | Not Found | Not Found | Not Found | Not Found |
