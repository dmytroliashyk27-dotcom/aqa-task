import { expect, type Locator, type Page } from '@playwright/test';
import type { Product } from '@data/ui.data';

export class CartPage {
  readonly items: Locator;
  readonly itemNames: Locator;
  readonly checkoutButton: Locator;
  readonly continueShoppingButton: Locator;

  constructor(private readonly page: Page) {
    this.items = page.getByTestId('inventory-item');
    this.itemNames = page.getByTestId('inventory-item-name');
    this.checkoutButton = page.getByTestId('checkout');
    this.continueShoppingButton = page.getByTestId('continue-shopping');
  }

  async remove(productId: string) {
    await this.page.getByTestId(`remove-${productId}`).click();
  }

  async checkout() {
    await this.checkoutButton.click();
  }

  async continueShopping() {
    await this.continueShoppingButton.click();
  }

  async reload() {
    await this.page.reload();
  }

  // The cart page is open: /cart.html with the "Your Cart" title.
  async expectLoaded() {
    await expect(this.page).toHaveURL(/\/cart\.html$/);
    await expect(this.page.getByTestId('title')).toHaveText('Your Cart');
  }

  // The cart contains exactly these products, in this order. An empty list means the cart is empty.
  async expectItems(products: readonly Product[]) {
    if (products.length === 0) await expect(this.items).toHaveCount(0);
    else await expect(this.itemNames).toHaveText(products.map((p) => p.name));
  }

  // Checkout is blocked: the Checkout button is disabled, or clicking it shows this message.
  // Both outcomes are positive states, so the check waits for one of them instead of racing a navigation.
  async expectCheckoutBlocked(message: string, options?: { timeout?: number }) {
    if (await this.checkoutButton.isEnabled()) await this.checkoutButton.click();
    const disabledCheckout = this.page.getByRole('button', { name: 'Checkout', disabled: true });
    await expect(disabledCheckout.or(this.page.getByText(message))).toBeVisible(options);
  }
}
