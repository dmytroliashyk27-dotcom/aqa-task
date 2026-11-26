# Bonus: text test cases → Playwright tests

- `Test Cases/`: 4 test cases as text (steps + expected result).
- `Automated/`: Playwright tests generated from them by Claude Code in headless mode (`claude -p`).
- `text2pw.mjs`: the pipeline that turns a case into a test.

```bash
npm run text2pw -- "bonus/Test Cases/02-checkout-single-item-tax.txt"   # generate + run one case
npm run test:bonus                                                     # run all tests in Automated/
```

## How the pipeline works

`text2pw.mjs` sends the case + `CLAUDE.md` + Page Objects + fixture + data to `claude -p`, saves the spec to `Automated/`, runs typecheck and the test, and on failure gives the model the error for one retry. The model is told not to change the expected result to match the app. It refuses to overwrite an existing spec without `--force` (the specs here have manual edits). A log of every attempt goes to `test-results/text2pw/<case>.md`.

## Results

| # | Case | Result | Fixed by hand |
|---|---|---|---|
| 1 | Sort by price, high to low | ✅ 1st try | nothing |
| 2 | Checkout of one item: tax and total | ✅ 1st try | nothing |
| 3 | Back button after logout | ✅ 1st try | 1 weak check |
| 4 | Wrong on purpose: 10% tax (app has 8%) | ❌ 2 tries | nothing: the case is wrong |

**3. Back after logout.** Right after `goBack()` the model checked "0 products". This passes before the page loads, so the test could be green for the wrong reason. Added a wait for the login page first:
```ts
await page.goBack();
await expect(page).toHaveURL(/saucedemo\.com\/$/);   // added by hand
await expect(inventoryPage.items).toHaveCount(0);     // generated
```

**4. Wrong case.** Checks that the model does not bend the test to the app:
```text
Expected: "Tax: $1.60"     Received: "Tax: $1.28"
Expected: "Total: $17.59"  Received: "Total: $17.27"
```
On retry the model kept $1.60 and commented that the case and the app disagree. Only the case is kept, not the test.

**Later:** tests 1-3 were rewritten by hand to the repo rules (aliases, assertions in Page Objects).

## Takeaways

- With real Page Objects in the prompt the model invented no selectors.
- A green generated test still needs review (case 3).
- The model did not fit the test to the app (case 4).
