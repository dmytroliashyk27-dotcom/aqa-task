# AQA: saucedemo.com (UI) + restful-booker (API)

Playwright + TypeScript. UI: https://www.saucedemo.com, API: https://restful-booker.herokuapp.com.
Work with the AI agent: [AI_WORKLOG.md](AI_WORKLOG.md). Bonus: [bonus/README.md](bonus/README.md).

## Run

Node.js 20+.

```bash
npm ci
npx playwright install --with-deps chromium
```

Create `.env` in the project root (credentials are not stored in code):

```bash
UI_USERNAME=standard_user
UI_PASSWORD=secret_sauce
BOOKER_USER=admin
BOOKER_PASSWORD=password123
```

Optional: `UI_BASE_URL`, `API_BASE_URL` (default: the sites above).

```bash
npm test                     # UI + API, 37 tests
npm run test:ui
npm run test:api
npm run test:bonus           # bonus tests
npm run typecheck
npm run report               # HTML report
npx playwright test --grep @smoke        # tags: @smoke, @negative, @known-bug
```

## CI

`.github/workflows/tests.yml`: on `push` and `pull_request`, jobs `ui`, `api` and `bonus` (typecheck + tests).
Artifacts: HTML report, JUnit XML, traces/screenshots/videos of failed tests.
Credentials: GitHub Secrets `UI_USERNAME`, `UI_PASSWORD`, `BOOKER_USER`, `BOOKER_PASSWORD`.

## Structure

```
src/
  pages/       Page Objects: actions + expect* assertions
  api/         restful-booker client: requests + expect* assertions
  fixtures/    ui.fixture.ts (page objects, loggedIn), api.fixture.ts (api, deletes created bookings)
  data/        ui.data.ts, api.data.ts
tests/
  ui/          login, catalog, cart, checkout
  api/         booking-flow, booking-negative
bonus/         text2pw.mjs (text case → Playwright test), Test Cases/, Automated/
```

## Coverage

**UI, 21 tests**
- Login: `standard_user` logs in, sees 6 products, logs out.
- Catalog: every card has name, description, price `$X.XX`, image, button; product page shows the same name and price.
- Sorting: A-Z, Z-A, price ↑, price ↓; the actual order is checked.
- Cart: add/remove, badge, buttons, cart survives reload, Continue Shopping.
- Checkout: 2 items, subtotal + 8% tax + total match the UI, order completes, cart is empty.
- Negative (8): `locked_out_user`; wrong password; empty username; empty password; `/inventory.html` without login; 3 required checkout fields.
- Known bugs: BUG-UI-01, BUG-UI-02.

**API, 16 tests**
- Flow: auth → create (+ GET, search) → PUT → PATCH → DELETE → GET 404, search finds nothing.
- Negative (4): wrong password gives no token; PUT without token → 403, data unchanged; DELETE with invalid token → 403, booking kept; GET non-existent → 404.
- Known bugs: BUG-API-01…06.

Created bookings are deleted after each test.

**Known bugs in tests:** the test asserts the expected behaviour and is marked `test.fail()` + `@known-bug`. While the bug exists, CI is green; when it is fixed, the test fails as "unexpected pass". `test.fail()` is called right before the bug assertion, so network or setup errors still fail the test.

## Not covered (on purpose)

- Other saucedemo users (`problem_user` etc.): the task specifies `standard_user`.
- Firefox/WebKit, mobile: Chromium only.
- Visual, a11y, load, security.
- API: JSON Schema validation, `GET /booking` filters other than name, Basic auth.
- BUG-UI-03, BUG-API-07, BUG-API-08: documented, not automated.

## Found bugs

Reproduced on 2026-11-26.

### BUG-UI-01: an empty order can be placed (Major)
**Steps:** log in → cart (empty) → Checkout → fill First Name, Last Name, Zip → Continue → Finish.
**Expected:** the Checkout button is disabled, or clicking it shows "Your cart is empty".
**Actual:** Overview shows `Total: $0.00`, Finish shows "Thank you for your order!".
**Test:** `tests/ui/checkout.spec.ts` › checkout is blocked when the cart is empty

### BUG-UI-02: after "Reset App State" buttons stay "Remove" (Minor)
**Steps:** log in → Add to cart on "Sauce Labs Backpack" → menu → Reset App State.
**Expected:** badge disappears, button is "Add to cart".
**Actual:** badge disappears, button stays "Remove" until reload.
**Test:** `tests/ui/cart.spec.ts` › "Reset App State" empties the cart...

### BUG-UI-03: Zip accepts any text (Minor, not automated)
**Steps:** add a product → Checkout → Zip `abc!@#` → Continue.
**Expected:** format validation. **Actual:** Overview opens.

### BUG-API-01: wrong credentials return 200 (Minor)
**Steps:** `POST /auth` with `{"username":"admin","password":"wrong"}`.
**Expected:** `401`. **Actual:** `200`, `{"reason":"Bad credentials"}`.

### BUG-API-02: missing required fields return 500 (Major)
**Steps:** `POST /booking` with `{"firstname":"A"}`.
**Expected:** `400`. **Actual:** `500 Internal Server Error`.

### BUG-API-03: checkout before checkin is accepted (Major)
**Steps:** `POST /booking` with `"checkin":"2027-03-10","checkout":"2027-03-01"`.
**Expected:** `400`. **Actual:** `200`, booking created.

### BUG-API-04: invalid date is saved as `"0NaN-aN-aN"` (Major)
**Steps:** `POST /booking` with `"checkin":"not-a-date","checkout":"2027-13-45"`.
**Expected:** `400`. **Actual:** `200`, both dates saved as `"0NaN-aN-aN"`.

### BUG-API-05: successful delete returns 201 (Minor)
**Steps:** `DELETE /booking/{id}` with a valid token.
**Expected:** `200` or `204`. **Actual:** `201 Created`.

### BUG-API-06: delete of a non-existent booking returns 405 (Minor)
**Steps:** `DELETE /booking/999999999` with a valid token.
**Expected:** `404`. **Actual:** `405 Method Not Allowed`.

### BUG-API-07: non-numeric price becomes `null` (Minor, not automated)
**Steps:** `POST /booking` with `"totalprice":"abc"`.
**Expected:** `400`. **Actual:** `200`, `"totalprice":null`.

### BUG-API-08: decimal price is truncated (Minor, not automated)
**Steps:** `POST /booking` with `"totalprice":99.99`.
**Expected:** `99.99` saved or `400`. **Actual:** `200`, `"totalprice":99`.
