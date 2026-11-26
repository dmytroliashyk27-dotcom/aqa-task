import { test } from '@fixtures/ui.fixture';
import { PRODUCTS } from '@data/ui.data';
import type { SortOption } from '@pages/InventoryPage';

test.describe('Catalog', () => {
  test('every product card has a name, description, price, image and add button', async ({ loggedIn }) => {
    await loggedIn.expectProductCount(6);
    await loggedIn.expectEveryCardHasAllDetails();
  });

  test('product details page shows the same name and price as the card', async ({ loggedIn, productPage }) => {
    await loggedIn.openProduct(PRODUCTS.fleeceJacket.name);
    await productPage.expectProduct(PRODUCTS.fleeceJacket);
    await productPage.backToProducts();
    await loggedIn.expectLoaded();
  });

  test.describe('Sorting', () => {
    const cases: { option: SortOption; label: string }[] = [
      { option: 'az', label: 'Name (A to Z)' },
      { option: 'za', label: 'Name (Z to A)' },
      { option: 'lohi', label: 'Price (low to high)' },
      { option: 'hilo', label: 'Price (high to low)' },
    ];

    for (const c of cases) {
      test(`sorts by ${c.label}`, async ({ loggedIn }) => {
        // "az" is the default order, so re-sort from "za" to prove the control actually works.
        if (c.option === 'az') await loggedIn.sortBy('za');
        const before = await loggedIn.names();
        await loggedIn.sortBy(c.option);
        await loggedIn.expectSortSelected(c.option);
        await loggedIn.expectNameOrderDiffersFrom(before);
        await loggedIn.expectSortedBy(c.option);
      });
    }
  });
});
