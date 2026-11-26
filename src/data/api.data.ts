import type { Booking } from '@api/bookingClient';

// restful-booker admin. Set in .env; playwright.config.ts checks it is present.
export const ADMIN = {
  username: process.env.BOOKER_USER!,
  password: process.env.BOOKER_PASSWORD!,
};

// An id that never exists on the server.
export const NON_EXISTENT_ID = 999_999_999;

// Invalid inputs for negative and known-bug tests.
export const INVALID = {
  password: 'wrong-password',
  token: 'not-a-real-token',
  bookingWithoutRequiredFields: { firstname: 'OnlyFirstName' },
  datesCheckoutBeforeCheckin: { checkin: '2027-03-10', checkout: '2027-03-01' },
  datesNotDates: { checkin: 'not-a-date', checkout: '2027-13-45' },
} as const;

// Unique, readable test data so parallel runs on the shared public API do not collide.
export function newBooking(overrides: Partial<Booking> = {}): Booking {
  const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  return {
    firstname: 'Aqa',
    lastname: `Test${suffix}`,
    totalprice: 150,
    depositpaid: true,
    bookingdates: { checkin: '2027-01-10', checkout: '2027-01-15' },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}

// Booking states for the CRUD flow: created -> replaced by PUT -> last name changed by PATCH.
// A function, not constants, so every run gets a fresh unique booking.
export function bookingFlowData() {
  const original = newBooking();
  const updated: Booking = {
    ...original,
    firstname: 'Updated',
    totalprice: 275,
    depositpaid: false,
    bookingdates: { checkin: '2027-02-01', checkout: '2027-02-05' },
    additionalneeds: 'Late checkout',
  };
  const patched: Booking = { ...updated, lastname: 'Patched' };
  return { original, updated, patched };
}
