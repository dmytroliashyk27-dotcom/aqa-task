import { test as base } from '@playwright/test';
import { BookingClient } from '@api/bookingClient';

type ApiFixtures = {
  // restful-booker client. Bookings it creates are deleted after the test (the API is public and shared).
  api: BookingClient;
};

export const test = base.extend<ApiFixtures>({
  api: async ({ request }, use) => {
    const api = new BookingClient(request);
    await use(api);
    await api.cleanup();
  },
});
