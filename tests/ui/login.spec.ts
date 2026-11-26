import { test } from '@fixtures/ui.fixture';
import { LOGIN_ERRORS, USERS, WRONG_PASSWORD } from '@data/ui.data';

test.describe('Login', () => {
  test('standard_user logs in, sees the catalog and can log out', { tag: '@smoke' }, async ({ loginPage, inventoryPage }) => {
    await loginPage.loginAs(USERS.standard);
    await inventoryPage.expectLoaded();
    await inventoryPage.expectProductCount(6);
    await inventoryPage.logout();
    await loginPage.expectOpened();
  });

  test.describe('negative', { tag: '@negative' }, () => {
    test('locked_out_user is rejected with a clear message', async ({ loginPage }) => {
      await loginPage.loginAs(USERS.lockedOut);
      await loginPage.expectLoginRejected(LOGIN_ERRORS.lockedOut);
    });

    const invalid = [
      {
        title: 'wrong password',
        username: USERS.standard.username,
        password: WRONG_PASSWORD,
        error: LOGIN_ERRORS.wrongCredentials,
      },
      { title: 'empty username', username: '', password: USERS.standard.password, error: LOGIN_ERRORS.usernameRequired },
      { title: 'empty password', username: USERS.standard.username, password: '', error: LOGIN_ERRORS.passwordRequired },
    ];
    for (const c of invalid) {
      test(`login fails with ${c.title}`, async ({ loginPage }) => {
        await loginPage.loginAs(c);
        await loginPage.expectLoginRejected(c.error);
      });
    }

    test('inventory is not reachable without a session', async ({ inventoryPage, loginPage }) => {
      await inventoryPage.open();
      await loginPage.expectOpened();
      await loginPage.expectError(LOGIN_ERRORS.notLoggedIn);
    });
  });
});
