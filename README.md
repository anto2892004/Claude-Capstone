# Calculate Total Bill

Based on: `docs/requirements.md` v2, `docs/architecture.md` v2   Status: Draft

A browser-only page that calculates the total bill for one item. The user enters an item price and an item quantity, then clicks "Calculate Total". The page shows the total, or a message for each field that is not valid. The page has no backend, makes no network request and stores nothing.

## Requirements

- Node.js 20 or later, for the tests and the optional development server.
- A browser with JavaScript enabled, to use the page.
- No dependencies. `package.json` has no `dependencies` or `devDependencies`.

The full requirements are in `docs/requirements.md`.

## Run the page

The page uses ES module scripts, so it must be served over `http://`. Opening `index.html` from disk (`file://`) is not supported, because Chrome and Edge block module scripts there (NFR-9).

Start the development server:

```sh
npm start
```

It prints the address, for example `http://127.0.0.1:8080`. Open that address in a browser.

To choose a port, pass `--port <n>` or `--port=<n>`. The port must be an integer from 1 to 65535.

```sh
npm start -- --port 3000
```

An invalid port prints one error line and exits with code 1.

The development server is a convenience only. Any static host that serves `index.html` and the `src/` folder also works.

## Run the tests

```sh
npm test
```

This runs `node --test` over `tests/`. The tests use only Node built-ins, make no network call and use no clock or random value.

## Check dependencies

```sh
npm audit
```

This reads `package-lock.json`. The expected result is 0 vulnerabilities.

## Configuration

The app reads no environment variables. `.env.example` holds placeholders only. The development server takes its port from `--port`, not from the environment.

## Input rules

| Field | Valid value | Limit |
|-------|-------------|-------|
| Item price | A number greater than 0 with at most 2 decimal places | 999,999.99 |
| Item quantity | A whole number greater than 0 | 99,999 |

- Leading and trailing whitespace is ignored.
- The total is shown with 2 decimal places, a comma as the thousands separator and no currency symbol, for example `1,234,567.89`.
- Each invalid field shows one message next to the field. The six messages are in `src/billing-constants.js`.
- No total is shown while any field is invalid.
- Money is calculated in whole cents with `BigInt`, so there is no floating-point rounding.

## Project structure

```text
.
├── index.html                    # markup, ids, labels, CSP meta, viewport meta
├── package.json                  # scripts: test, start; no dependencies
├── package-lock.json             # lockfile for npm audit
├── README.md
├── CHANGELOG.md
├── .env.example                  # placeholders only; no variable is read
├── .gitignore
├── src/
│   ├── main.js                   # entry: startApp(document)
│   ├── app.js                    # composition root, element ids
│   ├── bill-form-controller.js   # click handler and rendering
│   ├── bill-calculator.js        # calculateBill
│   ├── input-validator.js        # validatePrice, validateQuantity
│   ├── money-formatter.js        # formatCents
│   ├── billing-constants.js      # limits and messages
│   └── styles.css                # mobile-first layout
├── scripts/
│   └── dev-server.js             # npm start: static server on 127.0.0.1
├── tests/
│   ├── *.test.js                 # validator, formatter, calculator, controller, app, fake elements, static guards, dev server
│   ├── helpers/fake-elements.js  # fake DOM elements for controller tests
│   └── fixtures/                 # validation cases and hostile input strings
└── docs/                         # pipeline artifacts and the manual verification record
```

## Security notes

- `index.html` sets a Content Security Policy: `default-src 'none'`, `script-src 'self'`, `style-src 'self'` and `connect-src 'none'`. The browser blocks inline script, `eval` and any network request.
- The page writes only fixed messages and the formatted total, always with `textContent`. Entered text is never written to the page.
- The page uses no network API and no cookie, local storage or session storage. `tests/static-guards.test.js` scans the source for these APIs. It is a lint-level check, not proof.
- The development server binds to `127.0.0.1` only and has no `--host` option. It answers `GET` only; any other method gets a fixed 405 response. It serves `/`, `/index.html` and files matching `/src/<name>.js` or `/src/<name>.css`. Every other request gets a fixed 404 or 400 response.

## Manual verification

Some requirements cannot be proven in Node. These are NFR-1 (simple interface), NFR-2 (100 ms response), NFR-3 (messages readable by assistive technology), NFR-4 (320, 768 and 1280 px layouts), NFR-8 (no requests, no storage) and NFR-9 (browser matrix). A human reviewer checks them in real browsers and records the results in `docs/manual-verification.md`. Until that record is filled in, these requirements are not verified. The automated tests are only proxies for them.

The minimum browser matrix is one Chromium browser (Chrome or Edge), Firefox, and Safari if available, plus DevTools emulation at 320, 768 and 1280 CSS px. Other browsers and real devices are an accepted risk.

## Documents

| Document | Content |
|----------|---------|
| `docs/requirements.md` | Functional and non-functional requirements |
| `docs/architecture.md` | Components, security design, test strategy, structure |
| `docs/design-review.md` | Review findings on the design |
| `docs/impl-plan.md` | Implementation tasks and status |
| `docs/traceability.md` | Requirement to design, task and test mapping |
| `docs/manual-verification.md` | Blank record for the manual checks |
| `CHANGELOG.md` | Changes by release |
