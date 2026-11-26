import { test } from '@fixtures/ui.fixture';
import { PRODUCTS } from '@data/ui.data';

// Test-case specific input and expected values (taken verbatim from the manual test case).
const BUYER = { firstName: 'Ivan', lastName: 'Petrenko', postalCode: '01001' } as const;
const EXPECTED = {
  labels: { subtotal: 'Item total: $9.99', tax: 'Tax: $0.80', total: 'Total: $10.79' },
  amounts: { subtotal: 9.99, tax: 0.8, total: 10.79 },
} as const;

test.describe('Checkout of one item shows correct tax and total', () => {
  test('Checkout of one item shows correct tax and total', async ({loggedIn, cartPage, checkoutPage}) => {
    // 1. Add "Sauce Labs Bike Light" to the cart.
    await loggedIn.addToCart(PRODUCTS.bikeLight.id);
    await loggedIn.expectCartBadge(1);

    // 2. Open the cart and press Checkout.
    await loggedIn.openCart();
    await cartPage.expectLoaded();
    await cartPage.expectItems([PRODUCTS.bikeLight]);
    await cartPage.checkout();

    // 3. Enter First Name, Last Name, Zip and press Continue.
    await checkoutPage.fillInfo(BUYER);

    // 4. On the overview page check the amounts.
    await checkoutPage.expectOverview();
    await checkoutPage.expectItems([PRODUCTS.bikeLight]);
    await checkoutPage.expectAmountLabels(EXPECTED.labels);
    await checkoutPage.expectAmounts(EXPECTED.amounts);

    // 5. Press Finish.
    await checkoutPage.finish();

    // Expected: "Thank you for your order!" and the cart badge is gone.
    await checkoutPage.expectComplete();
    await loggedIn.expectCartBadge(0);
  });
});
