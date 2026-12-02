# Code Review — Calculate Total Bill

Based on: docs/requirements.md v2, docs/architecture.md v2, docs/impl-plan.md v1, docs/design-review.md   Version: 1   Status: Draft

Scope: branch `feature/calculate-total-bill` vs `main` (`git diff main...HEAD`, 33 files, 4 implementation commits: P0 foundation, P1 core, P2 hardening, P3 docs). Every file under `index.html`, `src/`, `scripts/`, `tests/`, `package.json`, `package-lock.json`, `README.md`, `CHANGELOG.md` was read in full.   Reviewer: code-reviewer   Round: 1 (attempt 1)   Date: 2026-12-02

## Commands run (read-only)

| Command | Result |
|---------|--------|
| `git branch --show-current` | `feature/calculate-total-bill` |
| `node --version` / `npm --version` | `v24.22.1` / `11.19.1`. Not Found: a Node 20 runtime, so the `engines` floor (`>=20`) was not exercised. |
| `npm test` (runs `node --test`) | `tests 279`, `suites 33`, `pass 279`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`, `duration_ms 289`. Matches the orchestrator's figure. |
| `npm audit` | `found 0 vulnerabilities` |
| Linter / type checker | Not Found: no linter or type-checker config or dependency exists in the repo (no dependencies by design). |
| Read-only Node probes (scratch files outside the repo) | Validator, calculator, formatter and dev-server behaviour at the edges; results are quoted in the findings below. |
| Real-socket run of `main(['--port', ...])` on a high port, then closed | Bound to `127.0.0.1` only; statuses and headers as listed under area 11. |
| CLI runs of `node scripts/dev-server.js` with bad arguments | Exit code 1 and one fixed line for `--port=0`, `--port=`, `--port 1e3`, `--port -5`, `--port=abc`, `--port` (no value), `--port 80 --port 81` and `--foo`. Exit code 1 with `The server could not start.` when the port is already in use. |
| `git diff --name-only` | Lists only `.sdlc/retry-log.md` and `.sdlc/state.md` (orchestrator-owned, modified before this review began). This review added `docs/code-review.md` only. |

Housekeeping: for one probe I made a directory junction in the OS temp folder and removed it again with `rmdir` (the repo was not touched). Nothing else was created outside `docs/code-review.md`.

## Checklist Result

| # | Area | Result | Notes (file:line) |
|---|------|--------|-------------------|
| 1 | Functional correctness | Pass with notes | Validator, formatter, calculator and controller are correct at every edge I probed (see "Edge probes"). One dev-server robustness defect: CR-1 (`scripts/dev-server.js:166-172`). |
| 2 | Requirement compliance | Pass with notes | All 17 FR, MSG-1 to MSG-6 and S-1 to S-6 are implemented with the exact texts and limits (`src/billing-constants.js:1-14`). Nothing is built that no requirement asks for, except the dev server, which architecture AD-5 approved. Test naming issue: CR-6. |
| 3 | JS naming conventions | Pass | camelCase functions, PascalCase `BillFormController` (`src/bill-form-controller.js:7`), UPPER_SNAKE constants, kebab-case files, no `var`. Intent-revealing names (`stripLeadingZeros`, `toCents`, `decodeOnce`). No issues found. |
| 4 | SOLID | Pass | Single-purpose modules; the controller receives its six elements (`src/bill-form-controller.js:8`), `startApp` receives `document` (`src/app.js:21`), `createRequestHandler` receives `readFile` (`scripts/dev-server.js:105`). The strict fake keeps the DOM contract (LSP). No issues found. |
| 5 | DRY and KISS | Pass with notes | The decimal-place rule is defined in three places: CR-5. Messages and limits each have one definition (`src/billing-constants.js`). |
| 6 | Design patterns | Pass | Result objects `{ ok, value or message }`, dependency injection and a composition root, as in architecture sections 3 and 6. No pattern-for-pattern's-sake. No issues found. |
| 7 | Readability and maintainability | Pass with notes | Functions are short (largest: `validatePrice`, 20 lines), no dead or commented-out code, comments explain why (`src/main.js`, `scripts/dev-server.js:165`, `tests/static-guards.test.js:66`). Invisible NBSP characters in test source: CR-7. |
| 8 | Duplicate code | Pass | `validatePrice` and `validateQuantity` are parallel but differ in grammar, units and messages; extracting more would add indirection. `tests/app.test.js` and `tests/bill-form-controller.test.js` overlap on S-1 to S-6 by design (one through `startApp`, one through the controller). No issues found. |
| 9 | Error and exception handling | Pass with notes | Validator never throws for any string; `TypeError` only for non-string (programmer error, `src/input-validator.js:28-32`). Dev server returns fixed texts with no path or stack (`scripts/dev-server.js:20-25`). Catch-all read error handling: CR-11. |
| 10 | Input validation | Pass | Grammar after `trim()`, then digit-count pre-check, then exact BigInt comparison (`src/input-validator.js:54-66`, `:76-87`). Type, content, range and size are all handled; `--port` is validated (`scripts/dev-server.js:73-82`). No issues found. |
| 11 | Security vulnerabilities | Pass | `textContent` only (`src/bill-form-controller.js:26,45`), no echo of entered text, CSP meta first in head with the architecture's exact policy (`index.html:5`), no inline script or style, dev server is allow-listed and localhost-only. No issues found; see "Security probes". |
| 12 | Performance | Pass | 5,000,000-character price, quantity and whitespace-padded inputs validate in 14 ms in total (probe), so the pre-check keeps cost linear (NFR-2 is manual). No issues found. |
| 13 | Regression risks | Pass | Greenfield feature; no earlier behaviour or export changed. The only edit to approved text (FR-11 boundary total) is recorded in `docs/requirements.md:7` and matches the code. Exported names match architecture except the extra `main` export (CR-8). |
| 14 | Test coverage | Pass with notes | 279 tests, 0 skipped or todo, requirement ids in test names, specific values asserted, no network, clock or random use. Gaps and weak assertions: CR-2, CR-3, CR-4, CR-9, CR-10. |
| 15 | Dependency and configuration safety | Pass | `package.json:2-11` is private, `type: module`, `engines >=20`, two scripts, no dependencies; `package-lock.json` lists the root only; `npm audit` reports 0; `.gitignore` covers `.env`, `.env.*` with `!.env.example`; `.env.example` has placeholders only. No secret and no absolute local path in any tracked non-`.claude/` file (regex scan for drive-letter, `/Users/`, `/home/`, `ghp_`, `AKIA`, `-----BEGIN`, user name found none). |

## Findings

| ID | Severity | Area | File:line | Finding | Recommendation | Status |
|----|----------|------|-----------|---------|----------------|--------|
| CR-1 | Minor | 1 Functional correctness, 9 Error handling | scripts/dev-server.js:166-172 | `isEntryScript` compares `pathToFileURL(process.argv[1]).href` with `import.meta.url`. Node sets `import.meta.url` from the real path but `argv[1]` keeps the path as given. I ran the file through a directory junction (`node <junction>/scripts/dev-server.js --port=38931`) and as `node scripts/dev-server` (no extension): both exit with code 0, print nothing and start no server. `npm start` from a junction or symlinked folder on Windows could do the same silently. A lowercase drive letter and the normal path work. | Compare real paths: `realpathSync(process.argv[1])` (with an `.js` fallback or `fileURLToPath` of both sides) against `fileURLToPath(import.meta.url)`. Wrap `realpathSync` so a missing argument cannot throw. Add a test that spawns the file by a non-canonical path and asserts a URL line, or at least asserts the silent-exit case is gone. | Open |
| CR-2 | Minor | 14 Test coverage | scripts/dev-server.js:132-163; tests/dev-server.test.js:108-130 | `main`, `readPortArgument` and `failStart` have no test. Untested: the `--port` argument shapes (`--port 80`, `--port=80`, `--port` with no value, repeated flags, unknown flag), the non-zero exit code, and the `127.0.0.1` bind. `docs/architecture.md:239` says bad ports "give a clear error and a non-zero exit code", but only `parsePort` throwing is asserted. I checked all of these by hand (exit 1 and a fixed one-line message each time; bind address `127.0.0.1`), so behaviour is correct today. | Add tests that call `main(['--port=0'])` and assert it returns `null`, writes the fixed line and sets `process.exitCode` to 1 (restore it afterwards); add one test with a fake `listen` or a real server on port 1 to 65535 chosen by the OS that asserts `server.address().address === '127.0.0.1'`. Alternatively spawn a child process with `node:child_process` for the invalid-port cases (no network). | Open |
| CR-3 | Minor | 14 Test coverage | tests/static-guards.test.js:446-453 | The CSP test asserts only `script-src 'self'`, `connect-src 'none'`, and no `unsafe-eval` or `unsafe-inline`. A policy with `default-src *` in place of `default-src 'none'` still passes: I evaluated the same checks on `default-src *; script-src 'self'; style-src 'self'; connect-src 'none'` and they returned true, true, no `unsafe-eval`, no `unsafe-inline`. `style-src 'self'`, `base-uri 'none'` and `form-action 'none'` (all present in `index.html:5`) are not asserted either. | Also assert `default-src 'none'`, `style-src 'self'`, `base-uri 'none'` and `form-action 'none'`, or compare the sorted directive list to the architecture's exact policy (section 3, decision 9). | Open |
| CR-4 | Minor | 14 Test coverage | tests/static-guards.test.js:374-379, 392-409 | Three requirement clauses are not asserted by any test: FR-3 "enabled" (no check that the button has no `disabled` attribute); NFR-1 "1 result area" (only `byId('total-value')` is looked up, the `<output>` count is not asserted, while inputs and buttons are counted); NFR-3 "shown next to its field" (only that the `aria-describedby` target exists, not that it sits next to its input). The current markup satisfies all three (`index.html:15-32`). | Add: button has no `disabled` attribute; exactly one `output` tag; the tag that follows each input in the extracted list is its `aria-describedby` target. Keep the lint-level wording. | Open |
| CR-5 | Minor | 5 DRY | src/input-validator.js:15,18; src/money-formatter.js:1-2; src/billing-constants.js:3 | The "2 decimal places" rule has three independent definitions: the literal `{1,2}` in `PRICE_GRAMMAR` next to `FRACTION_DIGITS = 2` (same file, lines 15 and 18); a second `FRACTION_DIGITS = 2` and `FRACTION_DIVISOR = 10n ** BigInt(2)` in the formatter; and `CENTS_PER_UNIT = 100n` in the constants. They agree today, but nothing links them, and `js-implementation` section 4 requires one definition for a shared rule. | Export `FRACTION_DIGITS` from `billing-constants.js`, derive `CENTS_PER_UNIT` from it, import it in both modules, and build the grammar with it (or keep `{1,2}` and add a one-line why-comment tying it to the constant). | Open |
| CR-6 | Minor | 2 Requirement compliance, 14 Test coverage | tests/dev-server.test.js:25-240 (names `nfr8_*`, `nfr9_*`); docs/impl-plan.md:38-40 | The dev-server tests are named `nfr8_...` and plan T-24 to T-26 list NFR-8 under Covers. NFR-8 (`docs/requirements.md:217`) is about the page not sending or storing entered values; the dev server's traversal and port rules are the repository security rule, not NFR-8. A reader tracing NFR-8 sees about 40 server tests that do not test it, which overstates NFR-8 coverage. | Rename those tests to `sec_`/`nfr9_` (the server only makes NFR-9 manual runs possible) and drop NFR-8 from T-24 to T-26 and from the matching `docs/traceability.md` row. Names only; no behaviour change. | Open |
| CR-7 | Minor | 7 Readability, 14 Test coverage | tests/input-validator.test.js:132,136 | The NBSP tests contain literal U+00A0 characters (bytes `C2 A0`, confirmed with `od`) inside `' 100 '` and `' 1.50 '`. They look like plain spaces in an editor or diff; if a formatter or editor normalises them to U+0020 the tests still pass but no longer test NBSP. Plan T-23 (`docs/impl-plan.md:37`) specified the escape `"\u00a0100\u00a0"`. | Write `'\u00a0100\u00a0'` and `'\u00a01.50\u00a0'`. | Open |
| CR-8 | Suggestion | 7 Maintainability, 13 Regression | docs/architecture.md:100,239; docs/impl-plan.md:38; scripts/dev-server.js:1-3,151 | Docs and code differ slightly. Architecture section 4 says the server "Exports `resolveRequestPath` for tests" and section 9.1 names four exports; the code exports five (`resolveRequestPath`, `parsePort`, `formatListenUrl`, `createRequestHandler`, `main`). Plan T-24 says it uses `node:path`; the code imports only `node:http`, `node:fs` and `node:url`. No behaviour impact. | Update the three doc lines in the next docs-sync, or note them in the PR. | Open |
| CR-9 | Suggestion | 14 Test coverage | tests/bill-form-controller.test.js:174,225; tests/static-guards.test.js:25 | (a) `assert.ok(hostileInputs.length >= 6)` runs in the `describe` body, so a failure would abort test collection instead of reporting a failing test. (b) `\|\| name === 'calculateButton'` on line 225 is redundant: `addEventListener` is recorded on the button too. (c) The guard entry named `string timers` bans every `setTimeout` and `setInterval` call, not only string arguments. | Move (a) into its own `test`; drop the `\|\|` in (b); rename (c) to `timers`. | Open |
| CR-10 | Suggestion | 14 Test coverage | tests/money-formatter.test.js:15 | One formatter case keeps `9899999900001n` giving `98,999,999,000.01`, the figure that `docs/requirements.md:7` records as an arithmetic error for 999999.99 x 99999. The case is a valid formatting check (the code is right), but it can read as a stale expected value. | Add a short comment, or replace it with another value with the same digit pattern. | Open |
| CR-11 | Suggestion | 9 Error handling | scripts/dev-server.js:117-123 | The read `catch {}` turns every failure (missing file, permission, directory, handle limit) into the same 404 with nothing logged, so a developer cannot tell a missing file from a permissions problem. The handler is `async` with no outer catch; a throw from `writeHead` or `end` would become an unhandled rejection and stop the process. Both are unlikely with constant headers and a Buffer body. | Optionally print a fixed one-line `console.error` for non-`ENOENT` read failures (no path or error text). | Open |

Counts: Blocker 0, Major 0, Minor 7, Suggestion 4.

## Edge probes (areas 1, 10, 12)

Run through the real modules with read-only Node one-liners. Expected values were recomputed independently, not taken from the docs.

| Input | Result | Expected | OK |
|-------|--------|----------|----|
| price `999999.99` / `0999999.99` / `000000999999.99` | ok, 99999999 cents | valid | yes |
| price `1000000` / `1000000.00` | MSG-4 | over limit | yes |
| price `999999.991` | MSG-3 (3 decimals fail the grammar first) | FR-7 | yes |
| price `0.00`, `-0`, `.5`, `5.`, `1e3`, `+5`, full-width `１` | MSG-3 | FR-7 | yes |
| price `00000.01`, `0.1`, `5.00`, `999999.9` | 1, 10, 500, 99999990 cents | valid | yes |
| price with NBSP, BOM, `\n` or `\u2003` around `5` | accepted as 500 (JS `trim()` defines whitespace; documented by tests) | FR-17 | yes |
| quantity `99999` / `099999` | ok 99999 | valid | yes |
| quantity `100000` | MSG-6 | over limit | yes |
| quantity `0`, `1e2`, `2.0`, `-0` | MSG-5 | FR-9 | yes |
| `calculateBill('999999.99', '99999')` | `99,998,999,000.01` | 99999999 x 99999 = 9,999,899,900,001 cents = 99,998,999,000.01 | yes |
| `formatCents(0n)`, `formatCents(100000000000000n)` | `0.00`, `1,000,000,000,000.00` | grouping and padding | yes |
| 5,000,000-digit `9...9` price, 5,000,000 zeros + `1` quantity, 5,000,000 spaces + `1` price, 5,000,000 `1`s + `x` | 14 ms total | linear | yes |
| `validatePrice(undefined)`, `null`, `5`, `{}`, `[]` | `TypeError` (programmer error by design) | architecture section 6 | yes |

The controller always passes `input.value`, which is a string, so the `TypeError` path cannot be reached from the page.

## Security probes (area 11)

| Area | Probe | Result |
|------|-------|--------|
| Page | `grep` for `innerHTML`, `eval`, `insertAdjacentHTML`, inline handlers in `src/` and `index.html` | None. Only `textContent` writes (`src/bill-form-controller.js:26,34-36,45`). |
| Page | Hostile fixtures in both fields (`tests/fixtures/hostile-inputs.json`) | Fixed MSG-3 or MSG-5 shown; entered text appears in no element text or attribute (`tests/bill-form-controller.test.js:176-196`). |
| Page | CSP meta position and policy | After `<meta charset>` and before viewport, link and script; policy is exactly the one in architecture section 3 (`index.html:5`); no inline `style` or `on*`; only same-origin `src` and `href`. |
| Dev server | Resolver probes: `/../x`, `/%2e%2e/x`, `/%2E%2E/x`, `/%252e%252e/x`, `/src/../package.json`, `/src/%2e%2e%2fpackage.json`, `%5C`, `%00`, `::$DATA`, `C:/x`, `//evil/src/app.js`, `http://evil/src/app.js`, `*`, uppercase `/SRC/app.js`, `/src/APP.js`, `/src/app.JS`, `/INDEX.HTML`, trailing dot, trailing space, `;x`, `?x=../..` | All 404 (or the allowed file for `?x=../..`, because the query is dropped before matching). Only double-slash-free `/`, `/index.html` and `/src/<a-z and hyphen>.<js or css>` resolve. Single decode only: `%252e%252e` stays encoded and fails the regex. |
| Dev server | Windows device names `/src/nul.js`, `/src/aux.js`, `/src/prn.css`, `/src/con.js` on a live socket | 404, no hang. |
| Dev server | Live socket on `127.0.0.1` | `GET /` 200, `/src/main.js` 200, `/src/styles.css` 200, `/package.json` 404, `/%2e%2e/package.json` 404, `POST`, `HEAD` and `OPTIONS` 405 with `Allow: GET`. Every response carries `X-Content-Type-Options: nosniff` and `Cache-Control: no-store`. Error bodies are the fixed `Not found.`, `Bad request.` and `Method not allowed.` |
| Dev server | `--port` grammar `^[0-9]{1,5}$` then 1..65535 | `0`, `65536`, `99999`, `-1`, `1e3`, full-width `８０`, `1_0` and `80\n` rejected; `080` and `00080` accepted as 80 (harmless). Messages never echo the input. |
| Dev server | Import safety | Importing starts nothing (tests import it; the suite ends). Entry detection fault: CR-1. |
| Dev server | Host header | Not checked. The server serves only the project's own public source files on loopback, so DNS rebinding exposes nothing secret. Accepted; no finding. |
| Repository | Secrets and absolute paths in tracked files | None found outside `.claude/` (hook and validator scripts there contain pattern strings by design and are not part of this change). `.sdlc/` and `docs/` are clean. |

## Requirement → Code → Test Trace

Test names are in `tests/*.test.js`. "Guard" means `tests/static-guards.test.js` (lint-level only, per its header). NFR items marked "manual" are not claimed verified; `docs/manual-verification.md` is blank (every result cell is `Not Found`), as required.

| Requirement | Code | Test | Verdict |
|-------------|------|------|---------|
| FR-1 Price field with label | `index.html:16-17` | Guard `fr1_exactly_two_inputs_and_both_are_type_text`, `fr1_fr2_labels_item_price_and_item_quantity_point_at_distinct_input_ids`; `app.test.js` `fr1_fr2_fr3_ids_in_index_html_equal_the_element_ids_constant` | Covered |
| FR-2 Quantity field with label | `index.html:22-23` | Same as FR-1 | Covered |
| FR-3 One "Calculate Total" button, enabled | `index.html:27` | Guard `fr3_exactly_one_button_of_type_button_with_text_calculate_total`; controller `fr3_init_adds_exactly_one_click_listener_to_the_button_only` | Covered; "enabled" not asserted (CR-4) |
| FR-4 Calculate on click only | `src/bill-form-controller.js:18-31` | controller `fr4_success_shows_300_00_and_no_messages`, `fr16_no_total_is_shown_before_any_click`; `app.test.js` `s1_calculates_300_00` | Covered |
| FR-5 Empty price gives MSG-1 | `src/input-validator.js:51-53` | validator fixture rows `fr5_price_""`, `fr5_price_"   "`; `s2_empty_price_shows_msg1_no_total`; boundary `0` gives MSG-3 | Covered |
| FR-6 Empty quantity gives MSG-2 | `src/input-validator.js:73-75` | Fixture rows `fr6_quantity_...`; `s3_empty_quantity_shows_msg2_no_total` | Covered |
| FR-7 Price must be valid text and > 0 (MSG-3) | `src/input-validator.js:15,54-56,63-65` | Fixture rows for `0`, `0.00`, `-5`, `-0`, `abc`, `1e3`, `1,5`, `+5`, `.5`, `5.`, `5.123`, `1 000`, `0.01`, `5.12`; `s4a_negative_price_shows_msg3`; `fr7_nbsp_wrapped_price...`, `fr7_full_width_digits_price_gives_msg3` | Covered |
| FR-8 Price over 999,999.99 gives MSG-4 | `src/input-validator.js:59-61,66`; `src/billing-constants.js:1,5` | Fixture rows `999999.99` ok, `1000000`, 20 nines; `fr8_100000_nines_price_gives_msg4`; `fr8_msg4_number_equals_max_price_formatted_with_commas` | Covered |
| FR-9 Quantity must be a whole number > 0 (MSG-5) | `src/input-validator.js:16,76-78,84-86` | Fixture rows for `0`, `00`, `-3`, `2.5`, `2.0`, `abc`, `1e2`, `1,000`, `+3`, `007`; `s4b_...`, `s5_decimal_quantity_shows_msg5` | Covered |
| FR-10 Quantity over 99,999 gives MSG-6 | `src/input-validator.js:80-82,87`; `src/billing-constants.js:2,6` | Fixture rows `99999`, `100000`, 20 nines; `fr10_100000_nines_quantity_gives_msg6`; `fr10_msg6_number_equals_max_quantity_formatted_with_commas` | Covered |
| FR-11 Exact total, 2 decimals, no float error | `src/bill-calculator.js:13`; `src/money-formatter.js:16-21`; BigInt cents in `src/input-validator.js:42-45` | `bill-calculator.test.js` `fr11_*` (300.00, 59.97, 0.30, 99,998,999,000.01, 0.01, 15.00); `money-formatter.test.js` (exact 23-digit value) | Covered; recomputed max total independently |
| FR-12 Total shown in the same click | `src/bill-form-controller.js:26` | controller `nfr2_handler_updates_the_dom_before_click_returns_and_returns_no_promise`; `s1_calculates_300_00` | Covered; page-load "no total" is true in `index.html:31` but not asserted |
| FR-13 One message per invalid field, next to it | `src/bill-form-controller.js:29-30,41-47`; `index.html:18,24` | controller `fr13_both_invalid_...`, `fr13_only_price_invalid_...`, `fr13_only_quantity_invalid_...`; calculator `fr13_both_invalid_returns_two_errors_and_no_total` | Covered; adjacency not asserted (CR-4) |
| FR-14 No total on failure, remove old total | `src/bill-form-controller.js:23,33-39` | controller `fr14_failure_after_success_removes_the_old_total`, `fr14_field_values_are_never_cleared_on_failure_or_success` | Covered |
| FR-15 Clear previous messages first | `src/bill-form-controller.js:23` (clear before evaluate and render) | controller `fr15_two_identical_failing_clicks_show_each_message_once`, `fr15_messages_are_cleared_by_a_later_valid_click` | Covered |
| FR-16 Recalculate on each click; no change without a click | `src/bill-form-controller.js:22-31` | controller `fr16_s6_recalculating_replaces_the_total`, `fr16_changing_a_field_without_a_click_leaves_the_total_unchanged`; `s6_recalculate_replaces_total` | Covered |
| FR-17 Ignore leading and trailing whitespace | `src/input-validator.js:50,72` | Fixture rows `"  100  "`, `" 3 "`, `"1 00"`; `bill-calculator.test.js` `"  100  " x " 3 "` | Covered |
| NFR-1 Simple interface (2 inputs, 1 button, 1 result) | `index.html:12-33` | Guard (inputs, button counted); `<output>` count not asserted | Partly automated (CR-4); manual |
| NFR-2 100 ms response | Synchronous handler, linear validation | `nfr2_handler_updates_the_dom_before_click_returns...` (proxy only); probe: 5,000,000-char inputs validate in 14 ms in total | Manual; not claimed verified |
| NFR-3 Clear messages linked to field | `index.html:17-18,23-24`; `src/billing-constants.js:8-14`; `src/bill-form-controller.js:46` | Guard `nfr3_*_is_short_and_ends_with_exactly_one_period` (six), `nfr3_each_input_aria_describedby_names_an_existing_element`, `nfr3_message_elements_and_result_element_have_aria_live`; controller `nfr3_aria_invalid_...` | Covered (lint-level); assistive-technology check is manual |
| NFR-4 Desktop and mobile layout, 44 px button | `src/styles.css:14-17,30-47`; `index.html:6` | Guard `nfr4_viewport_meta_content_is_exact`, `nfr4_real_button_rule_has_min_height_and_min_width_of_at_least_44px` | Smoke only; manual |
| NFR-5 Readable total format | `src/money-formatter.js:16-21`; `index.html:30-31` | `money-formatter.test.js` (12 formats, no symbol, regex); guard `fr4_total_label_exists_and_points_at_the_output_result_element` | Covered |
| NFR-6 Invalid input never crashes | `src/input-validator.js` (total for strings); `src/app.js:12-18` | controller `nfr6_alternating_hostile_and_valid_input_always_ends_with_the_correct_total`; `nfr6_startApp_throws_naming_missing_id_*` (six); 100,000-character cases | Covered |
| NFR-7 Entered text never markup or code | `src/bill-form-controller.js` (`textContent`, fixed messages); `index.html:5` | controller `nfr7_hostile_entry_*` (14); guard `nfr7_lint_src_has_no_banned_api_patterns`, CSP and head-order tests, `nfr7_no_tag_has_an_inline_event_handler_attribute`, `nfr7_no_script_tag_has_a_body` | Covered; CSP test is weak (CR-3) |
| NFR-8 No requests, no storage | No network or storage API in `src/`; CSP `connect-src 'none'` (`index.html:5`) | Guard `nfr7_nfr8_lint_src_has_no_banned_api_patterns`, `nfr8_no_src_or_href_is_an_external_url` | Lint-level only; manual |
| NFR-9 Works over http(s) in the browser matrix | `index.html:9` (module script), `scripts/dev-server.js` | `dev-server.test.js` allow-list and handler tests; `README.md:17` states `file://` is unsupported | Server logic covered; browser matrix is manual; CR-1, CR-2, CR-6 |
| NFR-10 Offline, deterministic tests | Hermetic fakes: `tests/helpers/fake-elements.js`, injected `readFile` | Guard `nfr10_lint_other_tests_have_no_time_random_or_network_calls`; run twice-equivalent: 279 pass, 0 skipped | Covered |

All 27 requirements map to code. Every FR has at least one test. No requirement is implemented that is not in `docs/requirements.md`.

## Test quality notes (area 14)

- Assertions are specific (exact texts, exact totals, exact cents). I applied mental mutations: changing `MAX_PRICE_CENTS`, `MAX_QUANTITY`, the zero check, the `INVALID` or `TOO_LARGE` branch order, `clearView` (total, messages, `aria-invalid`) or `showError` each fails at least one test. Changing the digit-count pre-check bound changes only speed, not results, so no test can catch it without timing (which `nfr10` forbids); accepted.
- `tests/helpers/fake-elements.js` matches the DOM where the controller depends on it: values and attributes are stringified, `textContent = null` reads back as `''`, a missing id gives `null`, unknown members throw. Real `input.value` newline sanitisation is not modelled; the controller does not depend on it.
- `tests/static-guards.test.js` self-checks cannot pass by scanning nothing (`nfr10_scan_lists_are_non_empty_and_exclude_the_guard_file`, `nfr1_extractor_found_tags_...`). The comment stripper can hide a banned token that follows an apostrophe inside a regex literal on the same line; no current file is affected. Accepted, lint-level.
- No `.skip` or `.todo` anywhere (`skipped 0`, `todo 0`).

## Open items from earlier stages

| Item | Judgement |
|------|-----------|
| Plan T-24 lists `node:path` | Real but harmless doc nit; see CR-8 (Suggestion). |
| Architecture section 4 names one export, code has five | Real; see CR-8 (Suggestion). |
| T-24 to T-26 "Covers NFR-8" | Real labelling issue; see CR-6 (Minor). |
| Plan T-09 (`docs/impl-plan.md:23`) lists formatter case `9899999900001n` giving `98,999,999,000.01`; architecture 9.1 (`docs/architecture.md:233`) lists `9999899900001n` giving `99,998,999,000.01` | Doc wording difference only; no code change and no coverage gap, because `tests/money-formatter.test.js:15-16` has both cases. Owner: planner or architect (align the two wording lines in the next docs-sync). The stale-looking figure in the test file is CR-10 (Suggestion). |
| No automated test for `main()` exit code or `127.0.0.1` bind | Real; see CR-2 (Minor). Behaviour verified by hand. |
| FR-3 "enabled", NFR-3 adjacency, NFR-1 "one result area" not asserted | Real but small; see CR-4 (Minor). |
| DR-14 (dev-server seams) | Resolved: four seams plus `main` exported, import-safe in the normal entry path; entry-detection edge is CR-1. |
| DR-15 (extractor returns text) | Resolved: `extractTags` returns `text`; self-tested on CRLF with reordered attributes (`tests/static-guards.test.js:319-353`). |
| DR-16 (fake observability) | Resolved: `probe` exposes `getAttribute`, `hasAttribute`, `click`, `listenerCount`, `calls`; Symbol and `then` keys are safe (`tests/helpers/fake-elements.js:42-104`). |
| DR-17 (NFR-1 in manual record) | Resolved: NFR-1 has a row and a procedure in `docs/manual-verification.md`. |
| DR-18 (Markdown-escaped regex) | Resolved: code uses `(js\|css)` as a plain alternation (`scripts/dev-server.js:10`) and `(setTimeout\|setInterval)` likewise (`tests/static-guards.test.js:25`). `/src/app.js` and `/src/styles.css` are served (tests lines 34-40). |

## Docs versus code

- `README.md`: every command works (`npm start` printed `http://127.0.0.1:<port>`, `--port`/`--port=` accepted, invalid port gives one line and exit 1, `npm test`, `npm audit`). The security notes match the code (127.0.0.1 only, GET only, 405, fixed 404 and 400). The project tree lists files that exist. It states NFR-1 to NFR-4, NFR-8 and NFR-9 are not verified until the manual record is filled in, which is correct.
- `CHANGELOG.md`: entries match what exists; headings are `Added` and `Security` under `[Unreleased]`.
- `docs/manual-verification.md`: unfilled (all result cells `Not Found`); no manual NFR is claimed as verified anywhere.

## Dependency Audit

| Package | Version | Issue | Action |
|---------|---------|-------|--------|
| (none) | `package.json` has no `dependencies` or `devDependencies`; `package-lock.json` (lockfileVersion 3) lists the root package only | `npm audit`: found 0 vulnerabilities | None. Node built-ins used: `node:test`, `node:assert/strict`, `node:fs`, `node:http`, `node:url`. `engines` is `>=20` and was run on Node 24 only (Not Found: Node 20 run). |

## Verdict: Approve with notes

No Blocker and no Major finding. `npm test` passes (279 of 279) and `npm audit` reports 0 vulnerabilities, both re-run here. The seven Minor findings (CR-1 to CR-7) and four Suggestions (CR-8 to CR-11) are small and can be fixed or accepted with a note in the PR. CR-1 (silent no-op when the dev server is started through a non-canonical path) and CR-2 (no test of `main` and the exit code) are the ones I would fix first, since `npm start` is the documented way to run the manual checks. The NFR-1 to NFR-4, NFR-8 and NFR-9 manual checks remain pending with the human.
