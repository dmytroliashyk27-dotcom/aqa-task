import { test } from '@fixtures/ui.fixture';
import { LOGIN_ERRORS } from '@data/ui.data';

test.describe('After logout the browser Back button does not show the catalog', () => {
  test('Back after logout shows login page with "only when logged in" error', async ({loggedIn, loginPage, inventoryPage}) => {
    // Step 1: open the menu and click Logout
    await loggedIn.logout();
    await loginPage.expectOpened();

    // Step 2: press the browser Back button
    await loginPage.goBack();

    // [manual edit] Wait for the redirect to the login page first: right after goBack()
    // "no products" could pass before the inventory page had a chance to render.
    await loginPage.expectOpened();

    // Expected: the product list is not shown.
    await inventoryPage.expectCatalogHidden();

    // Expected: the user sees the login page with the "only when logged in" error
    await loginPage.expectError(LOGIN_ERRORS.notLoggedIn);
  });
});
