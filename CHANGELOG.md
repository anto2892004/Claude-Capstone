# Changelog

All notable changes to this project are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- A single-page bill calculator with an "Item price" field, an "Item quantity" field, a "Calculate Total" button and a labelled "Total" result.
- Input validation for both fields. Leading and trailing whitespace is ignored. Each invalid field shows one specific message next to the field, linked to it with `aria-describedby` and announced with `aria-live`.
- Price limit of 999,999.99 and quantity limit of 99,999, each with its own message.
- Exact total calculation in whole cents with `BigInt`, so there is no floating-point rounding.
- Total display with 2 decimal places, a comma as the thousands separator and no currency symbol, for example `1,234,567.89`.
- Click handler that clears earlier messages and any earlier total, then shows either the new total or the messages. Field text is never cleared.
- Mobile-first layout for 320, 768 and 1280 px widths, with a button of at least 44 by 44 px.
- `npm start`, a development server for the page on `127.0.0.1` with an optional `--port <n>` or `--port=<n>` (1 to 65535).
- `npm test`, an offline suite built on `node:test`: validator, formatter, calculator, controller and app tests, tests for the fake-element helper and the dev server, and static guards over the source, the HTML and the CSS.
- `docs/manual-verification.md`, a blank record for the checks that Node cannot make (NFR-1, NFR-2, NFR-3, NFR-4, NFR-8, NFR-9). A human reviewer fills it in.
- `README.md` with setup, usage, test, structure and security notes. It states that opening `index.html` from disk (`file://`) is not supported.

### Security

- A Content Security Policy meta tag (`default-src 'none'`, `script-src 'self'`, `style-src 'self'`, `connect-src 'none'`) blocks inline script, `eval` and network requests in the browser.
- The page writes only fixed messages and the formatted total, always with `textContent`. Entered text is never rendered.
- The page sends no network request and writes no cookie, local storage or session storage. A static guard test scans for these APIs.
- The development server is allow-listed: it binds to `127.0.0.1` only, answers `GET` only, serves only `/`, `/index.html` and `/src/<name>.js` or `/src/<name>.css`, and validates `--port`.
- The project has no runtime or development dependencies. `npm audit` reports 0 vulnerabilities.
