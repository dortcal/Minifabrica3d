import { defineConfig, devices } from '@playwright/test';

// CHROMIUM_PATH permite usar un Chrome ya instalado (p. ej. Chrome for Testing) en vez del de Playwright.
const executablePath = process.env.CHROMIUM_PATH || undefined;

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  reporter: [['list']],
  outputDir: 'salida/e2e',
  use: {
    baseURL: 'http://localhost:4173/',
    launchOptions: { executablePath, args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] },
    acceptDownloads: true,
  },
  webServer: { command: 'npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: true },
  projects: [
    { name: 'ordenador', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 800 } } },
    { name: 'tablet', use: { ...devices['Desktop Chrome'], viewport: { width: 820, height: 1180 }, hasTouch: true } },
  ],
});
