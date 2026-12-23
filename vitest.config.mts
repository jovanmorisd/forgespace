import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["**/*.test.ts"], // the browser tests in e2e/ are called .spec.ts and run with Playwright
    // "@" is our short name for the project folder. Next.js supplies "server-only" itself, so tests borrow its empty stand-in.
    alias: { "@": import.meta.dirname, "server-only": "next/dist/compiled/server-only/empty.js" },
    unstubEnvs: true,
  },
});
