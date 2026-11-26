# AI_WORKLOG

## Agent

- Claude Code (Claude Opus): cloud session for the first version, local session on Windows for the refactoring.
- Instructions: [CLAUDE.md](CLAUDE.md): layout, locator rules, no fixed waits, independent tests, API cleanup, `test.fail()` policy, never weaken an assertion.
- Roles: I set tasks and reviewed; the agent explored the sites, wrote code and docs, ran the tests.

## Key prompts

Shortened, translated from Ukrainian.

1. **Task:** UI tests for saucedemo (5-7 + 2-3 negative), API tests for restful-booker (CRUD flow + 2-3 negative), GitHub Actions with a report artifact, AI_WORKLOG, README with bug reports. Run the tests and get them green.
2. **Explore first:** record real `data-test` attributes, sort options and prices with a script; hit the API with invalid data via curl. Most bugs were found here.
3. **Architecture:** Page Objects + fixtures, `testIdAttribute: 'data-test'`, projects `ui`/`api`. Known bug = test of the expected behaviour + `test.fail()`.
4. **Check red tests:** show the JSON-reporter error of every `test.fail()` test and confirm it fails on the bug assertion.
5. **Bonus:** text test case → `claude -p` with CLAUDE.md and Page Objects → spec → typecheck + run → one retry. Add a case with a wrong expectation.
6. **Imports via `@` aliases.** The first wording ("relative paths everywhere") was read literally as "remove absolute paths from logs"; done correctly after clarification.
7. **All assertions in Page Objects**, named by what they check, parameterised if repeated.
8. **Refactoring:** `src/` for framework code, `tests/` for specs only; `expect*` methods and an auto-cleanup fixture for the API; credentials only from `.env`; tags `@smoke`, `@negative`, `@known-bug`.

## Agent mistakes

### 1. Known-bug tests passed without network
**What:** `test.fail()` was the first line of the test. With no network every request failed, and all 6 `BUG-API-*` tests counted it as the expected failure: `5 failed, 6 passed`.
**Noticed:** tests that could not send a request cannot pass.
**Fix:** `test.fail()` is called after the request, right before the bug assertion. Rule 6 in CLAUDE.md.

### 2. Playwright API context ignored the proxy
**What:** in the cloud session API tests failed with `ENOTFOUND`, UI tests and `curl` worked.
**Noticed:** same host reachable by `curl` and the browser.
**Fix:** proxy from `HTTPS_PROXY` passed in the config. Removed later, not needed outside that session.

### 3. tsconfig for an old TypeScript
**What:** `"moduleResolution": "node"`; TS 7 removed it (`TS5108`). Tests still passed: Playwright does not type-check.
**Noticed:** `npm run typecheck`.
**Fix:** `moduleResolution: bundler`; typecheck added to CI.

### 4. Bonus: parallel runs deleted each other's traces
**What:** a generated test "failed" with `ENOENT ... .trace`.
**Noticed:** the error was in closing the context, not in an assertion. Each `playwright test` run cleans `test-results/`.
**Fix:** a separate `--output` folder per case.

### 5. Invented Page Object method
**What:** `checkoutPage.page_backHome()`, which did not exist.
**Noticed:** the agent's own grep check right after writing.
**Fix:** `backHomeButton` locator, checked in the DOM.

Also found in review: a generated test checked "0 products" right after `goBack()`, which could pass before the page loaded; and an API check searched by a name the booking never had, so it could never fail. Both fixed.
