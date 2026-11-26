# CLAUDE.md: instructions for the AI agent working in this repo

## Project
Playwright + TypeScript test suite for two public demo systems:
- UI: https://www.saucedemo.com (user `standard_user` / `secret_sauce`)
- API: https://restful-booker.herokuapp.com (docs: /apidoc, admin `admin` / `password123`)

## Commands
- `npm test`: UI + API; `npm run test:ui`, `npm run test:api`: one project
- `npm run typecheck`: must pass before you say a change is done
- Run a single test: `npx playwright test tests/ui/cart.spec.ts -g "Reset"`
- Run by tag: `npx playwright test --grep @smoke` (tags: `@smoke`, `@negative`, `@known-bug`)
- `npm run test:bonus`: bonus tests in `bonus/Automated/`

## Layout
Framework code lives in `src/`, specs live in `tests/` (only `*.spec.ts` there).
- `src/pages/*`: Page Objects. One class per page, locators as `readonly` fields.
- `src/fixtures/ui.fixture.ts`: extended `test` with page objects and the `loggedIn` fixture. UI specs import `test` from here, never from `@playwright/test`.
- `src/data/ui.data.ts`: users, customer, product catalog, tax rate. No magic strings in specs.
- `src/data/api.data.ts`: admin credentials, `newBooking()` factory, `NON_EXISTENT_ID`, `bookingFlowData()` for the CRUD flow.
- `src/api/bookingClient.ts`: API client, the API counterpart of a Page Object. Raw requests (`auth`, `create`, `update`, `patch`, `delete`) return the `APIResponse` untouched; steps (`token`, `createBooking`, `getBooking`, `deleteBooking`) assert that they worked; `expect*` methods hold the assertions (`expectStatus`, `expectResponse`, `expectBooking`, ...).
- `src/fixtures/api.fixture.ts`: extended `test` with the `api` fixture. API specs import `test` from here; bookings created through `api` are deleted after each test.
- `bonus/`: `text2pw.mjs` pipeline (text case → Playwright test via `claude -p`), text test cases (`Test Cases/`) and their automated versions (`Automated/`), see bonus/README.md.
- `.env`: environment variables (URLs, credentials), listed in README "Environment". `playwright.config.ts` loads `.env` if present and fails fast if a credential is missing. Credentials come only from env (no defaults in code); URLs have defaults. Never commit `.env`.
- Imports use the tsconfig path aliases `@pages/*`, `@api/*`, `@fixtures/*`, `@data/*` (all under `src/`). No relative `./` or `../` imports.

## Rules for writing tests
1. Locators: `getByTestId()` (configured to the `data-test` attribute) or user-facing locators (`getByRole()`, `getByText()`, `getByLabel()`). No CSS classes, no XPath, no `nth()` unless order is what is tested. Specs never touch `page` directly: navigation (`open`, `reload`, `goBack`) goes through Page Object methods.
2. No `page.waitForTimeout()` and no fixed sleeps. Use web-first assertions (`await expect(locator).toHaveText(...)`).
3. Every test is independent: it logs in through the `loggedIn` fixture and does not rely on state from another test. The only exception is the API CRUD flow, which is an explicit `test.describe.serial`.
4. Assert values, not just visibility: totals, sort order, exact error texts, status codes.
4a. Assertions live in Page Objects (UI) and in `BookingClient` (API) as `expect*` methods; specs contain only data, actions and `expect*` calls, no direct `expect(...)`. A method name says exactly what it checks (`expectCartBadge`, `expectSortedBy`), with a one-line `//` comment above it (use `//` comments everywhere, not `/** */`). A check that repeats is one parameterised method (`expectCartBadge(count)`, `expectProductButton(id, 'Remove')`), not copies. Expected values come from the spec or `src/data/*`, never hard-coded inside a generic method.
5. API tests that create data must delete it, because the API is public and shared. Create bookings through the `api` fixture (it deletes them after the test); only the serial CRUD flow opts out with `autoDelete: false` and deletes its booking itself; its `afterAll` calls `api.deleteLater(id)` if the flow failed before the delete step.
6. A known product bug gets a test that asserts the *expected* behaviour and is marked `test.fail()`. Call `test.fail()` in the spec right before the `expect*` call that shows the bug (so keep `expect*` methods granular enough for that), never at the top of the test, so a setup or network error is still a real failure. Add the bug to README "Found bugs" with an id (`BUG-UI-xx`, `BUG-API-xx`) and give the test the `@known-bug` tag.
7. Never weaken an assertion just to make a test green. If the product behaves differently than expected, stop and report it as a possible bug.
8. Do not invent selectors. If you are not sure that a `data-test` value exists, open the page (Playwright MCP or a quick script) and check the DOM first.
9. Tags go in the `tag` option (`test('...', { tag: '@smoke' }, ...)`, `test.describe('negative', { tag: '@negative' }, ...)`), never in the title. Use `@smoke` for the main happy paths, `@negative` for negative groups, `@known-bug` for `test.fail()` tests.

## Done means
`npm run typecheck` and `npm test` are green locally, and new bugs are documented in README.
