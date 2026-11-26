import { test } from '@fixtures/api.fixture';
import { bookingFlowData } from '@data/api.data';

const { original, updated, patched } = bookingFlowData();

test.describe.serial('Booking API: CRUD flow', { tag: '@smoke' }, () => {
  let token: string;
  let bookingId: number;
  let deleted = false;

  // If the flow failed before step 5, the booking is still on the shared server: delete it.
  test.afterAll(async ({ api }) => {
    if (bookingId && !deleted) api.deleteLater(bookingId);
  });

  test('1. POST /auth with valid credentials returns a token', async ({ api }) => {
    token = await api.token();
  });

  test('2. POST /booking creates a booking that can be read by id and found by name', async ({ api }) => {
    bookingId = await api.createBooking(original, { autoDelete: false });
    await api.expectBooking(bookingId, original);
    await api.expectFoundByName(bookingId, original.firstname, original.lastname);
  });

  test('3. PUT /booking/{id} replaces all fields', async ({ api }) => {
    const res = await api.update(bookingId, updated, token);
    await api.expectResponse(res, 200, updated);
    await api.expectBooking(bookingId, updated);
  });

  test('4. PATCH /booking/{id} changes only the sent fields', async ({ api }) => {
    const res = await api.patch(bookingId, { lastname: patched.lastname }, token);
    await api.expectResponse(res, 200, patched);
    await api.expectBooking(bookingId, patched);
  });

  test('5. DELETE /booking/{id} with a valid token succeeds', async ({ api }) => {
    await api.deleteBooking(bookingId, token);
    deleted = true;
  });

  test('6. GET /booking/{id} after delete returns 404 and search by name does not find it', async ({ api }) => {
    await api.expectBookingMissing(bookingId);
    await api.expectNotFoundByName(bookingId, patched.firstname, patched.lastname);
  });
});
