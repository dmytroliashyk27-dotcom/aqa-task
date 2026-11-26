import { expect, type Locator, type Page } from '@playwright/test';
import { formatPrice, type Product } from '@data/ui.data';

export class ProductDetailsPage {
  readonly name: Locator;
  readonly price: Locator;
  readonly backButton: Locator;

  constructor(private readonly page: Page) {
    this.name = page.getByTestId('inventory-item-name');
    this.price = page.getByTestId('inventory-item-price');
    this.backButton = page.getByTestId('back-to-products');
  }

  async backToProducts() {
    await this.backButton.click();
  }

  // The details page of this product is open: /inventory-item.html?id=N with its name and "$X.XX" price.
  async expectProduct(product: Product) {
    await expect(this.page).toHaveURL(/inventory-item\.html\?id=\d+/);
    await expect(this.name).toHaveText(product.name);
    await expect(this.price).toHaveText(formatPrice(product.price));
  }
}
