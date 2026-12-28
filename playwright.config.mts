import { randomBytes } from "node:crypto";
import { defineConfig } from "@playwright/test";

// Browser tests: `npm run test:browser`. They build the real website and click through it in the Edge or Chrome you
// already have, with pretend versions of Supabase and an AI provider (e2e/fake-services.mjs).
const port = 3100; // not 3000, so `npm run dev` can keep running

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  expect: { timeout: 10_000 }, // six browsers at once open a 3D home page, which can keep a laptop busy for a few seconds
  use: {
    baseURL: `http://localhost:${port}`,
    channel: process.platform === "win32" ? "msedge" : "chrome",
    trace: "retain-on-failure",
    // While something moves, Playwright tries again, and on every retry it scrolls the page. A menu then moves along with
    // its button, and the click misses it. With less motion, menus don't fly in and cards don't lift.
    contextOptions: { reducedMotion: "reduce" },
  },
  webServer: [
    { command: "node e2e/fake-services.mjs", url: "http://127.0.0.1:54321/ready" },
    {
      command: `npx next build && npx next start -p ${port}`,
      url: `http://localhost:${port}`,
      timeout: 180_000,
      // These win over .env.local, so the tests can never reach your real database.
      env: {
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "pretend",
        KEY_ENCRYPTION_SECRET: randomBytes(32).toString("base64"),
        NODE_OPTIONS: `--import=${new URL("e2e/reach-fake-ai.mjs", import.meta.url).href}`,
      },
    },
  ],
});
