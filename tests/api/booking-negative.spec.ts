import { test } from '@fixtures/api.fixture';
import { ADMIN, INVALID, NON_EXISTENT_ID, newBooking } from '@data/api.data';

test.describe('Booking API: negative', { tag: '@negative' }, () => {
  test('POST /auth with a wrong password returns "Bad credentials" and no token', async ({ api }) => {
    const res = await api.auth(ADMIN.username, INVALID.password);
    await api.expectBadCredentials(res);
  });

  test('PUT /booking/{id} without a token returns 403 and does not change the booking', async ({ api }) => {
    const id = await api.createBooking();
    const before = await api.getBooking(id);
    const res = await api.update(id, newBooking({ firstname: 'Hacker' }));
    await api.expectStatus(res, 403);
    await api.expectBooking(id, before);
  });

  test('DELETE /booking/{id} with an invalid token returns 403 and keeps the booking', async ({ api }) => {
    const id = await api.createBooking();
    const res = await api.delete(id, INVALID.token);
    await api.expectStatus(res, 403);
    await api.expectBookingExists(id);
  });

  test('GET /booking/{id} for a non-existent id returns 404', async ({ api }) => {
    await api.expectBookingMissing(NON_EXISTENT_ID);
  });
});

// Known defects: each test asserts the EXPECTED behaviour and is marked test.fail().
test.describe('Booking API: known bugs', { tag: '@known-bug' }, () => {
  test('BUG-API-01: POST /auth with a wrong password should return 401 (actual: 200)', async ({ api }) => {
    const res = await api.auth(ADMIN.username, INVALID.password);
    test.fail(true, 'BUG-API-01');
    await api.expectStatus(res, 401);
  });

  test('BUG-API-02: POST /booking without required fields should return 400 (actual: 500)', async ({ api }) => {
    const res = await api.create(INVALID.bookingWithoutRequiredFields);
    test.fail(true, 'BUG-API-02');
    await api.expectStatus(res, 400);
  });

  test('BUG-API-03: POST /booking with checkout before checkin should return 400 (actual: 200)', async ({ api }) => {
    const res = await api.create(newBooking({ bookingdates: INVALID.datesCheckoutBeforeCheckin }));
    test.fail(true, 'BUG-API-03');
    await api.expectStatus(res, 400);
  });

  test('BUG-API-04: POST /booking with invalid dates should return 400 (actual: 200, saved as "0NaN-aN-aN")', async ({ api }) => {
    const res = await api.create(newBooking({ bookingdates: INVALID.datesNotDates }));
    test.fail(true, 'BUG-API-04');
    await api.expectStatus(res, 400);
  });

  test('BUG-API-05: DELETE /booking/{id} should return 200 or 204 (actual: 201 Created)', async ({ api }) => {
    const id = await api.createBooking();
    const res = await api.deleteAsAdmin(id);
    test.fail(true, 'BUG-API-05');
    await api.expectStatus(res, [200, 204]);
  });

  test('BUG-API-06: DELETE /booking/{id} for a non-existent id should return 404 (actual: 405)', async ({ api }) => {
    const res = await api.deleteAsAdmin(NON_EXISTENT_ID);
    test.fail(true, 'BUG-API-06');
    await api.expectStatus(res, 404);
  });
});
