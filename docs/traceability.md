# Traceability Matrix — Calculate Total Bill

Based on: docs/requirements.md v2, docs/architecture.md v2, docs/impl-plan.md v1   Version: 5   Status: Approved

Rebuilt from the current artifacts by docs-sync. Present artifacts: `docs/requirements.md` (v2), `docs/architecture.md` (component column copied from its section 12, the single source of coverage in v2), `docs/design-review.md` (gate G3 decisions AD-5 to AD-8 recorded), `docs/impl-plan.md` (v1, Draft; plan task column copied from its section 7). Not yet present: `docs/manual-verification.md` (planned as T-33, completed by the human reviewer in T-36), code, tests. A cell reads `Not Found` when the linked artifact does not exist yet.

## 1. Functional requirements

| Requirement ID | Architecture component | Plan task(s) | Code file(s) | Test(s) | Status |
|----------------|------------------------|--------------|--------------|---------|--------|
| FR-1 | `index.html` (labelled input), `app.js` (id lookup) | T-14, T-19, T-21, T-22, T-29, T-34 | Not Found | Not Found | Planned; no code or test yet |
| FR-2 | `index.html` (labelled input), `app.js` | T-14, T-19, T-21, T-22, T-29, T-34 | Not Found | Not Found | Planned; no code or test yet |
| FR-3 | `index.html` (button), `app.js`, `bill-form-controller.js` (click listener) | T-14, T-16, T-17, T-19, T-21, T-22, T-29, T-34 | Not Found | Not Found | Planned; no code or test yet |
| FR-4 | `bill-form-controller.js`, `bill-calculator.js`, `app.js`, `main.js` | T-12, T-13, T-16, T-17, T-19, T-20, T-21, T-22, T-34 | Not Found | Not Found | Planned; no code or test yet |
| FR-5 | `input-validator.js` (`validatePrice`), `billing-constants.js` (MSG-1) | T-03, T-04, T-10, T-11, T-22, T-23, T-34 | Not Found | Not Found | Planned; no code or test yet |
| FR-6 | `input-validator.js` (`validateQuantity`), `billing-constants.js` (MSG-2) | T-03, T-04, T-10, T-11, T-22, T-23, T-34 | Not Found | Not Found | Planned; no code or test yet |
| FR-7 | `input-validator.js`, `billing-constants.js` (MSG-3) | T-03, T-04, T-10, T-11, T-22, T-23, T-34 | Not Found | Not Found | Planned; no code or test yet |
| FR-8 | `input-validator.js`, `billing-constants.js` (`MAX_PRICE_CENTS`, MSG-4) | T-03, T-04, T-10, T-11, T-23, T-34 | Not Found | Not Found | Planned; no code or test yet |
| FR-9 | `input-validator.js`, `billing-constants.js` (MSG-5) | T-03, T-04, T-10, T-11, T-22, T-23, T-34 | Not Found | Not Found | Planned; no code or test yet |
| FR-10 | `input-validator.js`, `billing-constants.js` (`MAX_QUANTITY`, MSG-6) | T-03, T-04, T-10, T-11, T-23, T-34 | Not Found | Not Found | Planned; no code or test yet |
| FR-11 | `bill-calculator.js` (BigInt cents multiplication), `input-validator.js` (text to cents), `money-formatter.js`, `billing-constants.js` (`CENTS_PER_UNIT`) | T-03, T-08, T-09, T-10, T-12, T-13, T-34 | Not Found | Not Found | Planned; no code or test yet |
| FR-12 | `bill-form-controller.js` (synchronous render of the total) | T-16, T-18, T-22, T-34 | Not Found | Not Found | Planned; no code or test yet |
| FR-13 | `bill-calculator.js` (validate both fields), `bill-form-controller.js` (message next to each field), `billing-constants.js` (MSG-1 to MSG-6 texts), `index.html` (message elements beside fields) | T-03, T-12, T-13, T-14, T-16, T-17, T-22, T-34 | Not Found | Not Found | Planned; no code or test yet |
| FR-14 | `bill-calculator.js` (no total on failure), `bill-form-controller.js` (clears earlier total) | T-12, T-13, T-16, T-17, T-22, T-34 | Not Found | Not Found | Planned; no code or test yet |
| FR-15 | `bill-form-controller.js` (clear before evaluate) | T-16, T-17, T-34 | Not Found | Not Found | Planned; no code or test yet |
| FR-16 | `bill-form-controller.js` (recompute from current values on each click, replace total) | T-16, T-17, T-22, T-34 | Not Found | Not Found | Planned; no code or test yet |
| FR-17 | `input-validator.js` (trim) | T-04, T-10, T-11, T-13, T-23, T-34 | Not Found | Not Found | Planned; no code or test yet |

## 2. Non-functional requirements

| Requirement ID | Architecture component | Plan task(s) | Code file(s) | Test(s) | Status |
|----------------|------------------------|--------------|--------------|---------|--------|
| NFR-1 | `index.html`, `src/styles.css` | T-14, T-15, T-29, T-33, T-36 (manual part done by the human) | Not Found | Not Found | Planned; no code or test yet; manual part pending the human (T-36) |
| NFR-2 | `bill-form-controller.js` (single synchronous handler), `bill-calculator.js` (two `BigInt` operations); verified manually (architecture section 9.2) | T-16, T-18 (automated proxy only), T-33, T-36 (manual) | Not Found | Not Found | Planned; no code or test yet; manual part pending the human (T-36) |
| NFR-3 | `billing-constants.js` (message wording and length), `index.html` and `bill-form-controller.js` (`aria-describedby`, `aria-invalid`, `aria-live`) | T-03, T-07, T-14, T-16, T-17, T-28, T-29, T-33, T-36 (manual) | Not Found | Not Found | Planned; no code or test yet; manual part pending the human (T-36) |
| NFR-4 | `index.html` (viewport meta), `src/styles.css`; verified manually (architecture section 9.2) | T-14, T-15, T-29, T-30, T-33, T-36 (manual) | Not Found | Not Found | Planned; no code or test yet; manual part pending the human (T-36) |
| NFR-5 | `money-formatter.js`, `bill-calculator.js` (formats the total), `index.html` ("Total" label) | T-08, T-09, T-12, T-13, T-14, T-29 | Not Found | Not Found | Planned; no code or test yet |
| NFR-6 | `input-validator.js` and `bill-calculator.js` (total functions), `bill-form-controller.js` (stateless handler), `app.js` (fail-fast startup), `main.js` (starts the page) | T-05, T-10, T-11, T-12, T-16, T-18, T-19, T-20, T-21, T-22, T-23 | Not Found | Not Found | Planned; no code or test yet |
| NFR-7 | `input-validator.js` (allow-list grammar), `bill-form-controller.js` (`textContent` of fixed texts only), `index.html` (CSP, no inline script, no `style=`), `tests/static-guards.test.js` | T-05, T-06, T-07, T-10, T-14, T-16, T-18, T-27, T-28, T-29, T-32 | Not Found | Not Found | Planned; no code or test yet |
| NFR-8 | all `src/` modules (no network or storage APIs), `index.html` (CSP `connect-src 'none'`), `tests/static-guards.test.js`; verified manually (architecture section 9.2) | T-01, T-02, T-14, T-24, T-25, T-26, T-27, T-28, T-29, T-32, T-33, T-35, T-36 (manual) | Not Found | Not Found | Planned; no code or test yet; manual part pending the human (T-36) |
| NFR-9 | `main.js` and ES modules with `BigInt` (feature set within target browsers); `scripts/dev-server.js` is a developer convenience that only makes manual runs possible, and no requirement depends on it; verified manually (architecture section 9.2) against the minimum browser matrix (one Chromium browser, Firefox, Safari if available, plus 320/768/1280 px emulation), served over http(s), `file://` unsupported (requirements v2 NFR-9, A-7; DR-3 resolved by the human at G3, AD-5 to AD-7) | T-20, T-24, T-25, T-26, T-31, T-33, T-36 (manual) | Not Found | Not Found | Planned; no code or test yet; manual record `docs/manual-verification.md` Not Found (template planned in T-33, human to complete in T-36) |
| NFR-10 | `tests/` suite (offline, deterministic, zero dependencies), DOM-free modules | T-01, T-02, T-06, T-07, T-27, T-31, T-34, T-35, T-37 | Not Found | Not Found | Planned; no code or test yet |

## 3. Story scenarios

Scenario-to-requirement mapping is from docs/requirements.md section 3.1. Architecture section 9.1 plans one named test per scenario in `tests/app.test.js`; the plan names the tests in `docs/impl-plan.md` T-22 (S-6 is also checked in T-17). No test exists yet.

| Story scenario | Requirements | Plan task(s) | Test(s) | Status |
|----------------|--------------|--------------|---------|--------|
| S-1 (successful calculation) | FR-4, FR-11, FR-12 | T-22 (`s1_calculates_300_00`) | Not Found | Planned; no test yet |
| S-2 (empty price) | FR-5, FR-13, FR-14 | T-22 (`s2_empty_price_shows_msg1_no_total`) | Not Found | Planned; no test yet |
| S-3 (empty quantity) | FR-6, FR-13, FR-14 | T-22 (`s3_empty_quantity_shows_msg2_no_total`) | Not Found | Planned; no test yet |
| S-4a (negative price) | FR-7, FR-13, FR-14 | T-22 (`s4a_negative_price_shows_msg3`) | Not Found | Planned; no test yet |
| S-4b (negative quantity) | FR-9, FR-13, FR-14 | T-22 (`s4b_negative_quantity_shows_msg5`) | Not Found | Planned; no test yet |
| S-5 (decimal quantity) | FR-9, FR-13, FR-14 | T-22 (`s5_decimal_quantity_shows_msg5`) | Not Found | Planned; no test yet |
| S-6 (recalculate) | FR-15, FR-16 | T-17, T-22 (`s6_recalculate_replaces_total`) | Not Found | Planned; no test yet |
