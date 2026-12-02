# Architecture — Calculate Total Bill

Based on: docs/requirements.md v2   Version: 2   Status: Approved

## 1. Context & Goals

A single static web page where one user types an item price and an item quantity, clicks **Calculate Total**, and sees either the exact total (price x quantity, 2 decimals, thousands separators) or one fixed validation message per invalid field. There is no backend, no network call and nothing is stored. All rules run in the browser; the same rule modules run unchanged in Node for tests.

Top drivers:

| Driver | Why it shapes the design |
|--------|--------------------------|
| FR-11 (exact 2-decimal money, largest total `99,998,999,000.01`) | Chooses the arithmetic approach (section 2, row 2). |
| FR-5 to FR-10, FR-13, FR-17 (strict text rules, six exact messages, one message per invalid field) | Validation is a pure, table-testable module with one owner for texts and limits. |
| FR-12, FR-14, FR-15, FR-16 (click-only, replace total, clear stale messages) | A thin controller that clears, evaluates, then renders in one synchronous handler. |
| NFR-7, NFR-8 (no markup from input, no network, no storage) | `textContent` only, no forbidden APIs, restrictive CSP, enforced by a source-guard test. |
| NFR-2, NFR-4, NFR-9 (speed, layouts, browsers) | Cannot be proven in Node. Split into automated proxies and a manual matrix (section 9). |
| NFR-10 (offline, deterministic tests) | Zero dependencies, no timers or randomness in tests. |

## 2. Technology Choices

| # | Concern | Options considered | Decision | Rationale (FR/NFR ids) |
|---|---------|--------------------|----------|------------------------|
| 1 | Language / runtime | (a) Plain ES-module JavaScript, one-line JSDoc, no build. (b) TypeScript (compile step, `tsc` dev dependency). (c) Classic scripts / single IIFE bundle. | **(a)** ES-module JavaScript, Node >= 20 for tests only. | Repo convention (`js-implementation`). (b) adds a build and a dependency for a ~150-line app (NFR-10 favours fewer moving parts). (c) cannot be imported by `node:test` without a build, which breaks DOM-free testing of FR-5 to FR-11. |
| 2 | Money arithmetic (key decision) | (A) `Number` floats: `parseFloat` x `Number`, then `toFixed(2)`. (B) Integer cents held in `Number`. (C) Integer cents held in `BigInt`. (D) Hand-written decimal-string long multiplication. | **(C)** Parse the validated text into integer cents as `BigInt`, multiply by a `BigInt` quantity, format from the integer. | See analysis below. FR-11, FR-8, FR-10, NFR-5. |
| 3 | UI approach | (a) Vanilla DOM, one controller class. (b) Preact/React (build step or CDN script). (c) Web component (lit or hand-rolled). | **(a)** Vanilla. | One form, six elements, no list rendering, no shared state (NFR-1). A framework adds a dependency or CDN request (NFR-8) and a build for no gain. |
| 4 | Input element type | (a) `<input type="text" inputmode="decimal">` and `inputmode="numeric"`. (b) `<input type="number">`. | **(a)** Text inputs. | `type=number` makes `input.value` an empty string for non-numeric text such as `abc`, so the user would see MSG-1 instead of MSG-3 (FR-5, FR-7). It also accepts `1e3` and `+5`, which A-4 rejects, and uses locale-dependent decimals. Text gives the validator the raw string (FR-7, FR-9, FR-17). `inputmode` still gives mobile users a numeric keypad (NFR-4). |
| 5 | Result formatting | (a) Manual grouping of the integer digit string (regex on `BigInt.toString()`). (b) `Intl.NumberFormat('en-US')`. | **(a)** Manual. | NFR-5 fixes comma and period regardless of the user's locale. (a) is 3 lines, locale-independent and identical in Node and browsers. (b) is correct too but depends on ICU data in the runtime. |
| 6 | How the page is served / opened | (a) Static files opened directly from disk (`file://`). (b) Zero-dependency Node static server `scripts/dev-server.js` (`npm start`), bound to localhost. (c) Build step that bundles modules into one classic script so `file://` works. (d) Document a third-party server (for example `python -m http.server`) and write no code. | **(b)** as developer convenience for manual runs. No requirement depends on it beyond making manual NFR-9 runs possible. Production is any static host (hosting is out of scope). (d) stays documented as an equal fallback. | Browsers treat `file://` pages as an opaque origin. Chrome and Edge block `<script type="module">` and ES-module imports from `file://`; Firefox and Safari behaviour differs by version and settings. Option (a) therefore cannot be promised for NFR-9. (c) adds a build tool; rejected because the human confirmed at G3 that `file://` is unsupported (section 11, Q-1). (b) costs about 40 lines, uses only `node:http` and `node:fs`, and gives repeatable manual runs; Node is already a project requirement while Python is not (DR-6). It is a developer tool, not an app backend, and the page never calls it after load. |
| 7 | Test approach | (a) `node:test` + `node:assert/strict` with small hand-written fake elements. (b) jsdom or happy-dom. (c) Playwright/Selenium real-browser tests. | **(a)**, plus a manual browser matrix. | NFR-10 and the repo testing rule forbid new heavy dependencies; (b) and (c) add large dependency trees and (c) needs browser binaries. The controller only uses 5 element members, so a fake is cheap. The cost is that real layout, performance and browser differences are not automated (section 9, section 11 R-1). |
| 8 | Message-to-field association | (a) `aria-describedby` on each input pointing to its message element, `aria-invalid`, and `aria-live="polite"` on message and result elements. (b) `title`/tooltips. (c) `role="alert"` on messages. | **(a)** | NFR-3 requires a programmatic link. The user's focus stays on the button after a click, so a live region is needed for the message to be announced. `role="alert"` (assertive) would interrupt twice when both fields fail. |
| 9 | Page-level hardening | (a) `<meta http-equiv="Content-Security-Policy">` with `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'`. (b) No CSP. | **(a)** | Cheap defence in depth for NFR-7 and NFR-8: the browser itself blocks inline script and any network call. Requires the entry script to be an external file (`src/main.js`), not inline. A meta CSP applies only to elements after it, so the `<head>` order is fixed: `<meta charset>`, CSP meta, viewport meta, `<title>`, stylesheet `<link>`, module `<script>`. `style-src 'self'` also bans inline `style=` attributes, so `index.html` and the controller use none (DR-11). `form-action 'none'` is harmless without a form. |

### 2.1 Arithmetic analysis (row 2)

Largest valid operands: price `999999.99` (99,999,999 cents), quantity `99999`. Largest total: 99,999,999 x 99,999 = 9,999,899,900,001 cents = `99,998,999,000.01`.

| Option | Exact at the maximum? | Cost / risk |
|--------|----------------------|-------------|
| (A) `Number` floats + `toFixed(2)` | The raw product is not exact: `0.1 * 3` is `0.30000000000000004`. After `toFixed(2)` the result is correct at the maximum, but only by an error-bound argument: the spacing of doubles near 9.9e10 is 2^-16 (about 1.5e-5), the operand rounding adds a similar amount, and the true value is a multiple of 0.01, so the error (under 3e-5) is far below the 0.005 needed to flip a rounding. That is a proof about today's limits, not exactness by construction, and FR-11 says "no floating-point rounding artefacts". Parsing `99999999999999999999` also loses precision (it only works because the result is still above the limit). | Smallest code, but correctness depends on a rounding step and on the limits staying small. Rejected. |
| (B) Integer cents in `Number` | Exact. 9,999,899,900,001 is below 2^53 - 1 (9,007,199,254,740,991) by a factor of about 900. | Exactness depends on the validators always running first and on the limits never growing past about 9e15 cents. Over-limit inputs such as a 20-digit price must be detected from the digit string before conversion. Acceptable, but the safety margin is an unwritten invariant. |
| (C) Integer cents in `BigInt` | Exact by construction for any operand size. Digit strings of any length convert without loss, so FR-8 and FR-10 comparisons are exact. | `BigInt` needs Chrome 67, Firefox 68, Safari 14, Chrome Android 67, all older than any browser in the NFR-9 minimum matrix (one Chromium browser, Firefox, Safari if available). `BigInt` values are not JSON-serialisable (nothing is serialised). A guard is still needed for absurdly long pasted text (section 7). **Chosen.** |
| (D) Decimal-string long multiplication | Exact. | About 40 lines of hand-written digit arithmetic that must itself be tested for carries. More code than (C) for the same result. Rejected (KISS). |

Decision: (C). The money type is "integer count of cents as `BigInt`". Strings are converted to cents once (in `input-validator.js`) and back to text once (in `money-formatter.js`). No floating-point value exists anywhere in the pipeline. Tests assert the maximum (`99,998,999,000.01`), `0.10 x 3`, `19.99 x 3` and `0.01 x 1`, which a float implementation without rounding would fail.

## 3. Component Diagram

```mermaid
flowchart LR
  subgraph Browser["Browser page (no network, no storage)"]
    HTML["index.html + src/styles.css"]
    MAIN["main.js (entry)"]
    APP["app.js (composition root)"]
    CTRL["bill-form-controller.js (BillFormController)"]
    CALC["bill-calculator.js (calculateBill)"]
    VAL["input-validator.js (validatePrice, validateQuantity)"]
    FMT["money-formatter.js (formatCents)"]
    CONST["billing-constants.js (limits, MSG-1..MSG-6)"]
  end
  subgraph Dev["Development only"]
    SRV["scripts/dev-server.js (static, localhost)"]
    TESTS["tests/*.test.js (node:test)"]
  end

  HTML -->|loads module script| MAIN
  MAIN --> APP
  APP -->|getElementById, injects elements| CTRL
  CTRL --> CALC
  CALC --> VAL
  CALC --> FMT
  VAL --> CONST
  SRV -.->|serves files| HTML
  TESTS -.->|import, with fake elements| APP
  TESTS -.->|import| CTRL
  TESTS -.->|import| CALC
  TESTS -.->|import| VAL
  TESTS -.->|import| FMT
  TESTS -.->|import| CONST
  TESTS -.->|read as text| HTML
```

Dependency direction is inward: `main.js` -> `app.js` -> `bill-form-controller.js` -> `bill-calculator.js` -> (`input-validator.js`, `money-formatter.js`) -> `billing-constants.js`. Only `main.js` and `app.js` touch `document`. No cycles. `bill-calculator.js`, `input-validator.js`, `money-formatter.js` and `billing-constants.js` import no browser or Node globals.

## 4. Components & Responsibilities

Component names are the module names (kebab-case file) and exported names the code will use. Section 12 is the single source for which requirement each component covers (DR-7); this table has no coverage column.

| Component | Responsibility (one sentence) | Inputs | Outputs |
|-----------|-------------------------------|--------|---------|
| `index.html` | Static markup: two labelled text inputs, one `type="button"` button, two message elements, one result element, viewport meta, CSP meta, ARIA links. Owns the visible texts "Item price", "Item quantity", "Calculate Total", "Total" and the element ids. No `style=` attributes, no inline script, no `on*=` attributes. | none | DOM served to the browser |
| `src/styles.css` | Mobile-first layout: single column, `box-sizing: border-box`, inputs `width: 100%`, button `min-height` and `min-width` of at least 44 px, wrapping of long text. | none | Presentation |
| `main.js` | Entry script loaded by `index.html`; calls `startApp(document)`. The only module with an import-time side effect. | `document` (browser global) | none |
| `app.js` (`startApp`) | Composition root: looks up the six elements by id (single `ELEMENT_IDS` constant), fails fast with a clear `Error` if one is missing, builds and initialises the controller. | a `document`-like object with `getElementById` | initialised `BillFormController` |
| `bill-form-controller.js` (`BillFormController`) | On each click: clear previous messages, `aria-invalid` flags and total (FR-15, FR-14), read both field values, call `calculateBill`, then render either the total or the per-field messages with `textContent`. Never clears field values. | six injected elements (`priceInput`, `quantityInput`, `calculateButton`, `priceError`, `quantityError`, `totalValue`) | DOM updates |
| `bill-calculator.js` (`calculateBill`) | Validate both texts (always both, A-12), and only if both are valid multiply the cents and format the total. Returns `{ ok: true, totalText }` or `{ ok: false, errors: { price, quantity } }`. | `priceText`, `quantityText` (strings) | result object (never throws for any string) |
| `input-validator.js` (`validatePrice`, `validateQuantity`) | Trim, apply the text grammar, parse to a `BigInt` (price in cents, quantity as a whole number), apply minimum and maximum, choose the message. Returns `{ ok: true, value }` or `{ ok: false, message }`. | one string | validation result |
| `money-formatter.js` (`formatCents`) | Turn non-negative integer cents (`BigInt`) into `1,234,567.89` text: always 2 decimals, period, comma groups, no symbol. | `BigInt` cents | string |
| `billing-constants.js` | Single owner of limits and message texts: `MAX_PRICE_CENTS` (`99999999n`), `MAX_QUANTITY` (`99999n`), `CENTS_PER_UNIT` (`100n`), `REQUIRED_PRICE_MESSAGE` (MSG-1), `REQUIRED_QUANTITY_MESSAGE` (MSG-2), `INVALID_PRICE_MESSAGE` (MSG-3), `PRICE_TOO_LARGE_MESSAGE` (MSG-4), `INVALID_QUANTITY_MESSAGE` (MSG-5), `QUANTITY_TOO_LARGE_MESSAGE` (MSG-6). It also exports two derived pre-check lengths, `MAX_PRICE_INTEGER_DIGITS = String(MAX_PRICE_CENTS / CENTS_PER_UNIT).length` (6) and `MAX_QUANTITY_DIGITS = String(MAX_QUANTITY).length` (5), so the digit counts are never typed again (DR-10). The `999,999.99` and `99,999` in MSG-4 and MSG-6 are literal text inside those messages and are verified against the limits by a test. | none | named exports |
| `scripts/dev-server.js` | Developer convenience: a static server (`npm start`) that makes manual NFR-9 runs possible; no requirement depends on it beyond that. `GET` only, `127.0.0.1` only, allow-list of served paths (section 8), optional `--port` validated as an integer 1..65535. Exports `resolveRequestPath` for tests. | URL path, `--port` | HTTP responses |
| `tests/` (suite) | `node:test` tests, a fake-element helper, JSON fixtures, a static source-guard test. | source modules, `index.html`, `src/styles.css` | pass/fail |

Why `bill-calculator.js` is not a forwarding layer: it owns the rule "evaluate both fields, calculate only if both pass" (FR-13, FR-14, A-12), so that rule is testable in Node without any element. Why `main.js` exists: it keeps `app.js` free of import-time effects so Node can import it with a fake `document`, and it allows a CSP that bans inline script.

No state module exists. The only state is what is on the page (field text, message text, total text), and every click recomputes the whole view from the current field values.

## 5. Data Flow

```mermaid
sequenceDiagram
  actor User
  participant Page as index.html (DOM)
  participant Ctrl as BillFormController
  participant Calc as calculateBill
  participant Val as input-validator
  participant Fmt as formatCents

  User->>Page: type price and quantity
  Note over Page: No calculation. The displayed total does not change (FR-4, FR-16)
  User->>Ctrl: click Calculate Total
  Ctrl->>Page: clear both messages, aria-invalid, total text (FR-14, FR-15)
  Ctrl->>Page: read priceInput.value, quantityInput.value
  Ctrl->>Calc: calculateBill(priceText, quantityText)
  Calc->>Val: validatePrice(priceText)
  Val-->>Calc: ok with cents, or message
  Calc->>Val: validateQuantity(quantityText)
  Val-->>Calc: ok with quantity, or message
  alt both valid (success flow)
    Calc->>Calc: totalCents = cents * quantity (BigInt)
    Calc->>Fmt: formatCents(totalCents)
    Fmt-->>Calc: "1,234,567.89"
    Calc-->>Ctrl: ok true, totalText
    Ctrl->>Page: totalValue.textContent = totalText (FR-12)
  else at least one invalid (validation-failure flow)
    Calc-->>Ctrl: ok false, errors price and quantity (null when that field is valid)
    Ctrl->>Page: priceError.textContent = MSG for price (if any), aria-invalid true
    Ctrl->>Page: quantityError.textContent = MSG for quantity (if any), aria-invalid true
    Note over Page: Total stays empty (FR-14). Field text is kept (A-6)
  end
  Page-->>User: result or messages, same user action (FR-12, NFR-2)
```

Main flow (FR-4, FR-11, FR-12, FR-16): the click handler runs synchronously from click to final DOM write. There is no timer, no promise and no event other than the click.

Failure and edge flows:

| Flow | Behaviour |
|------|-----------|
| Empty or whitespace-only price or quantity (FR-5, FR-6, FR-17) | Text is trimmed first. Empty after trimming gives MSG-1 or MSG-2. The other field is still evaluated (A-12). |
| Malformed text, zero, negative, decimal quantity, `1e3`, `1,5`, `.5`, `5.`, `5.123`, `+5`, internal spaces (FR-7, FR-9) | Fails the grammar or the minimum: MSG-3 (price) or MSG-5 (quantity). |
| Above the limit (FR-8, FR-10) | Valid grammar but too large: MSG-4 or MSG-6. A 20-digit value is compared exactly. |
| Both fields invalid (FR-13) | Two messages, each next to its own field. |
| Partial data (one field invalid, the other valid) | One message only, no total. The valid field shows no message. The literal `Not Found` is not used, as `docs/requirements.md` section 5 says; validation messages replace it. |
| Previous total on screen, new input invalid (FR-14, A-6) | The total is cleared at the start of the click, so it cannot survive a failed validation. Field text stays. |
| Repeat click, same invalid input (FR-15) | Messages are cleared and written again, so each appears exactly once. |
| API failure, timeout, missing file, storage failure | Not applicable: the page makes no API call, reads no file and uses no storage (NFR-8). The only network activity is loading the page and its static files (`index.html`, `src/styles.css`, and the ES modules under `src/`) before any click. |
| A required element id is missing from the HTML | `startApp` throws an `Error` naming the missing id (a deploy or programming error caught by a Node test, section 9). The page stays inert; nothing user-entered is in the message. |

## 6. Data Model / File Formats

No persisted data and no file formats. In-memory shapes only.

| Shape | Definition | Notes |
|-------|------------|-------|
| Price text, quantity text | `string` from `input.value`, trimmed with `String.prototype.trim()`. | Raw input is never rendered. `trim()` is the definition of "whitespace" for FR-17. It also removes NBSP, U+FEFF and the ideographic space, which is accepted (DR-10). |
| Price grammar | `^[0-9]+(\.[0-9]{1,2})?$` after trimming. Digits are written `[0-9]` (not `\d`) so only ASCII digits match. | FR-7, A-4. Leading zeros accepted (A-5). `.5`, `5.`, `+5`, `-0`, `1e3`, `1,5`, `5.123` do not match, so they yield MSG-3. |
| Quantity grammar | `^[0-9]+$` after trimming. | FR-9. `2.0`, `+3`, `-3`, `1,000` do not match, so they yield MSG-5. |
| `PriceCents` | `bigint`, `integerPart * 100n + fractionPartPaddedToTwoDigits`. `5.1` is `510n`. | Valid range `1n` to `MAX_PRICE_CENTS` (`99999999n`). `0`, `0.0`, `0.00` give `0n`, which is below the minimum, so MSG-3. |
| `Quantity` | `bigint` from the digit string. | Valid range `1n` to `MAX_QUANTITY` (`99999n`). `0` and `00` give MSG-5. |
| `ValidationResult` | `{ ok: true, value: bigint }` or `{ ok: false, message: string }` | `message` is always one of the six constants. |
| `BillResult` | `{ ok: true, totalText: string }` or `{ ok: false, errors: { price: string or null, quantity: string or null } }` | At least one error is non-null when `ok` is false. |
| Total text | `formatCents` output: integer part grouped by commas, `.`, exactly two fraction digits. | NFR-5. Examples: `300.00`, `0.01`, `99,998,999,000.01`. |
| Element ids (owned by `index.html`, listed once in `app.js` as `ELEMENT_IDS`) | `price-input`, `quantity-input`, `calculate-button`, `price-error`, `quantity-error`, `total-value` | A Node test checks that every id in `ELEMENT_IDS` exists in `index.html`. |
| Test fixtures | `tests/fixtures/validation-cases.json` (input text, expected message or cents) and `tests/fixtures/hostile-inputs.json` (markup and script strings). Plain data, no secrets. | Tests read them with `node:fs`, so no JSON import attributes are needed on Node 20. |

Over-limit pre-check (DR-10): the check runs on the integer part of the text, after the grammar has matched and leading zeros are stripped from that integer part.

| Step | Rule |
|------|------|
| 1. Strip | Remove leading `0` characters from the integer digits (the part before any period). |
| 2. Empty after strip | An empty integer part means the integer value is zero. `BigInt("")` is never called. For price, the integer part is treated as `0n` and the cents come from the fraction alone (`000.00` gives `0n`, `0000.05` gives `5n`). For quantity, `0000` gives `0n`. Zero is below the minimum, so the result is MSG-3 (price) or MSG-5 (quantity). |
| 3. Length check | If the remaining integer digits are longer than `MAX_PRICE_INTEGER_DIGITS` (price) or `MAX_QUANTITY_DIGITS` (quantity), the value is above the limit: MSG-4 or MSG-6, and no `BigInt` conversion is done. |
| 4. Convert and compare | Otherwise convert once and compare exactly with `MAX_PRICE_CENTS` or `MAX_QUANTITY`. With the current limits, step 3 already rejects every over-limit value (for example `1000000` has 7 integer digits), so this comparison is a defence for the day a limit is not a power-of-ten boundary. It is kept because it is one line and makes the limit constants, not the digit counts, the authority. |

This keeps very long pasted text linear in cost (section 7) and keeps NFR-2 for pathological input. Both digit counts are derived from the limit constants in `billing-constants.js`.

## 7. Error Handling Strategy

Expected failures return result objects; nothing is thrown for any string input.

| Failure | Detection | User message | State after | Recovery |
|---------|-----------|--------------|-------------|----------|
| Price empty | `validatePrice` after trim | MSG-1 `Item price is required.` | No total; price message shown | Edit field, click again |
| Quantity empty | `validateQuantity` after trim | MSG-2 `Item quantity is required.` | As above | As above |
| Price malformed, zero or negative | Grammar fails, or cents equal `0n` | MSG-3 `Item price must be a number greater than 0 with at most 2 decimal places.` | As above | As above |
| Price above 999,999.99 | Cents above `MAX_PRICE_CENTS` | MSG-4 `Item price must not exceed 999,999.99.` | As above | As above |
| Quantity malformed, zero, negative, decimal | Grammar fails, or value equals `0n` | MSG-5 `Item quantity must be a whole number greater than 0.` | As above | As above |
| Quantity above 99,999 | Value above `MAX_QUANTITY` | MSG-6 `Item quantity must not exceed 99,999.` | As above | As above |
| Both fields invalid | Both validators fail | Two messages, one per field | As above | As above |
| Missing element id at startup | `app.js` lookup returns `null` | None on the page; `Error` with the id name in the console | Page inert | Fix `index.html`; caught by test |
| Programmer error (wrong argument type to `formatCents`) | Type check throws `TypeError` | None | Console error only | Fix the caller; covered by a unit test |

Rules:
- Messages are the six fixed constants. Entered text is never echoed (NFR-7, NFR-3).
- No catch-all `try/catch` in the handler: validators and calculator are total functions over strings, and a blanket catch would hide programmer errors. The handler holds no state between clicks, so after any invalid submission the next valid click computes the correct total (NFR-6). This is verified by a test that alternates hostile and valid inputs on one controller.
- No `console.log` of user input. No stack traces in the page.
- The state change is clear-then-render in one handler; a partially updated view cannot persist because the handler is synchronous and does not throw for string input.

## 8. Security Considerations

| Topic | Design |
|-------|--------|
| Secrets | None used. `.env.example` stays as is (the app reads no environment variables). The dev server takes its port from `--port`, not from the environment. The source guard also scans `src/`, `scripts/` and `index.html` for `process.env` in browser code and token-like patterns. |
| Input validation | All input is validated at one boundary (`input-validator.js`) with an allow-list grammar (ASCII digits and one period), then range-checked exactly. Length-bounded work: leading-zero strip and digit-count pre-check avoid unbounded `BigInt` conversion. |
| Output encoding / XSS (NFR-7) | Only the six constant messages and the formatted total are rendered, always with `textContent`. Entered text is never written to the DOM. The banned API list (`innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, string timers, inline event attributes) is checked by the source-guard test, which is a lint-level check and not proof. The browser-side enforcement is the CSP: `script-src 'self'` without `'unsafe-eval'` blocks `eval`, `new Function` and inline script even if one slipped in. The exact patterns are in section 9.1 (`static-guards.test.js`). |
| No network, no storage (NFR-8) | No `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, dynamic `import()`, `localStorage`, `sessionStorage`, `indexedDB` or `document.cookie` in `src/`, checked by the same lint-level guard. CSP `connect-src 'none'` makes the browser enforce it. `index.html` has no external URLs. |
| Dependency policy | Zero runtime and zero dev dependencies; only `node:*` built-ins (`node:test`, `node:assert/strict`, `node:http`, `node:fs`, `node:url`). `package.json` sets `"private": true` so an accidental `npm publish` is refused. A `package-lock.json` is committed (generated with `npm install --package-lock-only`) so that `npm audit` has a lockfile to read; verification runs `npm audit` and expects 0 vulnerabilities (DR-9). Any later dependency must be pinned and justified in this document. |
| Dev server least privilege | Developer convenience only (DR-6). Binds `127.0.0.1` only, with no `--host` flag, so a phone cannot reach it (see section 9.2, DR-4). `GET` only; every other method gets 405 with fixed text. Path handling is an allow-list, not a deny-list (DR-5): the query string and fragment are ignored; the path is decoded once inside a guard (`URIError` gives 400); then only `/` (served as `index.html`), `/index.html`, and a path matching `^/src/[a-z][a-z-]*\.(js\|css)$` are accepted. The matched path selects a file by lookup in a fixed table (`.html`, `.js`, `.css` with their content types); arbitrary request text is never joined into a file path. A decoded path containing a backslash, a NUL byte, a drive letter such as `C:`, or `::$DATA` can never match the allow-list and gets the fixed 404. A directory request such as `/src/` also gets 404. Everything else is a fixed-text 404 with no path, no stack. Responses carry `X-Content-Type-Options: nosniff` and `Cache-Control: no-store` (so manual runs do not test stale cached modules). `--port` is external input: it must be an integer from 1 to 65535, otherwise the server prints a clear one-line error and exits with a non-zero code. The URL is printed from `server.address()` as `http://127.0.0.1:<port>`. |
| Output documents / logs | Docs and test output contain no tokens and no absolute local paths. The dev server prints only the localhost URL and port. |
| Fake secret test | `.claude/rules/testing.md` asks for a secret-leak test where components read external data. This app reads none, so the substitute is the source-guard scan above (no env access, no token patterns, no absolute paths in `src/`, `index.html`, `scripts/`). |

## 9. Testing Strategy

All automated tests use `node:test` and `node:assert/strict`, run with `npm test`, make no network call, and use no clock, timer or random value (NFR-10). The guard test also scans the other files under `tests/` for time, random and network calls (patterns in 9.1); it excludes its own file so the banned-token list it holds cannot match itself.

Test names include the requirement id (for example `fr7_negative_price_returns_msg3`). S-1 to S-6 each get a named test (S-4a and S-4b separately).

### 9.1 Automated in Node

| Test file | Level | What it checks | Requirements |
|-----------|-------|----------------|--------------|
| `tests/input-validator.test.js` | Unit, table-driven from `validation-cases.json` | Every example in FR-5 to FR-10 and FR-17: empty, spaces only, `0`, `0.00`, `-5`, `abc`, `1e3`, `1,5`, `+5`, `.5`, `5.`, `5.123`, `1 000`, `-0`, `2.5`, `2.0`, `00`, `007`, `007.50`; boundaries `0.01`, `999999.99`, `1000000`, `1`, `99999`, `100000`, 20-digit values, very long digit strings (100,000 characters), non-ASCII digits. Pre-check and whitespace cases (DR-10): quantity `0000000000000000000000001` is valid and equals 1; quantity `0000` gives MSG-5; price `000.00` gives MSG-3; 100,000 zeros followed by `1` is valid for quantity and equals 1; 25 zeros followed by `0.01` is a valid price; price `0000.05` is valid (5 cents); valid input wrapped in NBSP (` 100 `) is accepted because `trim()` defines whitespace. Exact message identity, not just "has message". | FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-17, NFR-6 |
| `tests/money-formatter.test.js` | Unit | `0n` to `0.00`, `1n` to `0.01`, `30000n` to `300.00`, `123456789n` to `1,234,567.89`, `9999899900001n` to `99,998,999,000.01`; non-bigint or negative throws. | FR-11, NFR-5 |
| `tests/bill-calculator.test.js` | Unit | FR-11 examples (`100 x 3`, `19.99 x 3 = 59.97`, `0.10 x 3 = 0.30`, `999999.99 x 99999`, `0.01 x 1`, `007.50 x 2`); both-invalid returns two errors; one-invalid returns one error and no total; no total on any failure; results independent between calls. | FR-4, FR-11, FR-13, FR-14, NFR-5 |
| `tests/bill-form-controller.test.js` | Unit with fake elements | Click handler: success shows `300.00`; a failure removes an earlier total; messages cleared before each evaluation and not duplicated on repeat clicks; changing a field without a click leaves the total; recalculation replaces the total (S-6); field text never cleared; `aria-invalid` set and removed; only `textContent`, `setAttribute`, `removeAttribute`, `value`, `addEventListener` are used (each fake is wrapped in a `Proxy` that throws on any get or set of a member outside those five, so an undeclared read such as `element.id` or `element.classList` fails too, and writes such as `innerHTML` fail); the DOM is updated in the same synchronous call as the click (no `await`), which is the automated proxy for FR-12 and NFR-2; hostile strings from `hostile-inputs.json` never appear in any element's text (NFR-7); alternating hostile and valid inputs on one controller always recovers (NFR-6). | FR-4, FR-12 to FR-16, NFR-2 (proxy), NFR-3, NFR-6, NFR-7 |
| `tests/app.test.js` | Integration with fake `document` | `startApp` with a fake `document` whose ids are parsed from `index.html` initialises, wires exactly one click listener, and throws a clear error when an id is absent. Walks S-1 to S-6 end to end through the real modules and fake elements (S-1 `100 x 3`, S-2 empty price, S-3 empty quantity, S-4a, S-4b, S-5, S-6). | FR-1 to FR-4, S-1 to S-6, NFR-6 |
| `tests/helpers/fake-elements.js` self-test (`tests/fake-elements.test.js`) | Unit on the helper (DR-12) | A fake rejects get and set of any member outside the five declared ones (`value`, `textContent`, `setAttribute`, `removeAttribute`, `addEventListener`); `setAttribute('aria-invalid', true)` stores the string `"true"` (values are coerced with `String(value)`); `textContent = null` reads back as an empty string, as in a real DOM. | Supports FR-12 to FR-16, NFR-3, NFR-7 (fidelity of the fakes, R-5) |
| `tests/static-guards.test.js` | Static source checks. A lint-level check, not proof of NFR-7 or NFR-8: the browser-side enforcement is the CSP (section 8). | See "Guard specification" below the table. | FR-1, FR-2, FR-3, NFR-1, NFR-3, NFR-4 (smoke), NFR-5, NFR-7, NFR-8, NFR-10 |
| `tests/dev-server.test.js` | Unit on `resolveRequestPath` and on the port validator (DR-5) | One case per gap. Accepted: `/` and `/index.html` resolve to `index.html`; `/src/app.js` and `/src/styles.css` resolve. Rejected with a fixed 404: `..` and `%2e%2e` forms, backslash, NUL, absolute path, paths outside `src/`, `/src/` (directory request), `/src/Main.js` (uppercase), `/src/a/b.js` (nested), `/src/app.js::$DATA`, `C:/x`, `/C:/x`. Ignored: query string and fragment (`/index.html?x=1` and `/src/app.js#top` resolve like their bare paths). Malformed percent-encoding (`/%E0%A4%A`) gives status 400 and does not throw. Method other than `GET` gives 405. `--port` validation: `8080` accepted; `0`, `65536`, `70000`, `-1`, `abc`, `1.5`, empty give a clear error and a non-zero exit code. Headers: `Cache-Control: no-store` and `X-Content-Type-Options: nosniff` present; printed URL is built from `server.address()`. DR-14 is carried into the implementation plan as a constraint: `scripts/dev-server.js` must expose importable, testable functions and be import-safe (importing it must not start a server or parse `process.argv`). The exported names are `resolveRequestPath`, `parsePort`, `createRequestHandler` and `formatListenUrl`, and the server starts only when the file is run directly. | Security rule (path traversal, CLI input validation) |

Guard specification for `tests/static-guards.test.js` (DR-2, DR-11). All rules live here once.

| Part | Rule |
|------|------|
| Scope and self-exclusion | Scans `index.html`, `src/*.js`, `src/styles.css`, `scripts/*.js` and the other `tests/*.js` files. The guard file excludes itself from the `tests/` scan. The banned-token list is one array in that file. |
| Comment stripping | For `.js` files, strip `//` and `/* */` comments before matching, so a comment that mentions `fetch` does not fail the build. |
| Banned patterns in `src/` | Syntax-aware, for example `\beval\s*\(`, `\bnew\s+Function\b`, `\.innerHTML\b`, `\.outerHTML\b`, `\binsertAdjacentHTML\b`, `\bdocument\.write\b`, `\bfetch\s*\(`, `\bXMLHttpRequest\b`, `\bWebSocket\b`, `\bsendBeacon\b`, `\bimport\s*\(`, `\b(setTimeout\|setInterval)\s*\(`, `\blocalStorage\b`, `\bsessionStorage\b`, `\bindexedDB\b`, `\bdocument\.cookie\b`, `\bprocess\.env\b`. Words such as `evaluate`, `retrieval` and `prefetch` do not match. |
| Banned patterns in other `tests/` files | `\bDate\.now\b`, `\bnew\s+Date\b`, `\bMath\.random\b`, `\bsetTimeout\s*\(`, `\bfetch\s*\(`. |
| Message checks | Every message in `billing-constants.js` is at most 80 characters and ends in one period. The numbers inside MSG-4 and MSG-6 match the limit constants. No token-like patterns and no absolute local paths in `src/`, `index.html`, `scripts/`. |
| HTML helper | One small helper extracts every start tag and its attributes from `index.html`. It is order-independent (attributes in any order), whitespace-tolerant and `\r?\n`-tolerant (Windows checkouts). Every HTML assertion below uses it; none uses a regex over raw text. |
| HTML assertions (listed once) | (1) Exactly 2 `<input>` tags with `type="text"`. (2) Exactly 1 `<button>` with `type="button"` and text `Calculate Total`. (3) Visible labels `Item price` and `Item quantity`, each with a `for` equal to an input `id`. (4) Each input has `aria-describedby` that names an existing element id. (5) The message and result elements have `aria-live`. (6) A `Total` label exists. (7) Viewport meta equals `width=device-width, initial-scale=1`. (8) The CSP meta exists and its position in the tag list is before the first `<link>` and the first `<script>`; head order is `<meta charset>`, CSP meta, viewport meta, `<title>`, stylesheet `<link>`, module `<script>`. (9) No `style` attribute on any tag. (10) No `on*` attribute on any tag. (11) No `<script>` tag with a body, and no `http:`, `https:` or `//` URL in any `src` or `href`. |
| CSS assertions | Parse declarations of the button rule. Assert `min-height` and `min-width` are each at least 44 px; accept `px`, or `rem` at a 16 px base (`2.75rem` passes) and tolerate `!important`. The earlier rule "no `width` above 320 px" is dropped, because it rejects the safe `max-width` container and misses `rem` widths; the 320 px behaviour is checked manually (section 9.2). |

### 9.2 Not automatable in Node: manual verification

Node has no layout engine, no real browsers and no network stack to observe. These items are verified by a manual run. The automated rows above are proxies and are not proof of the NFR.

Record and owner (DR-1, resolves Q-4). The record is `docs/manual-verification.md`. It is completed by the human reviewer, not by an agent. It uses this table, one row per NFR, browser and viewport run:

| NFR | Procedure | Browser and version | Viewport | Result | Date | Tester |
|-----|-----------|---------------------|----------|--------|------|--------|
| Not Found (to be filled by the human reviewer) | Not Found | Not Found | Not Found | Not Found | Not Found | Not Found |

How the pipeline treats the record:
- The verifier reports NFR-1, NFR-2, NFR-3, NFR-4, NFR-8 and NFR-9 as "Not verified in Node (manual)" in its "Not Verified / Limitations" section. It gives PASS only for the automated proxies named in the tables below.
- The PR body states that `docs/manual-verification.md` is attached or pending.
- Minimum browser matrix (replaces "latest 2 versions of six families"): one Chromium browser (Chrome or Edge), Firefox, and Safari if available, plus DevTools emulation at 320, 768 and 1280 CSS px. Any browser or version not run (for example Edge when Chrome was run, older versions, Chrome on Android, Safari on iOS) is recorded as an accepted risk against NFR-9.
- Mobile (DR-4): mobile browsers are checked by DevTools device emulation, plus a deployment to any static host that the human opens on a phone if one is available. Real-device checks are an accepted limitation. The dev server stays bound to `127.0.0.1` and has no `--host` flag, so it is not used from a phone.
- The matrix and the accepted risks were confirmed by the human at gate G3 (2026-12-01; section 11, Q-4).

| NFR | Manual procedure | Automated proxy and its limit |
|-----|------------------|-------------------------------|
| NFR-2 (100 ms) | In Chrome DevTools Performance panel (or a `performance.now()` pair in the console), click with `999999.99` x `99999` and with invalid input; confirm click-to-paint at most 100 ms. | Synchronous handler test and exact `BigInt` work of two multiplications. No timing assertion is automated because wall-clock tests violate NFR-10 and are flaky. |
| NFR-4 (320 / 768 / 1280 px, 44 px button) | DevTools device toolbar at 320, 768 and 1280 CSS px with all six messages and the largest total visible: confirm no horizontal scrollbar, everything visible, button measured at least 44 x 44 px at 320 px. | Static CSS check for button `min-height`/`min-width` of at least 44 px and the viewport meta. These do not prove rendering or the absence of horizontal scroll. |
| NFR-8 (0 requests, 0 storage) | DevTools Network tab cleared after load, click Calculate Total several times: 0 new requests. Application tab: cookies, local storage, session storage empty. | Source-guard scan for forbidden APIs and external URLs; CSP `connect-src 'none'` enforces it in real browsers. |
| NFR-9 (browsers) | Run S-1 to S-6 through `npm start` (desktop browsers on the same machine) in the minimum matrix above: one Chromium browser, Firefox, Safari if available. Mobile layouts and mobile browsers are checked by DevTools device emulation and, if available, a static-host deployment. Confirm the page loads over `http://` (opening `index.html` from disk is not supported, see R-2 and Q-1). | Node tests exercise the same modules. Only syntax and APIs known to be in all target versions are used (ES modules, `BigInt`, `textContent`, `aria-*`). Browsers outside the minimum matrix are an accepted risk. |
| NFR-3 (assistive technology) | With a screen reader (NVDA/VoiceOver) confirm each message is announced on click and read with its field. | Static check of `aria-describedby`/`aria-live` wiring only. |
| NFR-1 (visual simplicity) | Visual check that the page shows only the allowed controls. | Static element counts. |

### 9.3 Coverage rule

Every FR and NFR in section 12 has at least one automated test or an explicit manual procedure above. Each fixed defect gets a regression test named with the requirement id.

## 10. Project Structure

```text
.
├── index.html                    # markup, ids, labels, CSP meta, viewport meta
├── package.json                  # "private": true, "type": "module", engines node >=20, scripts: test, start; no dependencies
├── package-lock.json             # generated with npm install --package-lock-only; npm audit runs against it (expects 0 vulnerabilities)
├── README.md                     # setup, npm start, npm test, structure, browser notes (file:// caveat)
├── CHANGELOG.md                  # Keep a Changelog, [Unreleased]
├── .env.example                  # exists; no variables are read, left unchanged
├── .gitignore                    # exists
├── src/
│   ├── main.js                   # entry: startApp(document)
│   ├── app.js                    # composition root, ELEMENT_IDS
│   ├── bill-form-controller.js   # BillFormController
│   ├── bill-calculator.js        # calculateBill
│   ├── input-validator.js        # validatePrice, validateQuantity
│   ├── money-formatter.js        # formatCents
│   ├── billing-constants.js      # limits and MSG-1..MSG-6
│   └── styles.css                # mobile-first layout
├── scripts/
│   └── dev-server.js             # npm start: developer-convenience static server on 127.0.0.1 (allow-list, GET only)
├── tests/
│   ├── input-validator.test.js
│   ├── money-formatter.test.js
│   ├── bill-calculator.test.js
│   ├── bill-form-controller.test.js
│   ├── app.test.js
│   ├── static-guards.test.js
│   ├── dev-server.test.js
│   ├── fake-elements.test.js     # tests the fake-element helper itself
│   ├── helpers/
│   │   └── fake-elements.js      # minimal fake input/output/button; Proxy throws on any get or set outside the declared members
│   └── fixtures/
│       ├── validation-cases.json
│       └── hostile-inputs.json
└── docs/                         # pipeline artifacts (requirements, architecture, plan, reviews, traceability) and manual-verification.md (filled in by the human reviewer)
```

`package.json` scripts: `"test": "node --test"` (discovers `*.test.js` under `tests/`; the helper and fixtures are not matched) and `"start": "node scripts/dev-server.js"`.

## 11. Risks & Open Questions

| ID | Risk | Impact | Mitigation / decision |
|----|------|--------|-----------------------|
| R-1 | Node-only tests cannot prove real layout, speed, browser behaviour, assistive-technology output, or real network and storage use (NFR-1, NFR-2, NFR-3, NFR-4, NFR-8, NFR-9). | A browser-specific defect could pass `npm test`. | Section 9.2 manual matrix is a required part of verification. It is recorded in `docs/manual-verification.md` by the human reviewer; the verifier reports these NFRs as "Not verified in Node (manual)" and the PR states the record is attached or pending (DR-1). Browsers outside the minimum matrix and real mobile devices are an accepted risk against NFR-9 (DR-1, DR-4). Static guards, CSP and structural tests reduce but do not remove the gap. Stated openly; not claimed as covered by Node. |
| R-2 | Opening `index.html` by double-click (`file://`) fails in Chrome and Edge because module scripts are blocked, and behaves differently in Firefox and Safari. | Users who expect a standalone file see a blank, inert page. | `npm start` or any static host. README states this. `file://` unsupported, confirmed by the human at G3 (2026-12-01, Q-1). If double-click use is needed later, switch to option 6(c) (bundle into a classic script) at the cost of a build step. |
| R-3 | Mobile keyboards in comma-decimal locales may offer only a comma, which is rejected with MSG-3 (A-4, OI-7). | Poor experience on Chrome Android and iOS in some locales; NFR-9 scenarios still pass with a period. | Accepted for this version; flagged for the product owner via OI-7. |
| R-4 | `BigInt` is required. | Browsers older than the BigInt minimum versions will fail at load; the NFR-9 minimum matrix is well within them. | Within the stated browser policy (A-7). |
| R-5 | The hand-written fake elements can drift from real DOM behaviour. | A real-browser difference in `textContent` or `setAttribute` use goes unnoticed. | The controller uses only five members. Each fake is a `Proxy` that throws on any get or set outside them, coerces attribute values with `String(value)` and `textContent` with the real null-to-empty rule, and has its own test (`tests/fake-elements.test.js`, DR-12). The manual matrix runs the real page. |
| R-6 | Pathological pasted input (megabytes). | Slow handler. | Leading-zero strip and digit-count pre-check keep cost linear; unit test with a 100,000-character value. Beyond that the browser itself is slow to hold the text; not mitigated further. |
| R-7 | No `<form>`: pressing Enter in a field does nothing. | Possible user surprise. | Matches FR-4 (click-only) and OI-3 (not required). A `<form>` with a submit button would give Enter for free if the owner decides yes (Q-2). |
| R-8 | After a failed click, keyboard focus stays on the button; a screen-reader user depends on the live region. | Messages may be missed by assistive technology in some browser and reader combinations. | `aria-live="polite"` plus `aria-describedby`; manual screen-reader check in 9.2. Moving focus to the first invalid field is not designed in (not required). Accepted risk (DR-13): because the handler clears and rewrites in one synchronous step, a repeated identical result (same valid values, or the same invalid input) leaves the live region with the same final text, and some screen readers do not announce it a second time; accepted for this version. |
| R-9 | JavaScript disabled: page shows empty message and result areas and an inert button. | Out of scope per requirements section 7. | None. |

Open questions (non-blocking; defaults applied):

| ID | Question | Default applied |
|----|----------|-----------------|
| Q-1 | Must the page work by double-clicking `index.html` with no server? (DR-3, human question H-1.) | No. Served over `http(s)` via `npm start` or any static host; `file://` is not supported. Confirmed by the human at G3 (2026-12-01). This was a requirements gap: `docs/requirements.md` NFR-9 and section 7 did not mention how the page is served. Gap status: amendment to NFR-9 and section 7 made in requirements v2 ("served over http(s) by any static host or `npm start`; opening from disk is not supported"), owned by `requirements-analyst`; this document does not edit requirements. If the human later answers "double-click must work", switch to option 6(c) (classic-script bundle) and re-plan the tests. |
| Q-2 | Should Enter inside a field trigger the calculation (requirements OI-3)? | No; no `<form>` element. |
| Q-3 | Is a CSP meta tag acceptable if the page is later embedded in a host application with its own policy? | Yes; it is a stand-alone page. |
| Q-4 | Where should the manual verification record for NFR-1, NFR-2, NFR-3, NFR-4, NFR-8 and NFR-9 live, who owns it, and which minimum browser set is acceptable? (DR-1, DR-4, human questions H-2, H-3.) | Confirmed by the human at G3 (2026-12-01); see section 9.2: `docs/manual-verification.md`, completed by the human reviewer; minimum matrix is one Chromium browser, Firefox and Safari if available, plus 320/768/1280 px DevTools emulation; mobile by DevTools emulation plus any static host; other browsers and real devices are an accepted risk against NFR-9. |

## 12. Requirement Coverage

| Requirement | Component(s) |
|-------------|--------------|
| FR-1 | `index.html` (labelled input), `app.js` (id lookup) |
| FR-2 | `index.html` (labelled input), `app.js` |
| FR-3 | `index.html` (button), `app.js`, `bill-form-controller.js` (click listener) |
| FR-4 | `bill-form-controller.js`, `bill-calculator.js`, `app.js`, `main.js` |
| FR-5 | `input-validator.js` (`validatePrice`), `billing-constants.js` (MSG-1) |
| FR-6 | `input-validator.js` (`validateQuantity`), `billing-constants.js` (MSG-2) |
| FR-7 | `input-validator.js`, `billing-constants.js` (MSG-3) |
| FR-8 | `input-validator.js`, `billing-constants.js` (`MAX_PRICE_CENTS`, MSG-4) |
| FR-9 | `input-validator.js`, `billing-constants.js` (MSG-5) |
| FR-10 | `input-validator.js`, `billing-constants.js` (`MAX_QUANTITY`, MSG-6) |
| FR-11 | `bill-calculator.js` (BigInt cents multiplication), `input-validator.js` (text to cents), `money-formatter.js`, `billing-constants.js` (`CENTS_PER_UNIT`) |
| FR-12 | `bill-form-controller.js` (synchronous render of the total) |
| FR-13 | `bill-calculator.js` (validate both fields), `bill-form-controller.js` (message next to each field), `billing-constants.js` (MSG-1 to MSG-6 texts), `index.html` (message elements beside fields) |
| FR-14 | `bill-calculator.js` (no total on failure), `bill-form-controller.js` (clears earlier total) |
| FR-15 | `bill-form-controller.js` (clear before evaluate) |
| FR-16 | `bill-form-controller.js` (recompute from current values on each click, replace total) |
| FR-17 | `input-validator.js` (trim) |
| NFR-1 | `index.html`, `src/styles.css` |
| NFR-2 | `bill-form-controller.js` (single synchronous handler), `bill-calculator.js` (two `BigInt` operations); verified manually (section 9.2) |
| NFR-3 | `billing-constants.js` (message wording and length), `index.html` and `bill-form-controller.js` (`aria-describedby`, `aria-invalid`, `aria-live`) |
| NFR-4 | `index.html` (viewport meta), `src/styles.css`; verified manually (section 9.2) |
| NFR-5 | `money-formatter.js`, `bill-calculator.js` (formats the total), `index.html` ("Total" label) |
| NFR-6 | `input-validator.js` and `bill-calculator.js` (total functions), `bill-form-controller.js` (stateless handler), `app.js` (fail-fast startup), `main.js` (starts the page) |
| NFR-7 | `input-validator.js` (allow-list grammar), `bill-form-controller.js` (`textContent` of fixed texts only), `index.html` (CSP, no inline script, no `style=`), `tests/static-guards.test.js` |
| NFR-8 | all `src/` modules (no network or storage APIs), `index.html` (CSP `connect-src 'none'`), `tests/static-guards.test.js`; verified manually (section 9.2) |
| NFR-9 | `main.js` and ES modules with `BigInt` (feature set within target browsers); `scripts/dev-server.js` is a developer convenience that only makes manual runs possible, and no requirement depends on it; verified manually (section 9.2) |
| NFR-10 | `tests/` suite (offline, deterministic, zero dependencies), DOM-free modules |

This section is the single source of coverage (DR-7); section 4 has no coverage column. No requirement is left without a component. NFR-1, NFR-2, NFR-3, NFR-4, NFR-8 and NFR-9 are designed for but only partly automatable; they are recorded in `docs/manual-verification.md` by the human reviewer and reported by the verifier as "Not verified in Node (manual)" (sections 9.2 and 11).

## 13. Revision History

| Version | Date | Change | Trigger (review finding / human request) |
|---------|------|--------|------------------------------------------|
| 1 | 2026-12-01 | Initial architecture. | Stage 2 brief (attempt 1) from `docs/requirements.md` v1 |
| 2 | 2026-12-01 | Version bumped to 2, status Draft. Defaults below are the reviewer's suggestions; the human confirms or changes them at gate G3. | Design review Round 1 |
| 2 | 2026-12-01 | Manual record fixed as `docs/manual-verification.md`, completed by the human reviewer, with a table template in 9.2; verifier reports NFR-2/3/4/8/9 as "Not verified in Node (manual)"; PR states record attached or pending; minimum browser matrix replaces "six families"; other browsers an accepted risk; Q-4 resolved by default. | DR-1 |
| 2 | 2026-12-01 | `static-guards.test.js` rewritten as one guard specification table in 9.1: self-exclusion, one banned-token array, comment stripping, syntax-aware patterns, lint-level wording, CSS reduced to button 44 px minimums (px or rem), one order-independent CRLF-tolerant tag extractor with the HTML assertions listed once. Sections 8 and 9 intro point to it. | DR-2 |
| 2 | 2026-12-01 | Not changed in the design: page is served over http(s), `file://` unsupported. Q-1 stays open for the human at G3 with the requirements gap stated. The amendment to NFR-9 and requirements section 7 is owned by `requirements-analyst`; this document does not edit `docs/requirements.md`. | DR-3 |
| 2 | 2026-12-01 | Mobile checked by DevTools emulation plus any static host; real devices an accepted limitation. 9.2 NFR-9 row and section 8 no longer contradict; dev server stays on `127.0.0.1` with no `--host`. | DR-4 |
| 2 | 2026-12-01 | Dev-server deny-list replaced by an allow-list with lookup, guarded decode (400), fixed 404, query/fragment ignored, directory 404, drive letters and `::$DATA` rejected, `--port` validated 1..65535, URL from `server.address()`, `Cache-Control: no-store`. One test case per gap in 9.1. | DR-5 |
| 2 | 2026-12-01 | Dev server described as developer convenience; NFR-8 removed from its coverage in sections 4 and 12; `HEAD` dropped (GET only); `--port` kept with the DR-5 validation. | DR-6 |
| 2 | 2026-12-01 | Section 4 "Covers" column deleted; section 12 is the single source. Section 12 rows FR-11, FR-13, NFR-5, NFR-6, NFR-7 updated so the six pairs agree. | DR-7 |
| 2 | 2026-12-01 | Section 5 "three static files" replaced by the real file list. | DR-8 |
| 2 | 2026-12-01 | `package-lock.json` added to section 10, `"private": true` set, verification runs `npm audit` expecting 0 vulnerabilities. | DR-9 |
| 2 | 2026-12-01 | Pre-check defined on the integer part with `MAX_PRICE_INTEGER_DIGITS` and `MAX_QUANTITY_DIGITS` derived in `billing-constants.js`; empty-after-strip rule stated; zero-padded, long-zero and NBSP test cases added; `trim()` stated as the whitespace definition. Section 6 step 4 notes the final comparison is a defence in depth, since step 3 already rejects all over-limit values with the current limits. | DR-10 |
| 2 | 2026-12-01 | Head order fixed (`meta charset`, CSP, viewport, title, stylesheet, script); `style=` attributes banned; both added to the guard specification. | DR-11 |
| 2 | 2026-12-01 | Fakes wrapped in a `Proxy` that throws outside the declared members, coerce with `String(value)`; helper self-test `tests/fake-elements.test.js` added to 9.1 and section 10. R-5 updated. | DR-12 |
| 2 | 2026-12-01 | R-8 now marks a silent repeat announcement as an accepted risk. No design change. | DR-13 |
| 2 | 2026-12-01 | Status text only: open questions Q-1 and Q-4 marked confirmed after human approval at G3; no design change. | Human gate G3 |
| 2 | 2026-12-01 | Wording only: removed stale 'latest 2 versions' window references after requirements v2 NFR-9 amendment; no design change | docs-sync post-G3 |
| 2 | 2026-12-02 | Wording only: NFR-1 added to the manual verification record lists; no design change | DR-17, human gate G4 |
| 2 | 2026-12-02 | Arithmetic correction only: maximum total corrected from 98,999,999,000.01 (9,899,999,900,001 cents) to 99,998,999,000.01 (9,999,899,900,001 cents); no design change | Implementation finding, P1 |
