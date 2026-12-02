# Requirements — Calculate Total Bill

Source: user-story/user-story.txt   Version: 2   Status: Approved

Revision note (v2): at gate G3 the human approved design review items DR-3 (and DR-1/DR-4). NFR-9, A-7, OI-6 and section 7 now state that the page is served over http(s) (`file://` is not supported) and replace the six-family browser list with a minimum browser matrix; the section 9 clarification log records the answers. No FR, MSG, limit or other NFR changed.

Correction (2026-12-02): FR-11 boundary total corrected from 98,999,999,000.01 to 99,998,999,000.01 (arithmetic error found during implementation; limits unchanged).

## 1. User Story

Verbatim from the source. Numbering inside the quoted text is the story's own numbering and is used in the traceability table (section 3.1) as `SFR-n` (story functional requirement), `SNFR-n` (story non-functional requirement) and `S-n` (story acceptance scenario).

> # User Story: Calculate Total Bill
>
> ## 1. User Story
>
> As a billing application user,
>
> I want to enter the item price and quantity,
>
> So that I can calculate the total bill amount easily.
>
> ## 2. Background
>
> The billing application allows users to calculate the total cost of purchased items.
>
> Users need a simple interface where they can enter the price of an item and its quantity. The application should automatically calculate and display the total amount based on the entered values.
>
> ## 3. Functional Requirements
>
> 1. The application must provide an input field to enter the item price.
> 2. The application must provide an input field to enter the item quantity.
> 3. The application must provide a **Calculate Total** button.
> 4. Users must be able to calculate the total amount by entering the price and quantity and clicking the Calculate Total button.
> 5. The item price must not be empty.
> 6. The item quantity must not be empty.
> 7. The item price must accept only positive numeric values.
> 8. The item quantity must accept only positive whole numbers.
> 9. The application must calculate the total using the formula: Total Amount = Item Price × Quantity.
> 10. The calculated total amount must be displayed immediately after clicking the Calculate Total button.
> 11. The application must display an appropriate validation message for invalid inputs.
>
> ## 4. Acceptance Criteria
>
> ### Scenario 1: Successfully Calculate the Total Amount
>
> **Given** I am on the billing application page
> **When** I enter 100 in the item price field
> **And** I enter 3 in the quantity field
> **And** I click the Calculate Total button
> **Then** the application should calculate the total amount as 300
> **And** the total amount should be displayed.
>
> ### Scenario 2: Prevent Calculation with Empty Price
>
> **Given** I am on the billing application page
> **When** I leave the item price field empty
> **And** I enter 3 in the quantity field
> **And** I click the Calculate Total button
> **Then** the application should not calculate the total amount
> **And** an appropriate validation message should be displayed.
>
> ### Scenario 3: Prevent Calculation with Empty Quantity
>
> **Given** I am on the billing application page
> **When** I enter 100 in the item price field
> **And** I leave the quantity field empty
> **And** I click the Calculate Total button
> **Then** the application should not calculate the total amount
> **And** an appropriate validation message should be displayed.
>
> ### Scenario 4: Prevent Negative Values
>
> **Given** I am on the billing application page
> **When** I enter a negative value in the item price or quantity field
> **And** I click the Calculate Total button
> **Then** the application should not calculate the total amount
> **And** an appropriate validation message should be displayed.
>
> ### Scenario 5: Prevent Invalid Decimal Quantity
>
> **Given** I am on the billing application page
> **When** I enter 100 in the item price field
> **And** I enter 2.5 in the quantity field
> **And** I click the Calculate Total button
> **Then** the application should not calculate the total amount
> **And** an appropriate validation message should be displayed.
>
> ### Scenario 6: Recalculate Total Amount
>
> **Given** I have successfully calculated a total amount
> **When** I change the item price or quantity
> **And** I click the Calculate Total button again
> **Then** the application should calculate the total using the updated values
> **And** the newly calculated amount should be displayed.
>
> ## 5. Non-Functional Requirements
>
> 1. The application should have a simple and user-friendly interface.
> 2. Calculations should be performed without noticeable delay.
> 3. Validation messages should be clear and understandable.
> 4. The application should work on desktop and mobile layouts.
> 5. The calculated amount should be displayed in a readable format.
> 6. The application should handle invalid inputs without crashing.
>
> ## 6. Out of Scope
>
> - Adding multiple items to a bill
> - Applying discounts or coupons
> - Calculating GST or other taxes
> - Generating PDF invoices
> - Saving billing history
> - User authentication
> - Server-side database integration
>
> ## 7. Dependencies and Assumptions
>
> 1. The application is a simple, single-user billing calculator.
> 2. The browser supports JavaScript.
> 3. Item price is entered in a valid currency unit.
> 4. Quantity must be a positive whole number.
> 5. No backend or external database is required.

## 2. Scope

In scope:
- One page with one item price input, one item quantity input, one Calculate Total button, a result area and validation messages.
- Validation of both inputs, calculation of Total = Price x Quantity, display of the total, and recalculation after the inputs change.
- Desktop and mobile layouts, in a JavaScript-enabled browser, with no backend.

Out of scope (from the story, section 6):
- Adding multiple items to a bill.
- Applying discounts or coupons.
- Calculating GST or other taxes.
- Generating PDF invoices.
- Saving billing history.
- User authentication.
- Server-side database integration.

Also not required in this version (not in the story, recorded to prevent scope growth): currency selection, currency symbol display, locale-specific number input, Enter-key submission (see Open Items OI-3), persistence of any value between page loads.

## 3. Functional Requirements

Definitions used below:
- **Trimmed input**: the field text with leading and trailing whitespace removed.
- **Valid price text**: trimmed input made of one or more digits, optionally followed by a period and one or two digits. Examples: `100`, `19.99`, `0.5`.
- **Valid quantity text**: trimmed input made of one or more digits only. Examples: `3`, `007`.
- Limits (Assumptions A-1 to A-3, to be confirmed): price from 0.01 to 999,999.99 inclusive; quantity from 1 to 99,999 inclusive.

Validation messages (exact text, used by FR-5 to FR-10 and FR-13):

| Msg ID | Field | Text |
|--------|-------|------|
| MSG-1 | Price | `Item price is required.` |
| MSG-2 | Quantity | `Item quantity is required.` |
| MSG-3 | Price | `Item price must be a number greater than 0 with at most 2 decimal places.` |
| MSG-4 | Price | `Item price must not exceed 999,999.99.` |
| MSG-5 | Quantity | `Item quantity must be a whole number greater than 0.` |
| MSG-6 | Quantity | `Item quantity must not exceed 99,999.` |

| ID | Requirement | Priority (MoSCoW) | Acceptance criteria (Given/When/Then) |
|----|-------------|-------------------|----------------------------------------|
| FR-1 | The system shall provide one input field, with a visible text label "Item price", for entering the item price. | Must | **Positive:** Given the billing page is loaded, When the page is displayed, Then exactly one field labelled "Item price" is present and accepts typed text. |
| FR-2 | The system shall provide one input field, with a visible text label "Item quantity", for entering the item quantity. | Must | **Positive:** Given the billing page is loaded, When the page is displayed, Then exactly one field labelled "Item quantity" is present and accepts typed text. |
| FR-3 | The system shall provide one button labelled "Calculate Total". | Must | **Positive:** Given the billing page is loaded, When the page is displayed, Then exactly one button with the text "Calculate Total" is present and enabled. |
| FR-4 | The system shall evaluate the two inputs and, when both are valid, calculate the total when the user clicks the Calculate Total button. | Must | **Positive (S-1):** Given the page is loaded, When the user enters `100` as price, `3` as quantity and clicks Calculate Total, Then the total `300.00` is displayed. **Negative:** Given price `100` and quantity `3` are entered, When the user has not clicked the button, Then no total is displayed (calculation is click-triggered only). |
| FR-5 | The system shall reject an empty price (empty after trimming, including whitespace-only text) and show MSG-1. | Must | **Negative (S-2):** Given price is empty and quantity is `3`, When the user clicks Calculate Total, Then MSG-1 is shown and no total is displayed. **Negative:** Given price is `   ` (three spaces) and quantity is `3`, When the user clicks Calculate Total, Then MSG-1 is shown. **Boundary:** Given price is `0` (shortest non-empty text), quantity is `3`, When the user clicks Calculate Total, Then MSG-1 is not shown (MSG-3 is shown, see FR-7). |
| FR-6 | The system shall reject an empty quantity (empty after trimming, including whitespace-only text) and show MSG-2. | Must | **Negative (S-3):** Given price is `100` and quantity is empty, When the user clicks Calculate Total, Then MSG-2 is shown and no total is displayed. **Negative:** Given quantity is `   ` and price is `100`, When the user clicks Calculate Total, Then MSG-2 is shown. **Boundary:** Given quantity is `0`, price is `100`, When the user clicks Calculate Total, Then MSG-2 is not shown (MSG-5 is shown, see FR-9). |
| FR-7 | The system shall accept a non-empty price only if it is valid price text with a value greater than 0; otherwise it shall show MSG-3. | Must | **Positive:** Given price `19.99` and quantity `1`, When the user clicks Calculate Total, Then no price message is shown and the total `19.99` is displayed. **Negative (S-4a, negative price):** Given price `-5` and quantity `3`, When the user clicks Calculate Total, Then MSG-3 is shown and no total is displayed. **Negative:** Given price is each of `abc`, `1e3`, `1,5`, `+5`, `.5`, `5.`, `5.123`, `1 000`, `-0`, When the user clicks Calculate Total with quantity `3`, Then MSG-3 is shown for each and no total is displayed. **Boundary:** Given price `0.01` and quantity `1`, Then the total `0.01` is displayed; Given price `0` or `0.00`, Then MSG-3 is shown; Given price `5.12` (2 decimals) is accepted and `5.123` (3 decimals) shows MSG-3. |
| FR-8 | The system shall reject a valid-price-text value greater than 999,999.99 and show MSG-4. | Must | **Boundary:** Given price `999999.99` and quantity `1`, When the user clicks Calculate Total, Then the total `999,999.99` is displayed. **Boundary:** Given price `1000000` and quantity `1`, When the user clicks Calculate Total, Then MSG-4 is shown and no total is displayed. **Negative:** Given price `99999999999999999999` and quantity `1`, Then MSG-4 is shown and no total is displayed. |
| FR-9 | The system shall accept a non-empty quantity only if it is valid quantity text with a value greater than 0; otherwise it shall show MSG-5. | Must | **Positive:** Given price `100` and quantity `3`, Then the total `300.00` is displayed with no quantity message. **Negative (S-4b, negative quantity):** Given price `100` and quantity `-3`, When the user clicks Calculate Total, Then MSG-5 is shown and no total is displayed. **Negative (S-5, decimal quantity):** Given price `100` and quantity `2.5`, When the user clicks Calculate Total, Then MSG-5 is shown and no total is displayed. **Negative:** Given quantity is each of `abc`, `1e2`, `2.0`, `1,000`, `+3`, `0`, `00`, When the user clicks Calculate Total with price `100`, Then MSG-5 is shown for each. **Boundary:** Given quantity `1`, Then the total equals the price; Given quantity `0`, Then MSG-5 is shown. |
| FR-10 | The system shall reject a valid-quantity-text value greater than 99,999 and show MSG-6. | Must | **Boundary:** Given price `100` and quantity `99999`, When the user clicks Calculate Total, Then the total `9,999,900.00` is displayed. **Boundary:** Given price `100` and quantity `100000`, When the user clicks Calculate Total, Then MSG-6 is shown and no total is displayed. **Negative:** Given quantity `99999999999999999999`, Then MSG-6 is shown. |
| FR-11 | The system shall calculate Total Amount as Item Price multiplied by Item Quantity, exact to 2 decimal places, with no floating-point rounding artefacts. | Must | **Positive:** Given price `100` and quantity `3`, Then the total is `300.00`. **Positive:** Given price `19.99` and quantity `3`, Then the total is `59.97`. **Positive (artefact check):** Given price `0.10` and quantity `3`, Then the total is `0.30`. **Boundary (largest):** Given price `999999.99` and quantity `99999`, Then the total is `99,998,999,000.01`. **Boundary (smallest):** Given price `0.01` and quantity `1`, Then the total is `0.01`. **Edge:** Given price `007.50` and quantity `2`, Then the total is `15.00` (leading zeros accepted, A-5). |
| FR-12 | The system shall display the calculated total in the result area in the same user action as the button click, with no further user action needed. | Must | **Positive (S-1):** Given price `100` and quantity `3`, When the user clicks Calculate Total once, Then the result area shows `300.00` without any other interaction. **Negative:** Given the result area has never shown a total, When the page loads, Then the result area shows no total value. |
| FR-13 | The system shall display the validation message text (MSG-1 to MSG-6) next to the field it refers to for every invalid input, and shall display one message per invalid field when both fields are invalid. | Must | **Negative:** Given price is empty and quantity is `2.5`, When the user clicks Calculate Total, Then MSG-1 is shown next to the price field and MSG-5 is shown next to the quantity field. **Negative:** Given price is `-1` and quantity is `-1`, Then MSG-3 and MSG-5 are both shown. **Positive:** Given both inputs are valid, Then no validation message is shown. **Boundary:** Given exactly one field is invalid, Then exactly one message is shown. |
| FR-14 | The system shall not display a total when any validation rule fails, and shall remove any total shown by an earlier calculation. | Must | **Negative (S-2 to S-5):** Given no earlier total, When any invalid input set is submitted, Then the result area shows no total value. **Negative:** Given a total `300.00` is displayed, When the user changes quantity to `2.5` and clicks Calculate Total, Then MSG-5 is shown and the result area no longer shows `300.00`. |
| FR-15 | The system shall remove all validation messages from the previous click before evaluating the inputs on each click. | Must | **Positive:** Given MSG-1 is displayed, When the user enters `100` as price, keeps quantity `3` and clicks Calculate Total, Then MSG-1 is no longer displayed and `300.00` is shown. **Negative:** Given MSG-1 is displayed, When the user clicks Calculate Total again with price still empty, Then MSG-1 is displayed exactly once. |
| FR-16 | The system shall recalculate and display the total from the current field values each time the user clicks Calculate Total, replacing the previous total. | Must | **Positive (S-6):** Given the total `300.00` was calculated for price `100` and quantity `3`, When the user changes quantity to `4` and clicks Calculate Total, Then the result area shows `400.00` and not `300.00`. **Positive (S-6):** Given the total `300.00` is displayed, When the user changes price to `50` and clicks Calculate Total, Then the result area shows `150.00`. **Boundary:** Given the user clicks Calculate Total twice with unchanged valid values, Then the result area shows the same single total (not duplicated). **Edge:** Given the user changes a field after a successful calculation and does not click, Then the displayed total does not change. |
| FR-17 | The system shall ignore leading and trailing whitespace in both fields when validating and calculating. | Must | **Positive:** Given price `  100  ` and quantity ` 3 `, When the user clicks Calculate Total, Then the total `300.00` is displayed. **Negative:** Given price `1 00` (internal space), Then MSG-3 is shown. **Boundary:** Given price `   ` (whitespace only), Then MSG-1 is shown (FR-5). |

### 3.1 Traceability to the story

| Story item | Covered by |
|------------|------------|
| SFR-1 (price field) | FR-1 |
| SFR-2 (quantity field) | FR-2 |
| SFR-3 (Calculate Total button) | FR-3 |
| SFR-4 (calculate on click) | FR-4 |
| SFR-5 (price not empty) | FR-5, FR-17 |
| SFR-6 (quantity not empty) | FR-6, FR-17 |
| SFR-7 (price positive numeric) | FR-7, FR-8 |
| SFR-8 (quantity positive whole) | FR-9, FR-10 |
| SFR-9 (formula) | FR-11 |
| SFR-10 (display immediately) | FR-12, FR-14 |
| SFR-11 (validation message) | FR-13, FR-15, MSG-1 to MSG-6 |
| S-1 (successful calculation) | FR-4, FR-11, FR-12 |
| S-2 (empty price) | FR-5, FR-13, FR-14 |
| S-3 (empty quantity) | FR-6, FR-13, FR-14 |
| S-4 (negative values) | Split into S-4a negative price (FR-7) and S-4b negative quantity (FR-9); both with FR-13, FR-14 |
| S-5 (decimal quantity) | FR-9, FR-13, FR-14 |
| S-6 (recalculate) | FR-16, FR-15 |
| SNFR-1 to SNFR-6 | NFR-1 to NFR-6 (see section 4) |

Every story scenario has a test ID later in the pipeline; S-4 produces two test cases (S-4a and S-4b) because its "price or quantity" wording hides two inputs.

## 4. Non-Functional Requirements

| ID | Category | Requirement | Measurable target |
|----|----------|-------------|-------------------|
| NFR-1 | Usability (SNFR-1) | The page shall present a simple interface limited to the controls the story needs. | Page contains exactly 2 text inputs, 1 button and 1 result area; each input has a visible label; a user can complete a valid calculation with exactly 3 actions (type price, type quantity, click). |
| NFR-2 | Performance (SNFR-2) | The system shall show the total or the validation messages quickly after the button click. | From click to updated result area or messages: 100 ms or less, for valid and invalid input, including the largest valid values (`999999.99` x `99999`), in a current desktop browser. |
| NFR-3 | Usability (SNFR-3) | Each validation message shall be clear, specific to the failed rule and linked to its field. | Each message is one sentence of 80 characters or fewer, states the field name and the rule (texts in MSG-1 to MSG-6), is shown next to its field, and is programmatically associated with that field so assistive technology can read it. |
| NFR-4 | Portability (SNFR-4) | The layout shall work on desktop and mobile viewports. | At viewport widths 320, 768 and 1280 CSS px: no horizontal scrolling, both inputs, the button, the result and all messages are fully visible and usable; the button is at least 44 x 44 CSS px at 320 px width. |
| NFR-5 | Usability (SNFR-5) | The total shall be shown in a readable, consistent format. | Always 2 decimal places, period as decimal separator, comma as thousands separator, no currency symbol, shown with a visible "Total" label. Examples: `300.00`, `1,234,567.89`, `0.01`. |
| NFR-6 | Reliability (SNFR-6) | Invalid input shall never crash the page or disable it. | 0 uncaught exceptions (browser console errors) for every invalid input listed in FR-5 to FR-10 and FR-17; after each invalid submission a valid submission still produces the correct total. |
| NFR-7 | Security | User-entered text shall never be interpreted as markup or code. | Entering `<img src=x onerror=alert(1)>` or `<script>alert(1)</script>` in either field shows MSG-3 or MSG-5 as plain text; 0 elements are created from the input and 0 scripts execute; the page uses 0 dynamic code evaluation and shows only the fixed MSG texts, not the entered text. |
| NFR-8 | Security / Privacy | The page shall not send or store entered values. | 0 network requests are made by clicking Calculate Total; 0 cookies, local storage or session storage entries are written by the page. |
| NFR-9 | Portability | The page shall work in the minimum browser matrix with JavaScript enabled, when served over http(s) by any static host or `npm start`. Opening `index.html` from disk (`file://`) is not supported. | All acceptance scenarios (S-1 to S-6) pass, served over http(s), in one Chromium browser (Chrome or Edge), Firefox, and Safari if available, with viewport checks at 320, 768 and 1280 CSS px by DevTools emulation (Assumption A-7). Other browsers, including real iOS and Android devices, are an accepted risk and not a pass/fail gate. NFR-2, NFR-3, NFR-4, NFR-8 and NFR-9 are verified manually by the human and recorded in `docs/manual-verification.md`. |
| NFR-10 | Testability | Every FR shall be verifiable without a network connection or backend. | 100% of FR acceptance criteria can run offline with deterministic results, with no test depending on time or random values. |

Not relevant, with reason:
- API-failure, timeout and retry NFRs: the story states no backend and no external service (story section 7, item 5). No API exists to fail.
- Storage-failure, quota and corrupt-data NFRs: nothing is stored (billing history is out of scope).
- Authentication and authorisation NFRs: out of scope; single-user calculator.
- Concurrency and multi-user NFRs: single-user, in-browser (story section 7, item 1).

## 5. Data & Interfaces

Inputs:
- Item price: free text typed by the user, interpreted as a decimal amount in a single unspecified currency unit (story section 7, item 3). Valid range 0.01 to 999,999.99, up to 2 decimal places.
- Item quantity: free text typed by the user, interpreted as a whole number from 1 to 99,999.

Outputs:
- Total Amount: Item Price x Item Quantity, shown in the result area in the format of NFR-5.
- Validation messages MSG-1 to MSG-6 (section 3), shown next to the failing field.

Missing-data and invalid-input rule (from the story): a missing or invalid value never produces a total; it produces the validation message for that field. The literal `Not Found` is not used as a user-facing marker because the story defines validation messages instead.

External systems and APIs: none. No backend, database, network call or file access (story section 7, item 5).

Formats: plain text typed in two fields; no file import or export.

## 6. Assumptions

Owner to confirm for all: product owner (story author).

| ID | Assumption | Reason it was needed |
|----|------------|----------------------|
| A-1 | Price accepts up to 2 decimal places and is greater than 0 (0 is rejected). | Story says "positive numeric" with no decimal-place limit; currency amounts need a limit to be testable. |
| A-2 | Maximum price is 999,999.99. | Story gives no upper limit; a limit is needed for overflow and boundary tests. |
| A-3 | Quantity is at least 1 (0 is rejected) and at most 99,999. | "Positive whole number" excludes 0; story gives no upper limit. |
| A-4 | Accepted text uses plain digits and an optional period decimal point only. Scientific notation, comma separators, a leading `+`, and forms such as `.5`, `5.` and `2.0` are rejected. | Story is silent on number syntax; strict syntax keeps validation unambiguous. |
| A-5 | Leading zeros are accepted and read as decimal (`007` is 7; `007.50` is 7.50). | Story is silent; simplest behaviour. |
| A-6 | After a failed validation, the previous total is removed (FR-14). Entered field values are kept. | Story says no total is calculated on failure but does not say what happens to an earlier total; showing a stale total next to an error would mislead. |
| A-7 | The minimum browser matrix is one Chromium browser (Chrome or Edge), Firefox, and Safari if available, served over http(s), with viewport checks at 320, 768 and 1280 CSS px by DevTools emulation. Other browsers, including real iOS and Android devices, are an accepted risk and not a pass/fail gate. | Story says only "browser supports JavaScript"; the human approved a minimum matrix at G3 (DR-3). |
| A-8 | "Mobile layout" means viewport widths from 320 CSS px upward. | Story gives no minimum width. |
| A-9 | The total is shown with 2 decimal places, thousands separators and no currency symbol. | Story says "readable format" and "valid currency unit" without naming a currency. |
| A-10 | Calculation happens only when the button is clicked. The Background wording "automatically calculate" is read together with SFR-4 and SFR-10 as "calculate immediately after the click". | The Background and SFR-4/SFR-10 can be read differently; FR-4 and S-1 to S-6 all use the button. |
| A-11 | The validation message texts MSG-1 to MSG-6 are the "appropriate" messages the story requires. | Story does not give exact texts; tests need exact text. |
| A-12 | Both fields are validated on each click, and all failures are shown together (FR-13). | Story does not say whether only the first error is shown. |

## 7. Constraints

- Browser-only single page; no backend, no database, no network dependency (story section 7, items 2 and 5).
- Single user; no authentication.
- JavaScript must be enabled; behaviour with JavaScript disabled is not specified and not required.
- The page must be served over http(s) (any static host or `npm start`); opening it from disk (`file://`) is not supported.
- No secrets, tokens or credentials are used or needed. Output and documents contain no absolute local paths.
- Everything in the story's out-of-scope list stays out (section 2).

## 8. Open Items

| ID | Open item | Suggested default (already applied) | Owner |
|----|-----------|-------------------------------------|-------|
| OI-1 | Confirm exact validation message texts (MSG-1 to MSG-6). | Texts in section 3. | Product owner |
| OI-2 | Confirm numeric limits: price 0.01 to 999,999.99 with 2 decimals; quantity 1 to 99,999. | A-1 to A-3. | Product owner |
| OI-3 | Should pressing Enter inside a field also trigger Calculate Total? The story mentions only the button click. | Not required in this version. | Product owner |
| OI-4 | Confirm the total display format: 2 decimals, thousands separator, no currency symbol. The story's S-1 says "300"; this document shows `300.00`. Is a currency symbol wanted, and which? | A-9 and NFR-5. | Product owner |
| OI-5 | Confirm that a failed validation removes the earlier total (A-6) and that field values stay as typed. | A-6. | Product owner |
| OI-6 | Confirm the minimum browser matrix (one Chromium browser, Firefox, Safari if available; other browsers and real devices are an accepted risk) and the 320 px minimum width. | A-7, A-8. | Product owner |
| OI-7 | Confirm that rejecting `2.0`, `1e3` and comma decimals is acceptable (A-4), as users with comma-decimal locales will see MSG-3. | A-4. | Product owner |

No `TBD` entries remain; every open item has an applied default.

## 9. Clarification Log

| # | Question | Answer | Answered by | Date |
|---|----------|--------|-------------|------|
| 1 | No questions were returned in attempt 1; all gaps were recorded as assumptions (section 6) and open items (section 8). | Not Found (no human answer yet) | Not Found | 2026-12-01 |
| 2 | Is opening `index.html` from disk (`file://`) supported, or must the page be served over http(s)? (H-1, DR-3) | The page is served over http(s) by any static host or `npm start`. Opening from disk (`file://`) is not supported. | Human (G3) | 2026-12-01 |
| 3 | Which browsers must pass the acceptance scenarios, replacing "latest 2 versions of six families"? (H-2, DR-3) | Minimum matrix: one Chromium browser (Chrome or Edge), Firefox, and Safari if available, with viewport checks at 320, 768 and 1280 CSS px by DevTools emulation. Other browsers, including real iOS and Android devices, are an accepted risk, not a pass/fail gate. NFR-2, NFR-3, NFR-4, NFR-8 and NFR-9 are verified manually by the human and recorded in `docs/manual-verification.md`. | Human (G3) | 2026-12-01 |
| 4 | How are mobile layouts checked? (H-3, DR-3) | By DevTools device emulation plus any static host. Real-device checks are a known limitation. | Human (G3) | 2026-12-01 |
