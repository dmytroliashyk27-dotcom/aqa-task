// All saucedemo users share one password. Set in .env; playwright.config.ts checks it is present.
const PASSWORD = process.env.UI_PASSWORD!;

export const USERS = {
  standard: { username: process.env.UI_USERNAME!, password: PASSWORD },
  lockedOut: { username: 'locked_out_user', password: PASSWORD },
} as const;

export const WRONG_PASSWORD = 'wrong_password';

// Exact error texts on the login page.
export const LOGIN_ERRORS = {
  lockedOut: 'Epic sadface: Sorry, this user has been locked out.',
  wrongCredentials: 'Epic sadface: Username and password do not match any user in this service',
  usernameRequired: 'Epic sadface: Username is required',
  passwordRequired: 'Epic sadface: Password is required',
  notLoggedIn: "Epic sadface: You can only access '/inventory.html' when you are logged in.",
} as const;

// Expected message when checking out an empty cart (BUG-UI-01: today there is none).
export const EMPTY_CART_MESSAGE = 'Your cart is empty';

export const CUSTOMER ={ firstName: 'Andriy', lastName: 'Tester', postalCode: '79000' } as const;

// Catalog snapshot for standard_user (used to assert sorting and totals).
export const PRODUCTS = {
  backpack: { id: 'sauce-labs-backpack', name: 'Sauce Labs Backpack', price: 29.99 },
  bikeLight: { id: 'sauce-labs-bike-light', name: 'Sauce Labs Bike Light', price: 9.99 },
  boltTShirt: { id: 'sauce-labs-bolt-t-shirt', name: 'Sauce Labs Bolt T-Shirt', price: 15.99 },
  fleeceJacket: { id: 'sauce-labs-fleece-jacket', name: 'Sauce Labs Fleece Jacket', price: 49.99 },
  onesie: { id: 'sauce-labs-onesie', name: 'Sauce Labs Onesie', price: 7.99 },
} as const;

export type Product = (typeof PRODUCTS)[keyof typeof PRODUCTS];

export const TAX_RATE = 0.08;

// Price as the UI shows it: 7.99 -> "$7.99".
export const formatPrice = (price: number): string => `$${price.toFixed(2)}`;
