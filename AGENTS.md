# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a small Node.js/Express POS application. `server.js` mounts the API routers and serves the browser app. `routes/` contains endpoint handlers; `lib/` contains business logic and JSON storage. `public/` holds the HTML, browser JavaScript, and CSS. `config.js` contains shop and application settings. See `test/` for tests and `docs/architecture.svg` for the architecture overview.

## Build, Test, and Development Commands

- `npm install` installs the dependencies declared in `package.json`.
- `npm start` creates `data/db.json` from `data/db.example.json` if needed and runs the server on port 3000 by default.
- `node --test` runs the built-in Node.js test suite.
- `npm test` currently exits with “Error: no test specified”; it does not run a test suite.

Dependencies are declared in `package.json`. Do not treat a successful server start as a substitute for verifying billing, inventory, Khata, and invoice behavior.

## Coding Style & Naming Conventions

Match the existing CommonJS JavaScript style: two-space indentation, semicolons, single-quoted strings, and `var` declarations. Use camelCase for functions and variables, lowercase descriptive filenames (for example, `gst-reconciliation` is an endpoint; module filenames use names such as `pricing.js`), and Express routers for API endpoints. Keep business rules in `lib/` and request parsing/response handling in `routes/`. No formatter or linter is configured; keep changes consistent with nearby code.

## Testing Guidelines

Keep `test/*.test.js` cases in memory and run them with `node --test`. For changes to billing, inventory, Khata, or invoices, verify the affected flow with fictional data in a separate local database.

## Data & Configuration

`lib/store.js` reads and rewrites the ignored `data/db.json`. Keep the tracked starter file `data/db.example.json` fictional. Put shop settings, GST slabs, and coupon definitions in `config.js`. Set `SHOPLEDGER_ADMIN_KEY` in the environment only when you need the admin export.

## Commits & Pull Requests

This checkout has no Git metadata, so existing commit-message conventions cannot be determined. Use concise imperative commit subjects (for example, `Fix invoice GST calculation`). Pull requests should explain the user-visible change, list verification performed, identify any data/configuration impact, and include screenshots for browser UI changes.
