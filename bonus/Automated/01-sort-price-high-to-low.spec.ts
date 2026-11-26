import { test } from '@fixtures/ui.fixture';
import { PRODUCTS } from '@data/ui.data';

test.describe('Products can be sorted by price from high to low', () => {
  test('Products can be sorted by price from high to low', async ({ loggedIn }) => {
    // Step 1: choose "Price (high to low)" in the sort dropdown
    await loggedIn.sortBy('hilo');
    await loggedIn.expectSortSelected('hilo');
    // Expected: the first product is "Sauce Labs Fleece Jacket" with price $49.99
    await loggedIn.expectProductAt('first', PRODUCTS.fleeceJacket);

    // Expected: the last product is "Sauce Labs Onesie" with price $7.99
    await loggedIn.expectProductAt('last', PRODUCTS.onesie);

    // Expected: every price is less than or equal to the price before it
    await loggedIn.expectSortedBy('hilo');
  });
});
