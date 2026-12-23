import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { createDatabase } from "../../e2e/database.mjs";

// The same script you paste into Supabase, here on a database in memory. It runs with every `npm test`.
test("nobody can see or touch someone else's data", { timeout: 60_000 }, async () => {
  const db = await createDatabase();
  const results = await db.exec(readFileSync(new URL("rls_isolation.sql", import.meta.url), "utf8"));
  expect(results.at(-1)?.rows).toEqual([{ result: "ALL ISOLATION TESTS PASSED" }]);
  await db.close();
});
