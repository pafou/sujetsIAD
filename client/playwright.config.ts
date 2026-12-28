import { defineConfig } from '@playwright/test'

// Serveurs et base propres aux tests : ni l'API (3000) ni le client (5173) de développement ne sont utilisés.
const API_URL = 'http://localhost:3101'
const APP_URL = 'http://localhost:5199'
const outDir = 'node_modules/.e2e-dist'

export default defineConfig({
  testDir: 'e2e',
  workers: 1, // les tests partagent la même base
  timeout: 15_000,
  forbidOnly: !!process.env.CI,
  use: { baseURL: APP_URL, channel: 'chrome', viewport: { width: 1360, height: 1000 }, trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'node --import tsx src/test/e2eServer.ts',
      cwd: '../server',
      url: `${API_URL}/api/v1/health`,
      env: {
        PORT: '3101',
        CORS_ORIGIN: APP_URL,
        DATABASE_URL: process.env.E2E_DATABASE_URL || 'postgresql://localhost:5432/sujetsiad_e2e_test',
      },
    },
    {
      command: `npx vite build --outDir ${outDir} --emptyOutDir && npx vite preview --outDir ${outDir} --port 5199 --strictPort`,
      url: APP_URL,
      env: { VITE_API_URL: API_URL },
    },
  ],
})
