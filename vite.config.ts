import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // La política de seguridad no admite fuentes ni imágenes incrustadas.
  build: { outDir: "dist", assetsInlineLimit: 0 },
  // Vitest comparte este archivo: la carpeta de Playwright va por separado.
  ...{ test: { include: ["tests/**/*.test.ts"] } },
});
