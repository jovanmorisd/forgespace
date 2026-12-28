import { afterEach, describe, expect, it, vi } from "vitest";
import { linkOnGitHub, listFiles, readFile } from "./github";

const version = "a".repeat(40);
const reply = (body: BodyInit, init?: ResponseInit) => {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response(body, init));
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
afterEach(() => vi.unstubAllGlobals());

describe("listFiles", () => {
  it("returns the files with their sizes, without folders and linked projects", async () => {
    const tree = [{ path: "app", type: "tree" }, { path: "app/page.tsx", type: "blob", size: 12 }, { path: "other", type: "commit" }];
    const fetch = reply(JSON.stringify({ sha: version, truncated: false, tree }));
    expect(await listFiles("me/app")).toEqual({ version, files: [{ path: "app/page.tsx", size: 12 }], isCutOff: false });
    expect(fetch.mock.calls[0][0]).toBe("https://api.github.com/repos/me/app/git/trees/HEAD?recursive=1");
  });

  it("explains in plain words what went wrong", async () => {
    reply("{}", { status: 404 });
    await expect(listFiles("me/app")).rejects.toThrow("can't find this");
    reply("{}", { status: 409 });
    await expect(listFiles("me/app")).rejects.toThrow("still empty");
    const reset = String(Math.floor(Date.now() / 1000) + 600);
    reply("{}", { status: 403, headers: { "X-RateLimit-Remaining": "0", "X-RateLimit-Reset": reset } });
    await expect(listFiles("me/app")).rejects.toThrow("Try again in 10 minutes");
    reply("{}", { status: 403 });
    await expect(listFiles("me/app")).rejects.toThrow("didn't answer as expected");
    for (const nonsense of ["<html>", "{}", JSON.stringify({ sha: "../..", truncated: false, tree: [] })]) {
      reply(nonsense);
      await expect(listFiles("me/app")).rejects.toThrow("didn't answer as expected");
    }
    vi.stubGlobal("fetch", async () => { throw new TypeError("Failed to fetch"); });
    await expect(listFiles("me/app")).rejects.toThrow("GitHub didn't answer. Check");
  });
});

describe("readFile", () => {
  it("reads exactly the version of the list, also with unusual names", async () => {
    const fetch = reply("one\r\ntwo\n");
    expect(await readFile("me/app", version, "app/[id]/what? #1.ts")).toBe("one\ntwo\n");
    expect(fetch.mock.calls[0][0]).toBe(`https://raw.githubusercontent.com/me/app/${version}/app/%5Bid%5D/what%3F%20%231.ts`);
    expect(linkOnGitHub("me/app", version, "a b.ts")).toBe(`https://github.com/me/app/blob/${version}/a%20b.ts`);
  });

  it("notices files that aren't text", async () => {
    reply(new Uint8Array([137, 80, 78, 71, 0, 0]));
    expect(await readFile("me/app", version, "logo.png")).toBeUndefined();
  });
});
