import { test } from '@fixtures/ui.fixture';
import { PRODUCTS } from '@data/ui.data';

test.describe('Cart', () => {
  test('adding and removing items in the catalog updates the badge and buttons', async ({ loggedIn }) => {
    const { backpack, bikeLight, onesie } = PRODUCTS;
    await loggedIn.addToCart(backpack.id, bikeLight.id, onesie.id);
    await loggedIn.expectCartBadge(3);
    await loggedIn.expectProductButton(backpack.id, 'Remove');
    await loggedIn.removeFromCart(onesie.id);
    await loggedIn.expectCartBadge(2);
    await loggedIn.expectProductButton(onesie.id, 'Add to cart');
  });

  test('cart page lists the added items and keeps them after reload', async ({ loggedIn, cartPage }) => {
    const { backpack, bikeLight } = PRODUCTS;
    await loggedIn.addToCart(backpack.id, bikeLight.id);
    await loggedIn.openCart();
    await cartPage.expectLoaded();
    await cartPage.expectItems([backpack, bikeLight]);

    // The cart survives a page reload (it is stored client-side).
    await cartPage.reload();
    await cartPage.expectItems([backpack, bikeLight]);
  });

  test('removing an item on the cart page updates the list and badge, Continue Shopping returns to the catalog', async ({ loggedIn, cartPage }) => {
    const { backpack, bikeLight } = PRODUCTS;
    await loggedIn.addToCart(backpack.id, bikeLight.id);
    await loggedIn.openCart();
    await cartPage.remove(bikeLight.id);
    await cartPage.expectItems([backpack]);
    await loggedIn.expectCartBadge(1);
    await cartPage.continueShopping();
    await loggedIn.expectLoaded();
    await loggedIn.expectProductButton(backpack.id, 'Remove');
  });

  test('"Reset App State" empties the cart and restores "Add to cart" buttons', {
    tag: '@known-bug',
    annotation: { type: 'issue', description: 'BUG-UI-02: buttons keep "Remove" after reset' },
  }, async ({ loggedIn }) => {
    await loggedIn.addToCart(PRODUCTS.backpack.id);
    await loggedIn.expectCartBadge(1);
    await loggedIn.resetAppState();
    await loggedIn.expectCartBadge(0);
    // Known defect BUG-UI-02: only the next check fails.
    test.fail(true, 'Known bug BUG-UI-02 (see README). Remove test.fail() when it is fixed.');
    await loggedIn.expectProductButton(PRODUCTS.backpack.id, 'Add to cart', { timeout: 2000 });
  });
});
