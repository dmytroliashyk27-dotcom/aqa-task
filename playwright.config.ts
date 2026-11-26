import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// Local settings from .env (variables are listed in README, "Environment"). Variables already set in the shell or in CI win over the file.
if (existsSync('.env')) process.loadEnvFile('.env');

// Credentials come only from the environment: no defaults in code.
const REQUIRED_ENV = ['UI_USERNAME', 'UI_PASSWORD', 'BOOKER_USER', 'BOOKER_PASSWORD'];
const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
if (missing.length) {
  throw new Error(`Missing env variables: ${missing.join(', ')}. Add them to .env (see README, "Environment").`);
}

export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'ui',
      testDir: './tests/ui',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.UI_BASE_URL ?? 'https://www.saucedemo.com',
        testIdAttribute: 'data-test',
      },
    },
    {
      // Bonus: automated versions of the text test cases in bonus/Test Cases.
      name: 'generated',
      testDir: './bonus/Automated',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.UI_BASE_URL ?? 'https://www.saucedemo.com',
        testIdAttribute: 'data-test',
      },
    },
    {
      name: 'api',
      testDir: './tests/api',
      use: {
        baseURL: process.env.API_BASE_URL ?? 'https://restful-booker.herokuapp.com',
        extraHTTPHeaders: { Accept: 'application/json' },
      },
    },
  ],
});
