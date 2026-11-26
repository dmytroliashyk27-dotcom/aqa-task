import { expect, type Locator, type Page } from '@playwright/test';
import { formatPrice, type Product } from '@data/ui.data';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';
export type ProductButton = 'Add to cart' | 'Remove';

export class InventoryPage {
  readonly title: Locator;
  readonly items: Locator;
  readonly itemNames: Locator;
  readonly itemPrices: Locator;
  readonly sortSelect: Locator;
  readonly cartLink: Locator;
  readonly cartBadge: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId('title');
    this.items = page.getByTestId('inventory-item');
    this.itemNames = page.getByTestId('inventory-item-name');
    this.itemPrices = page.getByTestId('inventory-item-price');
    this.sortSelect = page.getByTestId('product-sort-container');
    this.cartLink = page.getByTestId('shopping-cart-link');
    this.cartBadge = page.getByTestId('shopping-cart-badge');
  }

  // ---------- actions ----------

  async open() {
    await this.page.goto('/inventory.html');
  }

  async sortBy(option: SortOption) {
    await this.sortSelect.selectOption(option);
  }

  async names(): Promise<string[]> {
    return this.itemNames.allTextContents();
  }

  async prices(): Promise<number[]> {
    const raw = await this.itemPrices.allTextContents();
    return raw.map((p) => Number(p.replace('$', '')));
  }

  addToCartButton(productId: string): Locator {
    return this.page.getByTestId(`add-to-cart-${productId}`);
  }

  removeButton(productId: string): Locator {
    return this.page.getByTestId(`remove-${productId}`);
  }

  async addToCart(...productIds: string[]) {
    for (const id of productIds) await this.addToCartButton(id).click();
  }

  async removeFromCart(productId: string) {
    await this.removeButton(productId).click();
  }

  async openProduct(name: string) {
    await this.itemNames.filter({ hasText: name }).click();
  }

  async openCart() {
    await this.cartLink.click();
  }

  async resetAppState() {
    await this.page.getByRole('button', { name: 'Open Menu' }).click();
    await this.page.getByTestId('reset-sidebar-link').click();
    await this.page.getByRole('button', { name: 'Close Menu' }).click();
  }

  async logout() {
    await this.page.getByRole('button', { name: 'Open Menu' }).click();
    await this.page.getByTestId('logout-sidebar-link').click();
  }

  // ---------- assertions ----------

  // The catalog is open: /inventory.html with the "Products" title.
  async expectLoaded() {
    await expect(this.page).toHaveURL(/\/inventory\.html$/);
    await expect(this.title).toHaveText('Products');
  }

  // No product list and no "Products" title are rendered.
  async expectCatalogHidden() {
    await expect(this.items).toHaveCount(0);
    await expect(this.title).toBeHidden();
  }

  // The catalog shows exactly `count` product cards.
  async expectProductCount(count: number) {
    await expect(this.items).toHaveCount(count);
  }

  // Every card has a non-empty name and description, a "$X.XX" price, an image and an enabled "Add to cart" button.
  async expectEveryCardHasAllDetails() {
    for (const card of await this.items.all()) {
      await expect(card.getByTestId('inventory-item-name')).not.toBeEmpty();
      await expect(card.getByTestId('inventory-item-desc')).not.toBeEmpty();
      await expect(card.getByTestId('inventory-item-price')).toHaveText(/^\$\d+\.\d{2}$/);
      await expect(card.getByRole('img')).toBeVisible();
      await expect(card.getByRole('button', { name: 'Add to cart' })).toBeEnabled();
    }
  }

  // The cart badge shows `count`; for 0 the badge is not rendered at all.
  async expectCartBadge(count: number) {
    if (count === 0) await expect(this.cartBadge).toHaveCount(0);
    else await expect(this.cartBadge).toHaveText(String(count));
  }

  // The product card shows the given button ("Add to cart" when not in the cart, "Remove" when in it).
  async expectProductButton(productId: string, button: ProductButton, options?: { timeout?: number }) {
    const locator = button === 'Add to cart' ? this.addToCartButton(productId) : this.removeButton(productId);
    await expect(locator).toBeVisible(options);
  }

  // The sort dropdown has this option selected.
  async expectSortSelected(option: SortOption) {
    await expect(this.sortSelect).toHaveValue(option);
  }

  // The order of product names differs from `before` (the sort actually changed something).
  async expectNameOrderDiffersFrom(before: string[]) {
    await expect.poll(() => this.names(), { message: 'name order changed' }).not.toEqual(before);
  }

  // Products are ordered according to `option`: names A-Z / Z-A, or prices low-high / high-low.
  async expectSortedBy(option: SortOption) {
    // The set of products does not change, only the order: compute the expected order once, then wait for it.
    if (option === 'az' || option === 'za') {
      const asc = (await this.names()).sort((a, b) => a.localeCompare(b));
      const expected = option === 'az' ? asc : asc.reverse();
      await expect.poll(() => this.names(), { message: `names sorted ${option}` }).toEqual(expected);
      return;
    }
    const prices = await this.prices();
    expect(prices.length, 'more than one price to compare').toBeGreaterThan(1);
    expect(prices.every((p) => Number.isFinite(p)), `all prices are numbers: ${prices}`).toBe(true);
    const asc = [...prices].sort((a, b) => a - b);
    const expected = option === 'lohi' ? asc : asc.reverse();
    await expect.poll(() => this.prices(), { message: `prices sorted ${option}` }).toEqual(expected);
  }

  // The first or last card in the list is this product, with its name and "$X.XX" price.
  async expectProductAt(position: 'first' | 'last', product: Product) {
    const name = position === 'first' ? this.itemNames.first() : this.itemNames.last();
    const price = position === 'first' ? this.itemPrices.first() : this.itemPrices.last();
    await expect(name).toHaveText(product.name);
    await expect(price).toHaveText(formatPrice(product.price));
  }
}
