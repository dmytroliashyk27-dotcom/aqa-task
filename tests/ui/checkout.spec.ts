import { test } from '@fixtures/ui.fixture';
import { CUSTOMER, EMPTY_CART_MESSAGE, PRODUCTS, TAX_RATE } from '@data/ui.data';

test.describe('Checkout', () => {
  test('user buys two items: totals and 8% tax are correct, order completes', { tag: '@smoke' }, async ({ loggedIn, cartPage, checkoutPage }) => {
    const items = [PRODUCTS.backpack, PRODUCTS.fleeceJacket];
    await loggedIn.addToCart(...items.map((i) => i.id));
    await loggedIn.openCart();
    await cartPage.checkout();
    await checkoutPage.fillInfo(CUSTOMER);
    await checkoutPage.expectOverview();
    await checkoutPage.expectItems(items);
    await checkoutPage.expectAmountsFor(items, TAX_RATE);
    await checkoutPage.finish();
    await checkoutPage.expectComplete();
    await loggedIn.expectCartBadge(0);
    await checkoutPage.backHome();
    await loggedIn.expectLoaded();
  });

  test.describe('negative', { tag: '@negative' }, () => {
    const required = [
      { field: 'First Name', info: { lastName: CUSTOMER.lastName, postalCode: CUSTOMER.postalCode } },
      { field: 'Last Name', info: { firstName: CUSTOMER.firstName, postalCode: CUSTOMER.postalCode } },
      { field: 'Postal Code', info: { firstName: CUSTOMER.firstName, lastName: CUSTOMER.lastName } },
    ] as const;
    for (const r of required) {
      test(`checkout form requires ${r.field}`, async ({ loggedIn, cartPage, checkoutPage }) => {
        await loggedIn.addToCart(PRODUCTS.onesie.id);
        await loggedIn.openCart();
        await cartPage.checkout();
        await checkoutPage.fillInfo(r.info);
        await checkoutPage.expectRequiredFieldError(r.field);
        await checkoutPage.expectOnInfoStep();
      });
    }

    test('checkout is blocked when the cart is empty', {
      tag: '@known-bug',
      annotation: { type: 'issue', description: 'BUG-UI-01: an empty order can be placed' },
    }, async ({ loggedIn, cartPage }) => {
      await loggedIn.openCart();
      await cartPage.expectItems([]);
      // Expected: Checkout is disabled or shows "Your cart is empty". Actual: the empty order goes through.
      test.fail(true, 'Known bug BUG-UI-01 (see README). Remove test.fail() when it is fixed.');
      await cartPage.expectCheckoutBlocked(EMPTY_CART_MESSAGE, { timeout: 2000 });
    });
  });
});
