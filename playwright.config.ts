import { defineConfig, devices } from '@playwright/test'

const externalServer = process.env.MARVELLEAGUE_E2E_URL

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: externalServer ?? 'http://localhost:4174' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: externalServer ? undefined : { command: 'node node_modules/vite/bin/vite.js preview --configLoader native --port 4174 --strictPort', url: 'http://localhost:4174', reuseExistingServer: false },
})
