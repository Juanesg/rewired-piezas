import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "pruebas-e2e",
  timeout: 120_000,
  expect: { timeout: 30_000 },
  workers: 1,
  use: { channel: "chrome", locale: "es-CO", viewport: { width: 1440, height: 1000 } },
});
