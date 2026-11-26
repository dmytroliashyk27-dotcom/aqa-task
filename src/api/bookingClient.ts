import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { ADMIN, newBooking } from '@data/api.data';

export interface BookingDates {
  checkin: string;
  checkout: string;
}

export interface Booking {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: BookingDates;
  additionalneeds?: string;
}

export class BookingClient {
  private readonly created: number[] = [];

  constructor(private readonly request: APIRequestContext) {}

  // ---------- raw requests ----------

  auth(username = ADMIN.username, password = ADMIN.password): Promise<APIResponse> {
    return this.request.post('/auth', { data: { username, password } });
  }

  // POST /booking. A successful booking is remembered and deleted after the test, unless autoDelete is false.
  async create(booking: unknown, { autoDelete = true } = {}): Promise<APIResponse> {
    const res = await this.request.post('/booking', { data: booking });
    if (autoDelete && res.ok()) this.created.push((await res.json()).bookingid);
    return res;
  }

  get(id: number | string): Promise<APIResponse> {
    return this.request.get(`/booking/${id}`);
  }

  listByName(firstname: string, lastname: string): Promise<APIResponse> {
    return this.request.get('/booking', { params: { firstname, lastname } });
  }

  update(id: number, booking: Booking, token?: string): Promise<APIResponse> {
    return this.request.put(`/booking/${id}`, { data: booking, headers: authHeader(token) });
  }

  patch(id: number, fields: Partial<Booking>, token?: string): Promise<APIResponse> {
    return this.request.patch(`/booking/${id}`, { data: fields, headers: authHeader(token) });
  }

  delete(id: number | string, token?: string): Promise<APIResponse> {
    return this.request.delete(`/booking/${id}`, { headers: authHeader(token) });
  }

  // DELETE /booking/{id} with a fresh admin token; returns the raw response.
  async deleteAsAdmin(id: number | string): Promise<APIResponse> {
    return this.delete(id, await this.token());
  }

  // ---------- steps that must succeed ----------

  // Logs in as admin and returns a non-empty token.
  async token(): Promise<string> {
    const res = await this.auth();
    await this.expectStatus(res, 200);
    const { token } = await res.json();
    expect(token, 'auth should return a token').toEqual(expect.any(String));
    expect(token.length, 'token is not empty').toBeGreaterThan(0);
    return token;
  }

  // Creates a booking: 200, a numeric id, and the response echoes the sent data. Returns the id.
  async createBooking(booking: Booking = newBooking(), { autoDelete = true } = {}): Promise<number> {
    const res = await this.create(booking, { autoDelete });
    await this.expectStatus(res, 200);
    const body = await res.json();
    expect(body.bookingid).toEqual(expect.any(Number));
    expect(body.booking).toEqual(booking);
    return body.bookingid;
  }

  // Reads a booking that must exist (200) and returns it.
  async getBooking(id: number): Promise<Booking> {
    const res = await this.get(id);
    await this.expectStatus(res, 200);
    return res.json();
  }

  // Deletes a booking with a valid token and checks it succeeded (any 2xx).
  // The API answers 201 Created here instead of 200/204: that is BUG-API-05, covered by its own test.
  async deleteBooking(id: number, token: string) {
    const res = await this.delete(id, token);
    expect(res.ok(), `DELETE /booking/${id} succeeded, got ${res.status()}`).toBeTruthy();
  }

  // Adds a booking to the cleanup list, so cleanup() deletes it (for bookings created with autoDelete: false).
  deleteLater(id: number) {
    this.created.push(id);
  }

  // Deletes every booking created through this client. Called by the `api` fixture after each test.
  async cleanup() {
    if (!this.created.length) return;
    const token = await this.token();
    for (const id of this.created.splice(0)) await this.delete(id, token);
  }

  // ---------- assertions ----------

  // The response has this status, or one of these statuses.
  async expectStatus(res: APIResponse, status: number | number[]) {
    if (Array.isArray(status)) expect(status, `${res.url()}`).toContain(res.status());
    else expect(res.status(), `${res.url()}`).toBe(status);
  }

  // The response has this status and exactly this JSON body.
  async expectResponse(res: APIResponse, status: number, body: unknown) {
    await this.expectStatus(res, status);
    expect(await res.json()).toEqual(body);
  }

  // Login was refused: body is {"reason":"Bad credentials"} and there is no token.
  async expectBadCredentials(res: APIResponse) {
    const body = await res.json();
    expect(body).toEqual({ reason: 'Bad credentials' });
    expect(body.token).toBeUndefined();
  }

  // GET /booking/{id} returns 200 and exactly this booking.
  async expectBooking(id: number, expected: Booking) {
    expect(await this.getBooking(id)).toEqual(expected);
  }

  // The booking still exists: GET /booking/{id} returns 200.
  async expectBookingExists(id: number) {
    await this.expectStatus(await this.get(id), 200);
  }

  // The booking does not exist: GET /booking/{id} returns 404.
  async expectBookingMissing(id: number) {
    await this.expectStatus(await this.get(id), 404);
  }

  // Search by first and last name finds this booking id.
  async expectFoundByName(id: number, firstname: string, lastname: string) {
    const res = await this.listByName(firstname, lastname);
    expect(await res.json()).toContainEqual({ bookingid: id });
  }

  // Search by first and last name does not find this booking id.
  async expectNotFoundByName(id: number, firstname: string, lastname: string) {
    const res = await this.listByName(firstname, lastname);
    expect(await res.json()).not.toContainEqual({ bookingid: id });
  }
}

function authHeader(token?: string): Record<string, string> {
  return token ? { Cookie: `token=${token}` } : {};
}
