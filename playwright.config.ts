import { defineConfig } from '@playwright/test'

const local = 'http://127.0.0.1:4173'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  use: {
    baseURL: process.env.DEMO_URL || local,
    channel: process.env.BROWSER_CHANNEL,
    locale: 'ru-RU',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1487, height: 1058 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: process.env.DEMO_URL ? undefined : {
    command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort',
    url: local,
    reuseExistingServer: !process.env.CI,
  },
})
