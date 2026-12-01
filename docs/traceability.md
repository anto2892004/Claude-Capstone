# Traceability Matrix — Calculate Total Bill

Based on: docs/requirements.md v2, docs/architecture.md v2   Version: 3   Status: Draft

Rebuilt from the current artifacts by docs-sync. Present artifacts: `docs/requirements.md` (v2), `docs/architecture.md` (component column copied from its section 12, the single source of coverage in v2), `docs/design-review.md` (gate G3 decisions AD-5 to AD-8 recorded). Not yet present: `docs/impl-plan.md`, `docs/manual-verification.md` (completed by the human reviewer later), code, tests. A cell reads `Not Found` when the linked artifact does not exist yet.

## 1. Functional requirements

| Requirement ID | Architecture component | Plan task(s) | Code file(s) | Test(s) | Status |
|----------------|------------------------|--------------|--------------|---------|--------|
| FR-1 | `index.html` (labelled input), `app.js` (id lookup) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| FR-2 | `index.html` (labelled input), `app.js` | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| FR-3 | `index.html` (button), `app.js`, `bill-form-controller.js` (click listener) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| FR-4 | `bill-form-controller.js`, `bill-calculator.js`, `app.js`, `main.js` | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| FR-5 | `input-validator.js` (`validatePrice`), `billing-constants.js` (MSG-1) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| FR-6 | `input-validator.js` (`validateQuantity`), `billing-constants.js` (MSG-2) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| FR-7 | `input-validator.js`, `billing-constants.js` (MSG-3) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| FR-8 | `input-validator.js`, `billing-constants.js` (`MAX_PRICE_CENTS`, MSG-4) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| FR-9 | `input-validator.js`, `billing-constants.js` (MSG-5) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| FR-10 | `input-validator.js`, `billing-constants.js` (`MAX_QUANTITY`, MSG-6) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| FR-11 | `bill-calculator.js` (BigInt cents multiplication), `input-validator.js` (text to cents), `money-formatter.js`, `billing-constants.js` (`CENTS_PER_UNIT`) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| FR-12 | `bill-form-controller.js` (synchronous render of the total) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| FR-13 | `bill-calculator.js` (validate both fields), `bill-form-controller.js` (message next to each field), `billing-constants.js` (MSG-1 to MSG-6 texts), `index.html` (message elements beside fields) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| FR-14 | `bill-calculator.js` (no total on failure), `bill-form-controller.js` (clears earlier total) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| FR-15 | `bill-form-controller.js` (clear before evaluate) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| FR-16 | `bill-form-controller.js` (recompute from current values on each click, replace total) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| FR-17 | `input-validator.js` (trim) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |

## 2. Non-functional requirements

| Requirement ID | Architecture component | Plan task(s) | Code file(s) | Test(s) | Status |
|----------------|------------------------|--------------|--------------|---------|--------|
| NFR-1 | `index.html`, `src/styles.css` | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| NFR-2 | `bill-form-controller.js` (single synchronous handler), `bill-calculator.js` (two `BigInt` operations); verified manually (architecture section 9.2) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| NFR-3 | `billing-constants.js` (message wording and length), `index.html` and `bill-form-controller.js` (`aria-describedby`, `aria-invalid`, `aria-live`) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| NFR-4 | `index.html` (viewport meta), `src/styles.css`; verified manually (architecture section 9.2) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| NFR-5 | `money-formatter.js`, `bill-calculator.js` (formats the total), `index.html` ("Total" label) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| NFR-6 | `input-validator.js` and `bill-calculator.js` (total functions), `bill-form-controller.js` (stateless handler), `app.js` (fail-fast startup), `main.js` (starts the page) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| NFR-7 | `input-validator.js` (allow-list grammar), `bill-form-controller.js` (`textContent` of fixed texts only), `index.html` (CSP, no inline script, no `style=`), `tests/static-guards.test.js` | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| NFR-8 | all `src/` modules (no network or storage APIs), `index.html` (CSP `connect-src 'none'`), `tests/static-guards.test.js`; verified manually (architecture section 9.2) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |
| NFR-9 | `main.js` and ES modules with `BigInt` (feature set within target browsers); `scripts/dev-server.js` is a developer convenience that only makes manual runs possible, and no requirement depends on it; verified manually (architecture section 9.2) against the minimum browser matrix (one Chromium browser, Firefox, Safari if available, plus 320/768/1280 px emulation), served over http(s), `file://` unsupported (requirements v2 NFR-9, A-7; DR-3 resolved by the human at G3, AD-5 to AD-7) | Not Found | Not Found | Not Found | Designed; no plan, code or test yet; manual record `docs/manual-verification.md` Not Found (human to complete) |
| NFR-10 | `tests/` suite (offline, deterministic, zero dependencies), DOM-free modules | Not Found | Not Found | Not Found | Designed; no plan, code or test yet |

## 3. Story scenarios

Scenario-to-requirement mapping is from docs/requirements.md section 3.1. Each scenario needs a test ID later in the pipeline; S-4 needs two (S-4a, S-4b). Architecture section 9.1 plans one named test per scenario in `tests/app.test.js`; no test exists yet.

| Story scenario | Requirements | Test(s) | Status |
|----------------|--------------|---------|--------|
| S-1 (successful calculation) | FR-4, FR-11, FR-12 | Not Found | Specified; no test yet |
| S-2 (empty price) | FR-5, FR-13, FR-14 | Not Found | Specified; no test yet |
| S-3 (empty quantity) | FR-6, FR-13, FR-14 | Not Found | Specified; no test yet |
| S-4a (negative price) | FR-7, FR-13, FR-14 | Not Found | Specified; no test yet |
| S-4b (negative quantity) | FR-9, FR-13, FR-14 | Not Found | Specified; no test yet |
| S-5 (decimal quantity) | FR-9, FR-13, FR-14 | Not Found | Specified; no test yet |
| S-6 (recalculate) | FR-15, FR-16 | Not Found | Specified; no test yet |
