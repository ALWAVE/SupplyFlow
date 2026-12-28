import { defineConfig } from '@playwright/test'

const local = 'http://127.0.0.1:4186'
export default defineConfig({
  workers: 2,
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  use: {
    baseURL: process.env.DEMO_URL || local,
    locale: 'ru-RU',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1487, height: 1058 } } },
    { name: 'firefox', use: { browserName: 'firefox', viewport: { width: 1280, height: 800 } } },
    { name: 'webkit', use: { browserName: 'webkit', viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: process.env.DEMO_URL ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 4186 --strictPort',
    url: local,
    reuseExistingServer: !process.env.CI,
  },
})
