import { expect, type Locator, type Page } from '@playwright/test';

export class LoginPage {
  readonly username: Locator;
  readonly password: Locator;
  readonly loginButton: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.username = page.getByTestId('username');
    this.password = page.getByTestId('password');
    this.loginButton = page.getByTestId('login-button');
    this.error = page.getByTestId('error');
  }

  async open() {
    await this.page.goto('/');
  }

  async login(username: string, password: string) {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.loginButton.click();
  }

  async loginAs(user: { username: string; password: string }) {
    await this.open();
    await this.login(user.username, user.password);
  }

  async goBack() {
    await this.page.goBack();
  }

  // The login page is open: root URL, username, password and Login button are visible.
  async expectOpened() {
    await expect(this.page).toHaveURL(/^https?:\/\/[^/]+\/$/);
    await expect(this.username).toBeVisible();
    await expect(this.password).toBeVisible();
    await expect(this.loginButton).toBeVisible();
  }

  // The error banner shows exactly this text.
  async expectError(text: string | RegExp) {
    await expect(this.error).toHaveText(text);
  }

  // Login was rejected: this error is shown and the catalog did not open.
  // The error is awaited first, so the URL check runs after the login attempt has finished.
  async expectLoginRejected(text: string | RegExp) {
    await this.expectError(text);
    await expect(this.page).not.toHaveURL(/inventory/);
  }
}
