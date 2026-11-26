import { test as base, type BrowserContext } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { InventoryPage } from '@pages/InventoryPage';
import { CartPage } from '@pages/CartPage';
import { CheckoutPage } from '@pages/CheckoutPage';
import { ProductDetailsPage } from '@pages/ProductDetailsPage';
import { USERS } from '@data/ui.data';

type Pages = {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
  productPage: ProductDetailsPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  //Logs in as standard_user (one UI login per worker, then the session is reused)
  loggedIn: InventoryPage;
};

type Workers = {
  sessionCookies: Awaited<ReturnType<BrowserContext['cookies']>>;
};

export const test = base.extend<Pages, Workers>({
  // Logs in through the UI once per worker and keeps the session cookies for loggedIn.
  sessionCookies: [
    async ({ browser }, use, workerInfo) => {
      const context = await browser.newContext({ baseURL: workerInfo.project.use.baseURL });
      const page = await context.newPage();
      const loginPage = new LoginPage(page);
      await loginPage.open();
      await loginPage.login(USERS.standard.username, USERS.standard.password);
      await new InventoryPage(page).expectLoaded();
      const cookies = await context.cookies();
      await context.close();
      await use(cookies);
    },
    { scope: 'worker' },
  ],
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  inventoryPage: async ({ page }, use) => use(new InventoryPage(page)),
  productPage: async ({ page }, use) => use(new ProductDetailsPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),
  loggedIn: async ({ page, sessionCookies, inventoryPage }, use) => {
    await page.context().addCookies(sessionCookies);
    await inventoryPage.open();
    await inventoryPage.expectLoaded();
    await use(inventoryPage);
  },
});
