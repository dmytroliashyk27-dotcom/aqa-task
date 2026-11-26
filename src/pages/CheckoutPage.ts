import { expect, type Locator, type Page } from '@playwright/test';
import type { Product } from '@data/ui.data';

const round2 = (n: number) => Math.round(n * 100) / 100;

export type Amounts = { subtotal: number; tax: number; total: number };

export class CheckoutPage {
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly postalCode: Locator;
  readonly continueButton: Locator;
  readonly finishButton: Locator;
  readonly error: Locator;
  readonly itemNames: Locator;
  readonly subtotal: Locator;
  readonly tax: Locator;
  readonly total: Locator;
  readonly completeHeader: Locator;
  readonly backHomeButton: Locator;

  constructor(private readonly page: Page) {
    this.firstName = page.getByTestId('firstName');
    this.lastName = page.getByTestId('lastName');
    this.postalCode = page.getByTestId('postalCode');
    this.continueButton = page.getByTestId('continue');
    this.finishButton = page.getByTestId('finish');
    this.error = page.getByTestId('error');
    this.itemNames = page.getByTestId('inventory-item-name');
    this.subtotal = page.getByTestId('subtotal-label');
    this.tax = page.getByTestId('tax-label');
    this.total = page.getByTestId('total-label');
    this.completeHeader = page.getByTestId('complete-header');
    this.backHomeButton = page.getByTestId('back-to-products');
  }

  // ---------- actions ----------

  async fillInfo(info: { firstName?: string; lastName?: string; postalCode?: string }) {
    if (info.firstName !== undefined) await this.firstName.fill(info.firstName);
    if (info.lastName !== undefined) await this.lastName.fill(info.lastName);
    if (info.postalCode !== undefined) await this.postalCode.fill(info.postalCode);
    await this.continueButton.click();
  }

  // Parses "$12.34" out of labels like "Item total: $12.34".
  static money(label: string | null): number {
    const m = label?.match(/\$(\d+(?:\.\d+)?)/);
    if (!m) throw new Error(`No amount in label: ${label}`);
    return Number(m[1]);
  }

  async amounts(): Promise<Amounts> {
    return {
      subtotal: CheckoutPage.money(await this.subtotal.textContent()),
      tax: CheckoutPage.money(await this.tax.textContent()),
      total: CheckoutPage.money(await this.total.textContent()),
    };
  }

  async finish() {
    await this.finishButton.click();
  }

  async backHome() {
    await this.backHomeButton.click();
  }

  // ---------- assertions ----------

  // Still on step one (the customer information form).
  async expectOnInfoStep() {
    await expect(this.page).toHaveURL(/checkout-step-one\.html$/);
  }

  // The form shows "Error: <field> is required".
  async expectRequiredFieldError(field: 'First Name' | 'Last Name' | 'Postal Code') {
    await expect(this.error).toHaveText(`Error: ${field} is required`);
  }

  // The overview (step two) is open.
  async expectOverview() {
    await expect(this.page).toHaveURL(/\/checkout-step-two\.html$/);
  }

  // The overview lists exactly these products, in this order.
  async expectItems(products: readonly Product[]) {
    await expect(this.itemNames).toHaveText(products.map((p) => p.name));
  }

  // Item total, tax and total on the overview equal these numbers.
  async expectAmounts(expected: Amounts) {
    expect(await this.amounts()).toEqual(expected);
  }

  // Item total = sum of product prices, tax = item total * taxRate, total = item total + tax (all rounded to cents).
  async expectAmountsFor(products: readonly Product[], taxRate: number) {
    const subtotal = round2(products.reduce((s, p) => s + p.price, 0));
    const tax = round2(subtotal * taxRate);
    await this.expectAmounts({ subtotal, tax, total: round2(subtotal + tax) });
  }

  // The amount labels show exactly these texts, e.g. "Item total: $9.99".
  async expectAmountLabels(labels: { subtotal: string; tax: string; total: string }) {
    await expect(this.subtotal).toHaveText(labels.subtotal);
    await expect(this.tax).toHaveText(labels.tax);
    await expect(this.total).toHaveText(labels.total);
  }

  // The order is complete: /checkout-complete.html with "Thank you for your order!".
  async expectComplete() {
    await expect(this.page).toHaveURL(/\/checkout-complete\.html$/);
    await expect(this.completeHeader).toHaveText('Thank you for your order!');
  }
}
