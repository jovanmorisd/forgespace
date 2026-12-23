import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Next.js supplies "server-only" itself, so tests borrow its empty stand-in.
    alias: { "server-only": "next/dist/compiled/server-only/empty.js" },
    unstubEnvs: true,
  },
});
