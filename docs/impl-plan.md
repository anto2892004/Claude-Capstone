# Implementation Plan — Calculate Total Bill

Based on: architecture.md v2, requirements.md v2   Version: 1   Status: Approved

Design-review decisions carried in: AD-5 to AD-8 (human, G3), DR-14 (dev-server exports), DR-15 (tag text), DR-16 (fake probe), DR-17 (NFR-1 manual row), DR-18 (doc nits, optional). Architecture section 10 is the file list, section 4 the exported names, section 12 the coverage source.

Conventions for every task: one logical commit tied to the task ID; JavaScript follows `.claude/skills/js-implementation/SKILL.md` (ES modules, named exports, `.js` import extensions, `const` by default, one-line JSDoc on public functions); tests use `node:test` and `node:assert/strict`, are named with the requirement id, and use no clock, timer, random value or network. `.env.example` and `.gitignore` already exist and are not rewritten. No task touches `docs/requirements.md`, `docs/architecture.md` or `docs/design-review.md` except the optional T-37 (architect-owned).

Honest scope note: NFR-1, NFR-2, NFR-3, NFR-4, NFR-8 and NFR-9 are only partly checkable in Node. The tasks below build automated proxies and a blank manual record. Those NFRs are not satisfied by automated tests, and they are complete only when the human fills `docs/manual-verification.md` (T-36).

## 1. Task List

| ID | Group | Title | Description / done-when | Covers | Component | Depends on | Status | Blocked? |
|----|-------|-------|--------------------------|--------|-----------|------------|--------|----------|
| T-01 | P0 | Scaffold package.json | Create `package.json` with `"private": true`, `"type": "module"`, `"engines": { "node": ">=20" }`, scripts `"test": "node --test"` and `"start": "node scripts/dev-server.js"`, and no `dependencies` or `devDependencies` keys. Done when `node -e` can parse it and shows those exact fields. No other file is created or changed. | NFR-8, NFR-10 | package.json | — | Done | No |
| T-02 | P0 | Generate package-lock.json | Run `npm install --package-lock-only` once (needs human approval, this repo's settings gate `npm install*`). Done when `package-lock.json` exists, lists no packages besides the root, and `npm audit` exits 0 with 0 vulnerabilities (architecture DR-9). | NFR-8, NFR-10 | package-lock.json | T-01 | Done | Yes |
| T-03 | P0 | billing-constants.js | Create `src/billing-constants.js` exporting `MAX_PRICE_CENTS` (`99999999n`), `MAX_QUANTITY` (`99999n`), `CENTS_PER_UNIT` (`100n`), `MAX_PRICE_INTEGER_DIGITS` (derived `String(MAX_PRICE_CENTS / CENTS_PER_UNIT).length`, equals 6), `MAX_QUANTITY_DIGITS` (derived `String(MAX_QUANTITY).length`, equals 5), and `REQUIRED_PRICE_MESSAGE` (MSG-1), `REQUIRED_QUANTITY_MESSAGE` (MSG-2), `INVALID_PRICE_MESSAGE` (MSG-3), `PRICE_TOO_LARGE_MESSAGE` (MSG-4), `INVALID_QUANTITY_MESSAGE` (MSG-5), `QUANTITY_TOO_LARGE_MESSAGE` (MSG-6) with the exact texts of requirements section 3. No imports, no browser or Node globals. Test criteria: the literal texts and the two derived counts are asserted in T-11 and T-23; the 80-character, one-period and MSG-4/MSG-6 number-match checks are asserted in T-28. | FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-13, FR-11, NFR-3 | billing-constants.js | T-01 | Done | No |
| T-04 | P0 | Fixture validation-cases.json | Create `tests/fixtures/validation-cases.json`: arrays `price` and `quantity` of `{ "text", "expect" }` where `expect` is either `{ "ok": true, "value": "<decimal string of cents or quantity>" }` or `{ "ok": false, "message": "<constant name>" }`. Include every example in FR-5 to FR-10 and FR-17 (empty, spaces, `0`, `0.00`, `-5`, `abc`, `1e3`, `1,5`, `+5`, `.5`, `5.`, `5.123`, `1 000`, `-0`, `2.5`, `2.0`, `00`, `007`, `007.50`, `0.01`, `999999.99`, `1000000`, `1`, `99999`, `100000`, 20-digit values, a non-ASCII digit case). Plain data, no secrets, no values over 200 characters (long values are generated in T-23). Done when the file parses as JSON and each FR-5 to FR-10 and FR-17 example appears at least once. | FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-17 | tests/fixtures | T-03 | Done | No |
| T-05 | P0 | Fixture hostile-inputs.json | Create `tests/fixtures/hostile-inputs.json`: an array of at least 6 strings including `<img src=x onerror=alert(1)>`, `<script>alert(1)</script>`, `"><svg onload=alert(1)>`, `javascript:alert(1)`, `&lt;b&gt;`, and a string with a NUL character written as an escape. Fake data only. Done when the file parses and has at least 6 entries. | NFR-7, NFR-6 | tests/fixtures | T-01 | Done | No |
| T-06 | P0 | Fake-elements helper | Create `tests/helpers/fake-elements.js` exporting `createFakeElement(initialValue)` returning `{ element, probe }`, and `createFakeDocument(idList)` returning `{ document, probes }` where `document.getElementById(id)` returns the proxied element for a listed id and `null` otherwise. `element` is a `Proxy` that allows only `value`, `textContent`, `setAttribute`, `removeAttribute`, `addEventListener`; it throws on any other string-key get or set, and returns `undefined` for symbol keys and for `then` (DR-16). Coercion: `setAttribute(name, v)` stores `String(v)`; `textContent = null` reads back as `""`. `probe` is unproxied: `getAttribute(name)`, `hasAttribute(name)`, `click()` (calls every registered click listener), `listenerCount()`, `value`, `textContent`, and a `calls` log of member names touched. Done when T-07 passes. | NFR-10, NFR-7 | tests/helpers | T-01 | Done | No |
| T-07 | P0 | Test the fake-elements helper | Create `tests/fake-elements.test.js` (DR-12, DR-16): get and set of `id`, `classList`, `innerHTML` throw; symbol keys and `then` return `undefined`; `setAttribute('aria-invalid', true)` stores the string `"true"`; `removeAttribute` removes it; `textContent = null` reads `""`; `probe.click()` runs a listener added through `addEventListener('click', fn)`; `createFakeDocument(['a'])` returns `null` for `'b'`. Done when `node --test tests/fake-elements.test.js` passes with the real counts shown. | NFR-10, NFR-7, NFR-3 | tests/helpers | T-06 | Done | No |
| T-08 | P1 | money-formatter.js | Create `src/money-formatter.js` exporting `formatCents(cents)`: input must be a non-negative `bigint`, else throw `TypeError` (no message text from input); output is the integer part grouped by commas, a period, exactly two fraction digits, no symbol, built from `BigInt.toString()` (no `Intl`, no float). Imports nothing. Done when T-09 passes. | FR-11, NFR-5 | money-formatter.js | T-01 | Todo | No |
| T-09 | P1 | Test money-formatter | Create `tests/money-formatter.test.js`: `0n` gives `0.00`, `1n` gives `0.01`, `30000n` gives `300.00`, `123456789n` gives `1,234,567.89`, `9899999900001n` gives `98,999,999,000.01`; `5` (number), `'5'`, `-1n`, `null` each throw `TypeError`. Test names carry `fr11_` or `nfr5_`. | FR-11, NFR-5 | money-formatter.js | T-08 | Todo | No |
| T-10 | P1 | input-validator.js | Create `src/input-validator.js` exporting `validatePrice(text)` and `validateQuantity(text)`. Steps (architecture section 6): non-string input is treated as a programmer error and throws `TypeError`; `trim()`; empty gives MSG-1 or MSG-2; price grammar `^[0-9]+(\.[0-9]{1,2})?$`, quantity grammar `^[0-9]+$`; strip leading zeros from the integer part; an empty integer part is zero and `BigInt("")` is never called; if the remaining integer digits exceed `MAX_PRICE_INTEGER_DIGITS` or `MAX_QUANTITY_DIGITS` return MSG-4 or MSG-6 with no `BigInt` conversion; otherwise convert once, price to cents (`integer * CENTS_PER_UNIT + fraction padded to 2 digits`), reject `0n` with MSG-3 or MSG-5, and compare exactly with `MAX_PRICE_CENTS` or `MAX_QUANTITY`. Returns `{ ok: true, value }` or `{ ok: false, message }`; never throws for any string. Messages and limits are imported, never retyped. Done when T-11 and T-23 pass. | FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-11, FR-17, NFR-6, NFR-7 | input-validator.js | T-03 | Todo | No |
| T-11 | P1 | Test input-validator (table) | Create `tests/input-validator.test.js` that reads `validation-cases.json` with `node:fs` and asserts, per case, the exact `message` (compared with the imported constant) or exact `value` (`BigInt` of the expected string). Also asserts once each the six literal message texts from requirements section 3 and `MAX_PRICE_INTEGER_DIGITS === 6` and `MAX_QUANTITY_DIGITS === 5`. Test names carry the FR id (for example `fr7_negative_price_returns_msg3`). | FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-17, NFR-6 | input-validator.js | T-04, T-10 | Todo | No |
| T-12 | P1 | bill-calculator.js | Create `src/bill-calculator.js` exporting `calculateBill(priceText, quantityText)`. Always runs both validators (A-12); only if both are ok multiplies the `BigInt` values and returns `{ ok: true, totalText: formatCents(cents * quantity) }`; otherwise returns `{ ok: false, errors: { price, quantity } }` with the message string for a failing field and `null` for a valid one. Holds no state; never throws for any string. Done when T-13 passes. | FR-4, FR-11, FR-13, FR-14, NFR-5, NFR-6 | bill-calculator.js | T-08, T-10 | Todo | No |
| T-13 | P1 | Test bill-calculator | Create `tests/bill-calculator.test.js`: `100` x `3` gives `300.00`; `19.99` x `3` gives `59.97`; `0.10` x `3` gives `0.30`; `999999.99` x `99999` gives `98,999,999,000.01`; `0.01` x `1` gives `0.01`; `007.50` x `2` gives `15.00`; `  100  ` x ` 3 ` gives `300.00`; both invalid returns two non-null errors; one invalid returns one non-null error and no `totalText`; two successive calls with different inputs do not affect each other. Names carry `fr11_`, `fr13_`, `fr14_`. | FR-4, FR-11, FR-13, FR-14, FR-17, NFR-5 | bill-calculator.js | T-12 | Todo | No |
| T-14 | P1 | index.html | Create `index.html` with `<head>` order exactly: `<meta charset="utf-8">`, CSP meta (`default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'`), viewport meta `width=device-width, initial-scale=1`, `<title>`, `<link rel="stylesheet" href="src/styles.css">`, `<script type="module" src="src/main.js"></script>`. Body: label `Item price` (`for` price-input) with `<input type="text" inputmode="decimal" id="price-input" aria-describedby="price-error">`; label `Item quantity` with `<input type="text" inputmode="numeric" id="quantity-input" aria-describedby="quantity-error">`; `<button type="button" id="calculate-button">Calculate Total</button>`; message elements `price-error` and `quantity-error` with `aria-live="polite"`; a `Total` label with result element `total-value` (`aria-live="polite"`). No `<form>`, no `style=`, no `on*=` attribute, no inline script, no external URL. Ids match `ELEMENT_IDS` in T-19. | FR-1, FR-2, FR-3, FR-13, NFR-1, NFR-3, NFR-4, NFR-5, NFR-7, NFR-8 | index.html | T-01 | Todo | No |
| T-15 | P1 | styles.css | Create `src/styles.css`: mobile-first single column, `box-sizing: border-box`, inputs `width: 100%`, button with `min-height: 44px` and `min-width: 44px`, `overflow-wrap: anywhere` on message and result elements, a `max-width` container (not a fixed `width`). No `@import`, no `url(` with a scheme. Done when the file parses visually in the T-36 manual run and T-30 passes. | NFR-1, NFR-4 | styles.css | T-14 | Todo | No |
| T-16 | P1 | bill-form-controller.js | Create `src/bill-form-controller.js` exporting class `BillFormController` with constructor `{ priceInput, quantityInput, calculateButton, priceError, quantityError, totalValue }` and `init()` that adds one `click` listener to `calculateButton`. The handler, synchronous with no `await`, first sets `priceError`, `quantityError` and `totalValue` `textContent` to `""` and removes `aria-invalid` from both inputs; then reads both `value`s, calls `calculateBill`; on success sets `totalValue.textContent = totalText`; on failure writes each non-null message to its own error element and sets `aria-invalid` to `"true"` on that input. Uses only `value`, `textContent`, `setAttribute`, `removeAttribute`, `addEventListener`. Never writes `value`, never calls `innerHTML`, has no `try/catch` and no `console` call. Done when T-17 and T-18 pass. | FR-3, FR-4, FR-12, FR-13, FR-14, FR-15, FR-16, NFR-2, NFR-3, NFR-6, NFR-7 | bill-form-controller.js | T-12 | Todo | No |
| T-17 | P1 | Test controller behaviour | Create `tests/bill-form-controller.test.js` with fakes from T-06: success shows `300.00`; a failure after a success removes the total; messages are cleared before evaluation and appear once after two identical clicks (FR-15); both-invalid shows MSG-3 and MSG-5 each in its own element; one invalid shows one message; changing a field without a click leaves the total (FR-16 edge); price `100` then quantity `4` gives `400.00` and price `50` gives `150.00` (S-6); field `value` is never cleared; `aria-invalid` is `"true"` on failing fields and absent after a later valid click; exactly one click listener is added. | FR-3, FR-4, FR-13, FR-14, FR-15, FR-16, NFR-3 | bill-form-controller.js | T-06, T-16 | Todo | No |
| T-18 | P1 | Test controller safety and recovery | Add to `tests/bill-form-controller.test.js` (separate `describe` blocks, same file): each string in `hostile-inputs.json` entered in either field leaves no hostile substring in any element `textContent` or attribute (NFR-7); alternating hostile and valid inputs on one controller always ends with the correct total (NFR-6); the whole handler is called through `probe.click()` and the DOM is updated before the call returns, with no promise returned (NFR-2 proxy; this is not a timing test); the `calls` log shows only the five allowed members. | FR-12, NFR-2, NFR-6, NFR-7 | bill-form-controller.js | T-05, T-17 | Todo | No |
| T-19 | P1 | app.js | Create `src/app.js` exporting `ELEMENT_IDS` (`priceInput: 'price-input'`, `quantityInput: 'quantity-input'`, `calculateButton: 'calculate-button'`, `priceError: 'price-error'`, `quantityError: 'quantity-error'`, `totalValue: 'total-value'`) and `startApp(documentLike)`: looks up each id with `getElementById`, throws `Error` naming the missing id (no user text) when one is `null`, builds `BillFormController`, calls `init()`, returns it. No import-time side effect, no `document` global read. Done when T-21 passes. | FR-1, FR-2, FR-3, FR-4, NFR-6 | app.js | T-14, T-16 | Todo | No |
| T-20 | P1 | main.js | Create `src/main.js` containing the import of `startApp` and one call `startApp(document)`. Nothing else. Done when `index.html` references `src/main.js` and the file has no other statement. | FR-4, NFR-6, NFR-9 | main.js | T-19 | Todo | No |
| T-21 | P1 | Test app wiring | Create `tests/app.test.js` part 1: parse the six ids from `index.html` (using `node:fs`, not a DOM) and assert the set equals the values of `ELEMENT_IDS`; `startApp` with `createFakeDocument` over those ids returns a controller and registers exactly one click listener on the button; `startApp` with one id absent throws an `Error` whose message contains that id and no other text from the fake; the thrown error text has no stack or path. | FR-1, FR-2, FR-3, FR-4, NFR-6 | app.js | T-06, T-14, T-19 | Todo | No |
| T-22 | P1 | Test S-1 to S-6 end to end | Add to `tests/app.test.js` part 2, one named test each through `startApp` and fakes: `s1_calculates_300_00`, `s2_empty_price_shows_msg1_no_total`, `s3_empty_quantity_shows_msg2_no_total`, `s4a_negative_price_shows_msg3`, `s4b_negative_quantity_shows_msg5`, `s5_decimal_quantity_shows_msg5`, `s6_recalculate_replaces_total`. Each asserts the exact message or total, and that the total element is empty on failure. | FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-9, FR-12, FR-13, FR-14, FR-16, NFR-6 | app.js | T-21 | Todo | No |
| T-23 | P2 | Validator edge-case tests | Add to `tests/input-validator.test.js` (separate `describe`, cases generated in code with `"0".repeat(n)` and `"9".repeat(n)`, not pasted): quantity `"0".repeat(24) + "1"` is ok with value `1n`; quantity `"0000"` gives MSG-5; price `"000.00"` gives MSG-3; quantity `"0".repeat(100000) + "1"` is ok with value `1n`; price `"0".repeat(25) + "0.01"` is ok with `1n`; price `"0000.05"` is ok with `5n`; NBSP-wrapped `"\u00a0100\u00a0"` is ok for quantity (trim defines whitespace); a 100,000-digit `"9"` string gives MSG-4 (price) and MSG-6 (quantity); full-width and Arabic-Indic digits give MSG-3 and MSG-5; a 20-digit value gives MSG-4 and MSG-6; `validatePrice(5)` and `validateQuantity(null)` throw `TypeError`. Names carry `fr8_`, `fr10_`, `fr17_`, `nfr6_`. | FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-17, NFR-6 | input-validator.js | T-11 | Todo | No |
| T-24 | P2 | dev-server.js | Create `scripts/dev-server.js`, import-safe (DR-14): importing it starts no server and reads no `process.argv`. Exports `resolveRequestPath(urlText)` returning `{ status, file, contentType }`, `parsePort(text)` returning an integer 1..65535 or throwing `Error` with a one-line message, `createRequestHandler(readFile)` returning a plain `(req, res)` function, and `formatListenUrl(address)` returning `http://127.0.0.1:<port>`. Allow-list per architecture section 8: `/` and `/index.html` serve `index.html`; `^/src/[a-z][a-z-]*\.(js\|css)$` (the backslash before the pipe is Markdown escaping only, the regex alternation is `(js\|css)` without a backslash) selects a file from a fixed table of `.html`, `.js`, `.css` with content types; query and fragment ignored; decode once inside a guard (`URIError` gives 400); everything else fixed-text 404; non-`GET` gives 405; headers `X-Content-Type-Options: nosniff` and `Cache-Control: no-store`. A `main` function binds `127.0.0.1` only (no `--host`), reads `--port`, prints only the URL, and runs only when the file is the entry script. Uses only `node:http`, `node:fs`, `node:path`, `node:url`. Done when T-25 and T-26 pass. | NFR-9, NFR-8 | dev-server.js | T-01 | Todo | No |
| T-25 | P2 | Test resolveRequestPath and parsePort | Create `tests/dev-server.test.js` part 1: accepted `/`, `/index.html`, `/src/app.js`, `/src/styles.css`, `/index.html?x=1`, `/src/app.js#top`; rejected with the fixed 404 `/../x`, `/%2e%2e/x`, `/src\app.js` (backslash), a path with `%00`, `/etc/passwd`, `/src/` , `/src/Main.js`, `/src/a/b.js`, `/src/app.js::$DATA`, `C:/x`, `/C:/x`; `/%E0%A4%A` gives status 400 and does not throw. `parsePort`: `'8080'` gives `8080`; `'0'`, `'65536'`, `'70000'`, `'-1'`, `'abc'`, `'1.5'`, `''` each throw `Error` and the message contains no input echo beyond a fixed text. Importing the module in the test starts no listener. | NFR-9, NFR-8 | dev-server.js | T-24 | Todo | No |
| T-26 | P2 | Test dev-server handler and URL | Add to `tests/dev-server.test.js` part 2, using a fake `res` object that records `statusCode`, headers and body, and an injected fake file reader (no real disk read, no real socket): `GET /` gives 200 with `Content-Type` HTML, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`; `POST /` gives 405; `GET /nope` gives 404 with fixed text that contains no request path; `GET /%E0%A4%A` gives 400; `formatListenUrl({ address: '127.0.0.1', port: 8080 })` equals `http://127.0.0.1:8080`. | NFR-9, NFR-8 | dev-server.js | T-25 | Todo | No |
| T-27 | P2 | Static guard: scan engine and banned patterns | Create `tests/static-guards.test.js` part 1: one `BANNED_IN_SRC` array and one `BANNED_IN_TESTS` array (architecture 9.1 patterns, syntax-aware, for example `\beval\s*\(`, `\.innerHTML\b`, `\bfetch\s*\(`, `\bimport\s*\(`, `\b(setTimeout\|setInterval)\s*\(` with a single alternation bar in code, `\bprocess\.env\b`); a `stripComments` function for `//` and `/* */`; scope `src/*.js`, `scripts/*.js`, `index.html` (as text for the secret and path scan only) and other `tests/*.js`, with the guard file excluding itself by file name. Includes four self-checks: a snippet with `fetch(` in code is flagged, a comment mentioning `fetch` is not, `evaluate`, `retrieval` and `prefetch` are not flagged, and the scan list is non-empty (so an empty glob cannot pass). Real files must pass. Lint-level wording in test names. | NFR-7, NFR-8, NFR-10 | tests/static-guards.test.js | T-20, T-24, T-23, T-22, T-26 | Todo | No |
| T-28 | P2 | Static guard: messages and leakage | Add to `tests/static-guards.test.js` part 2: every `*_MESSAGE` export of `billing-constants.js` is at most 80 characters and ends with exactly one period; the numbers in MSG-4 and MSG-6 equal the limits formatted with commas (`999,999.99` from `MAX_PRICE_CENTS`, `99,999` from `MAX_QUANTITY`); no token-like pattern (`ghp_`, `AKIA`, `-----BEGIN`, `Bearer `) and no absolute local path (drive-letter and `/Users/`, `/home/` forms) in `src/`, `scripts/` or `index.html`. This is the secret-leak substitute named in architecture section 8. | NFR-3, NFR-7, NFR-8 | tests/static-guards.test.js | T-27 | Todo | No |
| T-29 | P2 | Static guard: HTML tag extractor and assertions | Add to `tests/static-guards.test.js` part 3 one helper `extractTags(html)` returning, per start tag, `{ name, attrs, text }` where `text` is the content up to the next `<` (DR-15), order-independent for attributes, tolerant of whitespace and `\r\n`. Self-test it on a CRLF snippet with reordered attributes. Then assertions 1 to 11 of architecture 9.1: exactly 2 `<input type="text">`; exactly 1 `<button type="button">` with text `Calculate Total`; labels `Item price` and `Item quantity` each with `for` equal to an input id; each input has `aria-describedby` naming an existing id; message and result elements have `aria-live`; a `Total` label; viewport content equals `width=device-width, initial-scale=1`; CSP meta present before the first `<link>` and first `<script>` and head order is charset, CSP, viewport, title, stylesheet link, module script; no `style` attribute on any tag; no `on*` attribute; no `<script>` with a body and no `http:`, `https:` or `//` URL in any `src` or `href`. No regex over raw HTML text for any assertion. | FR-1, FR-2, FR-3, NFR-1, NFR-3, NFR-4, NFR-5, NFR-7, NFR-8 | tests/static-guards.test.js | T-14, T-27 | Todo | No |
| T-30 | P2 | Static guard: CSS button size | Add to `tests/static-guards.test.js` part 4: parse the declarations of the rule whose selector targets the button in `src/styles.css`; assert `min-height` and `min-width` are each at least 44 px, accepting `px` or `rem` at a 16 px base (`2.75rem` passes) and tolerating `!important`; self-check on three inline CSS snippets (`44px`, `2.75rem !important`, `40px` fails). The dropped "no width above 320 px" rule is not added. | NFR-4 | tests/static-guards.test.js | T-15, T-27 | Todo | No |
| T-31 | P3 | README.md | Create `README.md` accurate to the code that exists: purpose, requirements (Node >= 20, no dependencies), `npm test`, `npm start` (prints `http://127.0.0.1:<port>`, optional `--port`, localhost only, no `--host`), the `file://` caveat (opening `index.html` from disk is not supported; use `npm start` or any static host), project structure from architecture section 10, the browser matrix and the pointer to `docs/manual-verification.md`, the statement that no environment variables are read (`.env.example` unchanged), and the limit and message summary. No absolute local paths, no tokens. Done when every command and file named in it exists or runs, except `docs/manual-verification.md`, which T-33 creates later in the table; T-34 re-checks that link. | NFR-9, NFR-10 | README.md | T-20, T-24 | Todo | No |
| T-32 | P3 | CHANGELOG.md | Create `CHANGELOG.md` in Keep a Changelog form with an `[Unreleased]` heading and `Added` entries (page, validator, BigInt cents arithmetic, formatter, controller, dev server, tests, manual record template) and a `Security` entry (CSP meta, `textContent` only, allow-listed dev server, no network or storage). Done when the headings are `Added` and `Security` only and each entry names a feature that exists. | NFR-7, NFR-8 | CHANGELOG.md | T-20, T-24 | Todo | No |
| T-33 | P3 | Manual verification template | Create `docs/manual-verification.md` starting with `# Manual Verification — Calculate Total Bill` and the metadata line (`Based on: architecture.md v2   Version: 1   Status: Draft`), then the minimum matrix (one Chromium browser, Firefox, Safari if available, DevTools emulation at 320, 768 and 1280 CSS px), the accepted risks (other browsers, real devices, repeat screen-reader announcements, R-8), the procedures from architecture 9.2 for NFR-1, NFR-2, NFR-3, NFR-4, NFR-8 and NFR-9 (DR-17: NFR-1 is included), and a blank results table with columns `NFR`, `Procedure`, `Browser and version`, `Viewport`, `Result`, `Date`, `Tester` holding one empty-marker row per NFR (`Not Found`, no invented results). States that the human reviewer completes it, not an agent. Done when it has six NFR rows and no value in `Result`, `Date` or `Tester` other than `Not Found`. | NFR-1, NFR-2, NFR-3, NFR-4, NFR-8, NFR-9 | docs/manual-verification.md | T-14 | Todo | No |
| T-34 | P3 | Full test run | Run `npm test` from a clean checkout state and record the real output: command, pass, fail and skipped counts, duration. Done when 0 tests fail, 0 are skipped, the counts are reported verbatim, and the suites listed in architecture 9.1 (validator, formatter, calculator, controller, app, fake-elements, static-guards, dev-server) all appear. No test is edited to get green; a failure is reported as a defect. | FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-11, FR-12, FR-13, FR-14, FR-15, FR-16, FR-17, NFR-10 | tests | T-02, T-07, T-09, T-11, T-13, T-18, T-22, T-23, T-26, T-28, T-29, T-30, T-31, T-32, T-33 | Todo | Yes |
| T-35 | P3 | Dependency audit | Run `npm audit` against `package-lock.json`. Done when it exits 0 with 0 vulnerabilities, and `package.json` still has no dependency keys. Output is recorded without absolute paths. | NFR-8, NFR-10 | package-lock.json | T-02, T-34 | Todo | Yes |
| T-36 | P3 | Human fills the manual record | The human reviewer (not an agent) runs the procedures in `docs/manual-verification.md` over `npm start` and DevTools emulation, and fills one row per NFR, browser and viewport. Done when each of NFR-1, NFR-2, NFR-3, NFR-4, NFR-8 and NFR-9 has a result, a date and a tester name, or an explicit accepted-risk note. Until then these NFRs are reported as "Not verified in Node (manual)" and the PR states the record is pending. | NFR-1, NFR-2, NFR-3, NFR-4, NFR-8, NFR-9 | docs/manual-verification.md | T-15, T-20, T-24, T-33, T-34 | Todo | Yes |
| T-37 | P3 | Optional: spec nits (DR-18) | Owned by the architect, not the implementer, and optional. In `docs/architecture.md`, state that the backslash before `\|` in tables is Markdown escaping only, add the `TESTS -.->\|import\| SRV` edge to the section 3 diagram, and reword the dependency sentence to "`input-validator.js` -> `billing-constants.js`; `money-formatter.js` has no project imports". Skipping this task blocks nothing. | NFR-10 | architecture.md | T-34 | Todo | Yes |

## 2. Dependency Graph

```mermaid
flowchart TD
  T-01 --> T-02
  T-01 --> T-03
  T-01 --> T-05
  T-01 --> T-06
  T-01 --> T-08
  T-01 --> T-14
  T-01 --> T-24
  T-03 --> T-04
  T-03 --> T-10
  T-06 --> T-07
  T-08 --> T-09
  T-08 --> T-12
  T-10 --> T-11
  T-04 --> T-11
  T-10 --> T-12
  T-12 --> T-13
  T-14 --> T-15
  T-12 --> T-16
  T-06 --> T-17
  T-16 --> T-17
  T-05 --> T-18
  T-17 --> T-18
  T-14 --> T-19
  T-16 --> T-19
  T-19 --> T-20
  T-06 --> T-21
  T-14 --> T-21
  T-19 --> T-21
  T-21 --> T-22
  T-11 --> T-23
  T-24 --> T-25
  T-25 --> T-26
  T-20 --> T-27
  T-22 --> T-27
  T-23 --> T-27
  T-24 --> T-27
  T-26 --> T-27
  T-27 --> T-28
  T-14 --> T-29
  T-27 --> T-29
  T-15 --> T-30
  T-27 --> T-30
  T-14 --> T-33
  T-20 --> T-31
  T-24 --> T-31
  T-20 --> T-32
  T-24 --> T-32
  T-02 --> T-34
  T-07 --> T-34
  T-09 --> T-34
  T-11 --> T-34
  T-13 --> T-34
  T-18 --> T-34
  T-22 --> T-34
  T-23 --> T-34
  T-26 --> T-34
  T-28 --> T-34
  T-29 --> T-34
  T-30 --> T-34
  T-31 --> T-34
  T-32 --> T-34
  T-33 --> T-34
  T-02 --> T-35
  T-34 --> T-35
  T-15 --> T-36
  T-20 --> T-36
  T-24 --> T-36
  T-33 --> T-36
  T-34 --> T-36
  T-34 --> T-37
```

No cycles: every edge points from a lower ID to a higher ID, and the table order is a valid topological order. Group rule check: P0 tasks (T-01 to T-07) depend only on P0; P1 tasks (T-08 to T-22) depend on P0 or P1; P2 tasks (T-23 to T-30) depend on P0, P1 or P2; P3 tasks (T-31 to T-37) depend on any group. T-02 (P0) is not a prerequisite of any P0 to P2 task, so its human approval does not stop coding.

## 3. Blocked Tasks

| Task | Blocked until | Reason |
|------|---------------|--------|
| T-02 | The human approves the command `npm install --package-lock-only`. | This repository's settings require human approval for `npm install*`. The command adds no packages and only writes `package-lock.json`. Nothing in P1 or P2 depends on it. |
| T-34 | T-02 is done. | The full run depends on every test task and on the lockfile being present. It is blocked only by T-02 and by earlier tasks being finished. |
| T-35 | T-02 and T-34 are done. | `npm audit` needs `package-lock.json`. |
| T-36 | The human runs the browsers and fills the record. | An agent cannot run real browsers, DevTools emulation or a screen reader. The record is completed by the human reviewer (AD-6). The plan does not claim NFR-1, NFR-2, NFR-3, NFR-4, NFR-8 or NFR-9 are satisfied by automated tests. |
| T-37 | The architect agrees to a small revision (optional). | `docs/architecture.md` is owned by the architect. The task is a low-priority documentation fix (DR-18) and can be dropped. |

## 4. Critical Path

Longest dependency chain (by number of tasks, which are each under about 2 hours):

T-01 -> T-03 -> T-10 -> T-12 -> T-16 -> T-19 -> T-21 -> T-22 -> T-27 -> T-29 -> T-34 -> T-35 / T-36

Reasoning: validation feeds the calculator, the calculator feeds the controller, the controller feeds the composition root, whose end-to-end tests (T-22) must pass before the guard suite (T-27) is complete, since the guard reads the final `src/` and `scripts/` files. T-34 then gates the audit and the human manual run. The side chain T-01 -> T-24 -> T-25 -> T-26 -> T-27 joins at T-27 and has the same length risk. T-36 is on the end of the path and depends on a human, so it sets the elapsed time of the delivery, not the coding time.

## 5. Test Strategy per Task Group

| Group | Tasks | Approach |
|-------|-------|----------|
| P0 foundation | T-01 to T-07 | Scaffolding is checked by parsing `package.json` and by `npm audit` later (T-35). Constants are tested through T-11 and T-28. Fixtures are plain JSON read with `node:fs`. The fake-element helper has its own self-test (T-07, DR-12, DR-16) before any other test uses it. |
| P1 core | T-08 to T-22 | Each module has a paired test task: formatter (T-09), validator (T-11), calculator (T-13), controller (T-17, T-18), app (T-21, T-22). Table-driven tests use the fixtures. Names carry the requirement id. Exact message identity is asserted, not only "has a message". S-1 to S-6 (with S-4a and S-4b) are named tests in `tests/app.test.js`. |
| P2 hardening | T-23 to T-30 | Edge cases (zero padding, 100,000-character input, NBSP, non-ASCII digits, wrong argument types) in T-23. Dev-server path allow-list, port validation, status codes and headers by pure functions and a fake `res` (T-25, T-26), with no real socket. `static-guards.test.js` is a lint-level check, not proof of NFR-7 or NFR-8 (the CSP is the browser-side enforcement); it has self-checks so it cannot pass by scanning nothing. |
| P3 docs and polish | T-31 to T-37 | `npm test` and `npm audit` are run for real and reported verbatim (T-34, T-35). README and CHANGELOG are checked against existing commands and files. NFR-1, NFR-2, NFR-3, NFR-4, NFR-8 and NFR-9 are checked by the human with the manual record (T-33, T-36); the automated proxies (element counts, `aria-*` wiring, synchronous handler, source scan, CSP and viewport checks, button size) are not proof. |

All tests run offline with `node --test`, use no clock, random value or timer, and the plan adds no dependency (NFR-10).

## 6. Risks to Delivery

| ID | Risk | Effect | Mitigation |
|----|------|--------|------------|
| PR-1 | The human has not approved `npm install --package-lock-only`. | T-02, T-34 and T-35 stay blocked. | All P1 and P2 coding runs without it. Ask for approval early. |
| PR-2 | The human manual record (T-36) is not finished. | NFR-1, NFR-2, NFR-3, NFR-4, NFR-8 and NFR-9 stay "Not verified in Node (manual)"; the PR states the record is pending (DR-1). | Template ready early (T-33). Not an agent task. |
| PR-3 | The Proxy-based fake (T-06) throws inside `assert` output or inspection. | Confusing failures. | Symbol keys and `then` return `undefined`; the unproxied `probe` is used for assertions (DR-16). |
| PR-4 | The guard test (T-27 to T-30) flags false positives or reads nothing. | Weakened test, or a false pass. | Comment stripping, syntax-aware patterns, self-exclusion, self-checks, non-empty scan list (DR-2). |
| PR-5 | Table escaping in the architecture copies `\|` into code. | The dev-server regex or the timer pattern never matches. | T-24 and T-27 state the plain alternation `(js\|css)` and `(setTimeout\|setInterval)` with no backslash in code; T-25 tests that `/src/app.js` and `/src/styles.css` are served (DR-18). |
| PR-6 | Windows line endings in `index.html`. | HTML assertions fail on CRLF. | One tag extractor, self-tested on a CRLF snippet (T-29). |
| PR-7 | A 100,000-character test case slows the suite. | Slow or flaky run. | Pre-check keeps cost linear; cases are generated, not pasted (T-23). |
| PR-8 | Tests in `tests/` match the banned list (for example `setTimeout`). | Guard fails. | Tests use no timers; the guard excludes only its own file. |
| PR-9 | `npm start` is presented as the only way to run the page. | NFR-9 depends on a developer tool. | Only T-24, T-31 and T-36 mention `npm start`; any static host serves the page (AD-5, AD-8). |

## 7. Requirement → Task Coverage

| Requirement | Tasks |
|-------------|-------|
| FR-1 | T-14, T-19, T-21, T-22, T-29, T-34 |
| FR-2 | T-14, T-19, T-21, T-22, T-29, T-34 |
| FR-3 | T-14, T-16, T-17, T-19, T-21, T-22, T-29, T-34 |
| FR-4 | T-12, T-13, T-16, T-17, T-19, T-20, T-21, T-22, T-34 |
| FR-5 | T-03, T-04, T-10, T-11, T-22, T-23, T-34 |
| FR-6 | T-03, T-04, T-10, T-11, T-22, T-23, T-34 |
| FR-7 | T-03, T-04, T-10, T-11, T-22, T-23, T-34 |
| FR-8 | T-03, T-04, T-10, T-11, T-23, T-34 |
| FR-9 | T-03, T-04, T-10, T-11, T-22, T-23, T-34 |
| FR-10 | T-03, T-04, T-10, T-11, T-23, T-34 |
| FR-11 | T-03, T-08, T-09, T-10, T-12, T-13, T-34 |
| FR-12 | T-16, T-18, T-22, T-34 |
| FR-13 | T-03, T-12, T-13, T-14, T-16, T-17, T-22, T-34 |
| FR-14 | T-12, T-13, T-16, T-17, T-22, T-34 |
| FR-15 | T-16, T-17, T-34 |
| FR-16 | T-16, T-17, T-22, T-34 |
| FR-17 | T-04, T-10, T-11, T-13, T-23, T-34 |
| NFR-1 | T-14, T-15, T-29, T-33, T-36 (manual part done by the human) |
| NFR-2 | T-16, T-18 (automated proxy only), T-33, T-36 (manual) |
| NFR-3 | T-03, T-07, T-14, T-16, T-17, T-28, T-29, T-33, T-36 (manual) |
| NFR-4 | T-14, T-15, T-29, T-30, T-33, T-36 (manual) |
| NFR-5 | T-08, T-09, T-12, T-13, T-14, T-29 |
| NFR-6 | T-05, T-10, T-11, T-12, T-16, T-18, T-19, T-20, T-21, T-22, T-23 |
| NFR-7 | T-05, T-06, T-07, T-10, T-14, T-16, T-18, T-27, T-28, T-29, T-32 |
| NFR-8 | T-01, T-02, T-14, T-24, T-25, T-26, T-27, T-28, T-29, T-32, T-33, T-35, T-36 (manual) |
| NFR-9 | T-20, T-24, T-25, T-26, T-31, T-33, T-36 (manual) |
| NFR-10 | T-01, T-02, T-06, T-07, T-27, T-31, T-34, T-35, T-37 |

NFR-1, NFR-2, NFR-3, NFR-4, NFR-8 and NFR-9 are not closed by automated tests. Their automated tasks are proxies, and the requirement is met only when the human completes T-36. Uncovered requirements: none.
