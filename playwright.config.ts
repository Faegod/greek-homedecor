import { defineConfig, devices } from "@playwright/test";

// Os testes de interface ficam em e2e/ e usam o Chrome instalado (channel).
// Os testes de regra de negócio (tests/*.test.ts) continuam no runner do Node.
const porta = 4178;
const base = `http://localhost:${porta}/`;
const chrome = { channel: "chrome" as const };

export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 45_000,
  expect: { timeout: 7_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: base,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // movimento reduzido deixa as transições determinísticas
    contextOptions: { reducedMotion: "reduce" },
    ...chrome,
  },
  projects: [
    {
      name: "computador",
      use: {
        ...devices["Desktop Chrome"],
        ...chrome,
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "celular",
      use: {
        ...devices["Pixel 7"],
        ...chrome,
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: `npx vite build && npx vite preview --port ${porta} --strictPort`,
    url: base,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
