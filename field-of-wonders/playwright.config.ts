import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E configuration for «Поле Чудес».
 *
 * By default the production build is served with `vite preview`: that is what gets deployed.
 * (On the dev server React StrictMode double-mounts effects and the drum animation never ends.)
 * Set BASE_URL (with the trailing slash) to test a deployed build, e.g.:
 *   BASE_URL=https://yhtyyar.github.io/pole_chudes/ npx playwright test
 */
export default defineConfig({
  testDir: './e2e/tests',
  fullyParallel: false,       // game state is global — run serially by default
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,                 // single worker to avoid port conflicts
  reporter: [
    ['html', { outputFolder: 'e2e/playwright-report', open: 'never' }],
    ['list'],
  ],

  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:4173/pole_chudes/',
    /* Collect trace on first retry */
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    /* Enough time for animations / drum spin */
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
    /* Locale set to Russian for correct Intl */
    locale: 'ru-RU',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
      // Drum/admin panels use a different (FAB) layout on phones, so only the
      // responsive-friendly specs run here: setup form and UI/UX checks.
      testMatch: /(01-setup|08-ui-ux)\.spec\.ts/,
    },
  ],

  /* Build and serve the app automatically when running locally */
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'npx vite build && npx vite preview --port 4173 --strictPort',
        url: 'http://localhost:4173/pole_chudes/',
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
