# Architecture — Calculate Total Bill

Based on: docs/requirements.md v1   Version: 1   Status: Approved

## 1. Context & Goals

A single static web page where one user types an item price and an item quantity, clicks **Calculate Total**, and sees either the exact total (price x quantity, 2 decimals, thousands separators) or one fixed validation message per invalid field. There is no backend, no network call and nothing is stored. All rules run in the browser; the same rule modules run unchanged in Node for tests.

Top drivers:

| Driver | Why it shapes the design |
|--------|--------------------------|
| FR-11 (exact 2-decimal money, largest total `98,999,999,000.01`) | Chooses the arithmetic approach (section 2, row 2). |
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
| 6 | How the page is served / opened | (a) Static files opened directly from disk (`file://`). (b) Zero-dependency Node static server `scripts/dev-server.js` (`npm start`), bound to localhost. (c) Build step that bundles modules into one classic script so `file://` works. (d) Document a third-party server (for example `python -m http.server`) and write no code. | **(b)** for development and manual verification. Production is any static host (hosting is out of scope). (d) stays documented as an equal fallback. | Browsers treat `file://` pages as an opaque origin. Chrome and Edge block `<script type="module">` and ES-module imports from `file://`; Firefox and Safari behaviour differs by version and settings. Option (a) therefore cannot be promised for NFR-9. (c) adds a build tool; rejected unless the human requires double-click use (section 11, Q-1). (b) costs about 40 lines, uses only `node:http` and `node:path`, and gives repeatable manual runs. It is a developer tool, not an app backend, and the page never calls it after load (NFR-8). |
| 7 | Test approach | (a) `node:test` + `node:assert/strict` with small hand-written fake elements. (b) jsdom or happy-dom. (c) Playwright/Selenium real-browser tests. | **(a)**, plus a manual browser matrix. | NFR-10 and the repo testing rule forbid new heavy dependencies; (b) and (c) add large dependency trees and (c) needs browser binaries. The controller only uses 5 element members, so a fake is cheap. The cost is that real layout, performance and browser differences are not automated (section 9, section 11 R-1). |
| 8 | Message-to-field association | (a) `aria-describedby` on each input pointing to its message element, `aria-invalid`, and `aria-live="polite"` on message and result elements. (b) `title`/tooltips. (c) `role="alert"` on messages. | **(a)** | NFR-3 requires a programmatic link. The user's focus stays on the button after a click, so a live region is needed for the message to be announced. `role="alert"` (assertive) would interrupt twice when both fields fail. |
| 9 | Page-level hardening | (a) `<meta http-equiv="Content-Security-Policy">` with `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'`. (b) No CSP. | **(a)** | Cheap defence in depth for NFR-7 and NFR-8: the browser itself blocks inline script and any network call. Requires the entry script to be an external file (`src/main.js`), not inline. |

### 2.1 Arithmetic analysis (row 2)

Largest valid operands: price `999999.99` (99,999,999 cents), quantity `99999`. Largest total: 99,999,999 x 99,999 = 9,899,999,900,001 cents = `98,999,999,000.01`.

| Option | Exact at the maximum? | Cost / risk |
|--------|----------------------|-------------|
| (A) `Number` floats + `toFixed(2)` | The raw product is not exact: `0.1 * 3` is `0.30000000000000004`. After `toFixed(2)` the result is correct at the maximum, but only by an error-bound argument: the spacing of doubles near 9.9e10 is 2^-16 (about 1.5e-5), the operand rounding adds a similar amount, and the true value is a multiple of 0.01, so the error (under 3e-5) is far below the 0.005 needed to flip a rounding. That is a proof about today's limits, not exactness by construction, and FR-11 says "no floating-point rounding artefacts". Parsing `99999999999999999999` also loses precision (it only works because the result is still above the limit). | Smallest code, but correctness depends on a rounding step and on the limits staying small. Rejected. |
| (B) Integer cents in `Number` | Exact. 9,899,999,900,001 is below 2^53 - 1 (9,007,199,254,740,991) by a factor of about 900. | Exactness depends on the validators always running first and on the limits never growing past about 9e15 cents. Over-limit inputs such as a 20-digit price must be detected from the digit string before conversion. Acceptable, but the safety margin is an unwritten invariant. |
| (C) Integer cents in `BigInt` | Exact by construction for any operand size. Digit strings of any length convert without loss, so FR-8 and FR-10 comparisons are exact. | `BigInt` needs Chrome 67, Firefox 68, Safari 14, Chrome Android 67, all older than the NFR-9 window (latest 2 stable versions). `BigInt` values are not JSON-serialisable (nothing is serialised). A guard is still needed for absurdly long pasted text (section 7). **Chosen.** |
| (D) Decimal-string long multiplication | Exact. | About 40 lines of hand-written digit arithmetic that must itself be tested for carries. More code than (C) for the same result. Rejected (KISS). |

Decision: (C). The money type is "integer count of cents as `BigInt`". Strings are converted to cents once (in `input-validator.js`) and back to text once (in `money-formatter.js`). No floating-point value exists anywhere in the pipeline. Tests assert the maximum (`98,999,999,000.01`), `0.10 x 3`, `19.99 x 3` and `0.01 x 1`, which a float implementation without rounding would fail.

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

Component names are the module names (kebab-case file) and exported names the code will use.

| Component | Responsibility (one sentence) | Inputs | Outputs | Covers (FR/NFR) |
|-----------|-------------------------------|--------|---------|-----------------|
| `index.html` | Static markup: two labelled text inputs, one `type="button"` button, two message elements, one result element, viewport meta, CSP meta, ARIA links. Owns the visible texts "Item price", "Item quantity", "Calculate Total", "Total" and the element ids. | none | DOM served to the browser | FR-1, FR-2, FR-3, NFR-1, NFR-3 (association), NFR-4 (viewport), NFR-5 (label), NFR-7, NFR-8 (CSP) |
| `src/styles.css` | Mobile-first layout: single column, `box-sizing: border-box`, inputs `width: 100%`, button `min-height` and `min-width` of 44 px, wrapping of long text, no fixed widths above 320 px. | none | Presentation | NFR-4, NFR-1 |
| `main.js` | Entry script loaded by `index.html`; calls `startApp(document)`. The only module with an import-time side effect. | `document` (browser global) | none | FR-4 (starts the page), NFR-6 |
| `app.js` (`startApp`) | Composition root: looks up the six elements by id (single `ELEMENT_IDS` constant), fails fast with a clear `Error` if one is missing, builds and initialises the controller. | a `document`-like object with `getElementById` | initialised `BillFormController` | FR-1 to FR-4 (wiring), NFR-6 |
| `bill-form-controller.js` (`BillFormController`) | On each click: clear previous messages, `aria-invalid` flags and total (FR-15, FR-14), read both field values, call `calculateBill`, then render either the total or the per-field messages with `textContent`. Never clears field values. | six injected elements (`priceInput`, `quantityInput`, `calculateButton`, `priceError`, `quantityError`, `totalValue`) | DOM updates | FR-4, FR-12, FR-13, FR-14, FR-15, FR-16, NFR-2 (single synchronous handler), NFR-3, NFR-6, NFR-7, NFR-8 |
| `bill-calculator.js` (`calculateBill`) | Validate both texts (always both, A-12), and only if both are valid multiply the cents and format the total. Returns `{ ok: true, totalText }` or `{ ok: false, errors: { price, quantity } }`. | `priceText`, `quantityText` (strings) | result object (never throws for any string) | FR-4, FR-11, FR-13, FR-14, NFR-5, NFR-6 |
| `input-validator.js` (`validatePrice`, `validateQuantity`) | Trim, apply the text grammar, parse to a `BigInt` (price in cents, quantity as a whole number), apply minimum and maximum, choose the message. Returns `{ ok: true, value }` or `{ ok: false, message }`. | one string | validation result | FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-17, NFR-6, NFR-7 |
| `money-formatter.js` (`formatCents`) | Turn non-negative integer cents (`BigInt`) into `1,234,567.89` text: always 2 decimals, period, comma groups, no symbol. | `BigInt` cents | string | FR-11 (display of exact value), NFR-5 |
| `billing-constants.js` | Single owner of limits and message texts: `MAX_PRICE_CENTS` (`99999999n`), `MAX_QUANTITY` (`99999n`), `CENTS_PER_UNIT` (`100n`), `REQUIRED_PRICE_MESSAGE` (MSG-1), `REQUIRED_QUANTITY_MESSAGE` (MSG-2), `INVALID_PRICE_MESSAGE` (MSG-3), `PRICE_TOO_LARGE_MESSAGE` (MSG-4), `INVALID_QUANTITY_MESSAGE` (MSG-5), `QUANTITY_TOO_LARGE_MESSAGE` (MSG-6). The `999,999.99` and `99,999` in MSG-4 and MSG-6 are literal text inside those messages and are verified against the limits by a test. | none | named exports | FR-5 to FR-10, FR-13, NFR-3 |
| `scripts/dev-server.js` | Development-only static server: `GET`/`HEAD`, `127.0.0.1`, serves `index.html` and files under `src/` only, fixed content types, rejects traversal, optional `--port`. Exports `resolveRequestPath` for tests. | URL path, `--port` | HTTP responses | NFR-9 (makes module loading work in real browsers), NFR-8 (localhost only), security rule on traversal |
| `tests/` (suite) | `node:test` tests, a fake-element helper, JSON fixtures, a static source-guard test. | source modules, `index.html`, `src/styles.css` | pass/fail | NFR-10 and every FR/NFR in section 9 |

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
| API failure, timeout, missing file, storage failure | Not applicable: the page makes no API call, reads no file and uses no storage (NFR-8). The only network activity is loading the page and its three static files before any click. |
| A required element id is missing from the HTML | `startApp` throws an `Error` naming the missing id (a deploy or programming error caught by a Node test, section 9). The page stays inert; nothing user-entered is in the message. |

## 6. Data Model / File Formats

No persisted data and no file formats. In-memory shapes only.

| Shape | Definition | Notes |
|-------|------------|-------|
| Price text, quantity text | `string` from `input.value`, trimmed with `String.prototype.trim()`. | Raw input is never rendered. |
| Price grammar | `^[0-9]+(\.[0-9]{1,2})?$` after trimming. Digits are written `[0-9]` (not `\d`) so only ASCII digits match. | FR-7, A-4. Leading zeros accepted (A-5). `.5`, `5.`, `+5`, `-0`, `1e3`, `1,5`, `5.123` do not match, so they yield MSG-3. |
| Quantity grammar | `^[0-9]+$` after trimming. | FR-9. `2.0`, `+3`, `-3`, `1,000` do not match, so they yield MSG-5. |
| `PriceCents` | `bigint`, `integerPart * 100n + fractionPartPaddedToTwoDigits`. `5.1` is `510n`. | Valid range `1n` to `MAX_PRICE_CENTS` (`99999999n`). `0`, `0.0`, `0.00` give `0n`, which is below the minimum, so MSG-3. |
| `Quantity` | `bigint` from the digit string. | Valid range `1n` to `MAX_QUANTITY` (`99999n`). `0` and `00` give MSG-5. |
| `ValidationResult` | `{ ok: true, value: bigint }` or `{ ok: false, message: string }` | `message` is always one of the six constants. |
| `BillResult` | `{ ok: true, totalText: string }` or `{ ok: false, errors: { price: string or null, quantity: string or null } }` | At least one error is non-null when `ok` is false. |
| Total text | `formatCents` output: integer part grouped by commas, `.`, exactly two fraction digits. | NFR-5. Examples: `300.00`, `0.01`, `98,999,999,000.01`. |
| Element ids (owned by `index.html`, listed once in `app.js` as `ELEMENT_IDS`) | `price-input`, `quantity-input`, `calculate-button`, `price-error`, `quantity-error`, `total-value` | A Node test checks that every id in `ELEMENT_IDS` exists in `index.html`. |
| Test fixtures | `tests/fixtures/validation-cases.json` (input text, expected message or cents) and `tests/fixtures/hostile-inputs.json` (markup and script strings). Plain data, no secrets. | Tests read them with `node:fs`, so no JSON import attributes are needed on Node 20. |

Over-limit pre-check: before converting a digit string to `BigInt`, the validator strips leading zeros. If the remaining integer digits are longer than the digits of the limit, the value is above the limit and no conversion is done. This keeps very long pasted text linear in cost (section 7) and keeps NFR-2 for pathological input. The digit count is derived from the limit constant, not typed again.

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
| Output encoding / XSS (NFR-7) | Only the six constant messages and the formatted total are rendered, always with `textContent`. Entered text is never written to the DOM. `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, string timers and inline event attributes are forbidden and checked by the source-guard test. CSP meta blocks inline script even if one slipped in. |
| No network, no storage (NFR-8) | No `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, dynamic `import()`, `localStorage`, `sessionStorage`, `indexedDB` or `document.cookie` in `src/`. CSP `connect-src 'none'` makes the browser enforce it. `index.html` has no external URLs. |
| Dependency policy | Zero runtime and zero dev dependencies; only `node:*` built-ins (`node:test`, `node:assert/strict`, `node:http`, `node:fs`, `node:path`, `node:url`). Any later addition must be pinned and justified in this document. `npm audit` has nothing to audit and is still run by verification. |
| Dev server least privilege | Binds `127.0.0.1` only; `GET`/`HEAD` only (other methods get 405); serves `index.html` and files below `src/` only; content type chosen from a fixed table (`.html`, `.js`, `.css`); URL decoded once, then rejected if it contains `..`, a backslash, a NUL byte, or resolves outside the allowed root; responses carry `X-Content-Type-Options: nosniff`. Error bodies are fixed text with no path or stack. |
| Output documents / logs | Docs and test output contain no tokens and no absolute local paths. The dev server prints only the localhost URL and port. |
| Fake secret test | `.claude/rules/testing.md` asks for a secret-leak test where components read external data. This app reads none, so the substitute is the source-guard scan above (no env access, no token patterns, no absolute paths in `src/`, `index.html`, `scripts/`). |

## 9. Testing Strategy

All automated tests use `node:test` and `node:assert/strict`, run with `npm test`, make no network call, and use no clock, timer or random value (NFR-10). The guard test also scans `tests/` for `Date.now`, `new Date`, `Math.random`, `setTimeout` and `fetch`.

Test names include the requirement id (for example `fr7_negative_price_returns_msg3`). S-1 to S-6 each get a named test (S-4a and S-4b separately).

### 9.1 Automated in Node

| Test file | Level | What it checks | Requirements |
|-----------|-------|----------------|--------------|
| `tests/input-validator.test.js` | Unit, table-driven from `validation-cases.json` | Every example in FR-5 to FR-10 and FR-17: empty, spaces only, `0`, `0.00`, `-5`, `abc`, `1e3`, `1,5`, `+5`, `.5`, `5.`, `5.123`, `1 000`, `-0`, `2.5`, `2.0`, `00`, `007`, `007.50`; boundaries `0.01`, `999999.99`, `1000000`, `1`, `99999`, `100000`, 20-digit values, very long digit strings (100,000 characters), non-ASCII digits. Exact message identity, not just "has message". | FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-17, NFR-6 |
| `tests/money-formatter.test.js` | Unit | `0n` to `0.00`, `1n` to `0.01`, `30000n` to `300.00`, `123456789n` to `1,234,567.89`, `9899999900001n` to `98,999,999,000.01`; non-bigint or negative throws. | FR-11, NFR-5 |
| `tests/bill-calculator.test.js` | Unit | FR-11 examples (`100 x 3`, `19.99 x 3 = 59.97`, `0.10 x 3 = 0.30`, `999999.99 x 99999`, `0.01 x 1`, `007.50 x 2`); both-invalid returns two errors; one-invalid returns one error and no total; no total on any failure; results independent between calls. | FR-4, FR-11, FR-13, FR-14, NFR-5 |
| `tests/bill-form-controller.test.js` | Unit with fake elements | Click handler: success shows `300.00`; a failure removes an earlier total; messages cleared before each evaluation and not duplicated on repeat clicks; changing a field without a click leaves the total; recalculation replaces the total (S-6); field text never cleared; `aria-invalid` set and removed; only `textContent`, `setAttribute`, `removeAttribute`, `value`, `addEventListener` are used (fake elements throw on any other write, including `innerHTML`); the DOM is updated in the same synchronous call as the click (no `await`), which is the automated proxy for FR-12 and NFR-2; hostile strings from `hostile-inputs.json` never appear in any element's text (NFR-7); alternating hostile and valid inputs on one controller always recovers (NFR-6). | FR-4, FR-12 to FR-16, NFR-2 (proxy), NFR-3, NFR-6, NFR-7 |
| `tests/app.test.js` | Integration with fake `document` | `startApp` with a fake `document` whose ids are parsed from `index.html` initialises, wires exactly one click listener, and throws a clear error when an id is absent. Walks S-1 to S-6 end to end through the real modules and fake elements (S-1 `100 x 3`, S-2 empty price, S-3 empty quantity, S-4a, S-4b, S-5, S-6). | FR-1 to FR-4, S-1 to S-6, NFR-6 |
| `tests/static-guards.test.js` | Static source checks | `index.html`: exactly 2 `<input type="text">`, 1 `<button type="button">` with text `Calculate Total`, visible labels `Item price` and `Item quantity` tied with `for`/`id`, `aria-describedby` on each input pointing to an existing message element, `aria-live` on message and result elements, a `Total` label, `<meta name="viewport" content="width=device-width, initial-scale=1">`, the CSP meta, no external URLs, no inline `<script>` body, no inline `on*=` attributes. `src/styles.css`: button `min-height: 44px` and `min-width: 44px`, no `width` declared in `px` above 320. `src/`: none of the forbidden tokens listed in section 8. Every message in `billing-constants.js` is at most 80 characters, ends in one period, and the numbers inside MSG-4 and MSG-6 match the limit constants. | FR-1, FR-2, FR-3, NFR-1, NFR-3, NFR-4 (smoke), NFR-5, NFR-7, NFR-8, NFR-10 |
| `tests/dev-server.test.js` | Unit on `resolveRequestPath` | `..`, encoded `..`, backslash, NUL, absolute path, paths outside `src/` are rejected; `index.html` and `src/app.js` resolve. | Security rule (path traversal), NFR-9 support |

### 9.2 Not automatable in Node: manual verification

Node has no layout engine, no real browsers and no network stack to observe. These items are verified by a manual run and recorded in a manual-verification record (location and owner to be fixed by the orchestrator; Q-4). The automated rows above are proxies and are not proof of the NFR.

| NFR | Manual procedure | Automated proxy and its limit |
|-----|------------------|-------------------------------|
| NFR-2 (100 ms) | In Chrome DevTools Performance panel (or a `performance.now()` pair in the console), click with `999999.99` x `99999` and with invalid input; confirm click-to-paint at most 100 ms. | Synchronous handler test and exact `BigInt` work of two multiplications. No timing assertion is automated because wall-clock tests violate NFR-10 and are flaky. |
| NFR-4 (320 / 768 / 1280 px, 44 px button) | DevTools device toolbar at 320, 768 and 1280 CSS px with all six messages and the largest total visible: confirm no horizontal scrollbar, everything visible, button measured at least 44 x 44 px at 320 px. | Static CSS checks for `min-height`/`min-width`, the viewport meta and no fixed wide widths. These do not prove rendering. |
| NFR-8 (0 requests, 0 storage) | DevTools Network tab cleared after load, click Calculate Total several times: 0 new requests. Application tab: cookies, local storage, session storage empty. | Source-guard scan for forbidden APIs and external URLs; CSP `connect-src 'none'` enforces it in real browsers. |
| NFR-9 (browsers) | Run S-1 to S-6 through `npm start` in the latest 2 stable versions of Chrome, Edge, Firefox, Safari (desktop and iOS) and Chrome on Android. Confirm the page loads over `http://localhost` (and note that opening `index.html` from disk may not work, see R-2). | Node tests exercise the same modules. Only syntax and APIs known to be in all target versions are used (ES modules, `BigInt`, `textContent`, `aria-*`). |
| NFR-3 (assistive technology) | With a screen reader (NVDA/VoiceOver) confirm each message is announced on click and read with its field. | Static check of `aria-describedby`/`aria-live` wiring only. |
| NFR-1 (visual simplicity) | Visual check that the page shows only the allowed controls. | Static element counts. |

### 9.3 Coverage rule

Every FR and NFR in section 12 has at least one automated test or an explicit manual procedure above. Each fixed defect gets a regression test named with the requirement id.

## 10. Project Structure

```text
.
├── index.html                    # markup, ids, labels, CSP meta, viewport meta
├── package.json                  # "type": "module", engines node >=20, scripts: test, start; no dependencies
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
│   └── dev-server.js             # npm start: static server on 127.0.0.1
├── tests/
│   ├── input-validator.test.js
│   ├── money-formatter.test.js
│   ├── bill-calculator.test.js
│   ├── bill-form-controller.test.js
│   ├── app.test.js
│   ├── static-guards.test.js
│   ├── dev-server.test.js
│   ├── helpers/
│   │   └── fake-elements.js      # minimal fake input/output/button, strict about writes
│   └── fixtures/
│       ├── validation-cases.json
│       └── hostile-inputs.json
└── docs/                         # pipeline artifacts (requirements, architecture, plan, reviews, traceability)
```

`package.json` scripts: `"test": "node --test"` (discovers `*.test.js` under `tests/`; the helper and fixtures are not matched) and `"start": "node scripts/dev-server.js"`.

## 11. Risks & Open Questions

| ID | Risk | Impact | Mitigation / decision |
|----|------|--------|-----------------------|
| R-1 | Node-only tests cannot prove real layout, speed, browser behaviour, assistive-technology output, or real network and storage use (NFR-2, NFR-3, NFR-4, NFR-8, NFR-9). | A browser-specific defect could pass `npm test`. | Section 9.2 manual matrix is a required part of verification. Static guards, CSP and structural tests reduce but do not remove the gap. Stated openly; not claimed as covered by Node. |
| R-2 | Opening `index.html` by double-click (`file://`) fails in Chrome and Edge because module scripts are blocked, and behaves differently in Firefox and Safari. | Users who expect a standalone file see a blank, inert page. | `npm start` or any static host. README states this. If the human needs double-click use, switch to option 6(c) (bundle into a classic script) at the cost of a build step (Q-1). |
| R-3 | Mobile keyboards in comma-decimal locales may offer only a comma, which is rejected with MSG-3 (A-4, OI-7). | Poor experience on Chrome Android and iOS in some locales; NFR-9 scenarios still pass with a period. | Accepted for this version; flagged for the product owner via OI-7. |
| R-4 | `BigInt` is required. | Browsers older than the NFR-9 window will fail at load. | Within the stated browser policy (A-7). |
| R-5 | The hand-written fake elements can drift from real DOM behaviour. | A real-browser difference in `textContent` or `setAttribute` use goes unnoticed. | The controller uses only five members, the fake is strict about unexpected writes, and the manual matrix runs the real page. |
| R-6 | Pathological pasted input (megabytes). | Slow handler. | Leading-zero strip and digit-count pre-check keep cost linear; unit test with a 100,000-character value. Beyond that the browser itself is slow to hold the text; not mitigated further. |
| R-7 | No `<form>`: pressing Enter in a field does nothing. | Possible user surprise. | Matches FR-4 (click-only) and OI-3 (not required). A `<form>` with a submit button would give Enter for free if the owner decides yes (Q-2). |
| R-8 | After a failed click, keyboard focus stays on the button; a screen-reader user depends on the live region. | Messages may be missed by assistive technology in some browser and reader combinations. | `aria-live="polite"` plus `aria-describedby`; manual screen-reader check in 9.2. Moving focus to the first invalid field is not designed in (not required). |
| R-9 | JavaScript disabled: page shows empty message and result areas and an inert button. | Out of scope per requirements section 7. | None. |

Open questions (non-blocking; defaults applied):

| ID | Question | Default applied |
|----|----------|-----------------|
| Q-1 | Must the page work by double-clicking `index.html` with no server? | No. Served over `http://localhost` via `npm start` or any static host. |
| Q-2 | Should Enter inside a field trigger the calculation (requirements OI-3)? | No; no `<form>` element. |
| Q-3 | Is a CSP meta tag acceptable if the page is later embedded in a host application with its own policy? | Yes; it is a stand-alone page. |
| Q-4 | Where should the manual verification record for NFR-2, NFR-3, NFR-4, NFR-8 and NFR-9 live, and who owns it? | A file under `docs/`, owner to be assigned by the orchestrator in the verification stage. |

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
| FR-11 | `bill-calculator.js` (BigInt cents multiplication), `input-validator.js` (text to cents), `money-formatter.js` |
| FR-12 | `bill-form-controller.js` (synchronous render of the total) |
| FR-13 | `bill-calculator.js` (validate both fields), `bill-form-controller.js` (message next to each field), `index.html` (message elements beside fields) |
| FR-14 | `bill-calculator.js` (no total on failure), `bill-form-controller.js` (clears earlier total) |
| FR-15 | `bill-form-controller.js` (clear before evaluate) |
| FR-16 | `bill-form-controller.js` (recompute from current values on each click, replace total) |
| FR-17 | `input-validator.js` (trim) |
| NFR-1 | `index.html`, `src/styles.css` |
| NFR-2 | `bill-form-controller.js` (single synchronous handler), `bill-calculator.js` (two `BigInt` operations); verified manually (section 9.2) |
| NFR-3 | `billing-constants.js` (message wording and length), `index.html` and `bill-form-controller.js` (`aria-describedby`, `aria-invalid`, `aria-live`) |
| NFR-4 | `index.html` (viewport meta), `src/styles.css`; verified manually (section 9.2) |
| NFR-5 | `money-formatter.js`, `index.html` ("Total" label) |
| NFR-6 | `input-validator.js` and `bill-calculator.js` (total functions), `bill-form-controller.js` (stateless handler), `app.js` (fail-fast startup) |
| NFR-7 | `bill-form-controller.js` (`textContent` of fixed texts only), `index.html` (CSP, no inline script), `tests/static-guards.test.js` |
| NFR-8 | all `src/` modules (no network or storage APIs), `index.html` (CSP `connect-src 'none'`), `scripts/dev-server.js` (localhost only), `tests/static-guards.test.js`; verified manually (section 9.2) |
| NFR-9 | `main.js` and ES modules with `BigInt` (feature set within target browsers), `scripts/dev-server.js` (serving for manual runs); verified manually (section 9.2) |
| NFR-10 | `tests/` suite (offline, deterministic, zero dependencies), DOM-free modules |

No requirement is left without a component. NFR-2, NFR-4, NFR-8 and NFR-9 are designed for but only partly automatable; the gap is explained in sections 9.2 and 11.

## 13. Revision History

| Version | Date | Change | Trigger (review finding / human request) |
|---------|------|--------|------------------------------------------|
| 1 | 2026-12-01 | Initial architecture. | Stage 2 brief (attempt 1) from `docs/requirements.md` v1 |
