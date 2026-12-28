import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { paintCode } from "./paint-code";

const looks = (path: string, code: string) => paintCode(path, code).flat().filter(({ look }) => look).map(({ look, text }) => `${look}: ${text}`);
const unpainted = (path: string, code: string) => paintCode(path, code).map((line) => line.map(({ text }) => text).join("")).join("\n");

describe("paintCode", () => {
  it("knows comments, texts, keywords and numbers", () => {
    expect(looks("a.ts", 'const a = "// no"; // yes 1')).toEqual(["word: const", 'text: "// no"', "note: // yes 1"]);
    expect(looks("a.ts", "Buffer.from(`x\ny`, 0x1f)")).toEqual(["text: `x", "text: y`", "number: 0x1f"]);
    expect(looks("a.py", "def f(): # it's 1\n  return None")).toEqual(["word: def", "note: # it's 1", "word: return", "word: None"]);
    expect(looks("a.sql", "SELECT 'it''s' -- all")).toEqual(["word: SELECT", "text: 'it''s'", "note: -- all"]);
    expect(looks("a.css", "--gold: #855707;")).toEqual(["word: --gold", "number: #855707"]);
    expect(looks("README.md", "# Hi\n[a](b)")).toEqual(["head: # Hi", "word: (b)"]);
    expect(looks("notes.txt", "const a = 1")).toEqual([]);
  });

  it("counts lines like GitHub does", () => {
    expect(paintCode("a.ts", "one\ntwo\n")).toHaveLength(2);
    expect(paintCode("a.ts", "one\n\n")).toHaveLength(2);
    expect(paintCode("a.ts", "")).toHaveLength(1);
    expect(paintCode("a.ts", "/* a\nb */\n")).toHaveLength(2);
  });

  it("never changes the code itself", () => {
    for (const name of readdirSync("lib").filter((name) => name.endsWith(".ts"))) {
      const code = readFileSync(`lib/${name}`, "utf8").replaceAll("\r\n", "\n");
      expect(unpainted(name, code), name).toBe(code.replace(/\n$/, ""));
    }
  });

  it("can't be frozen by a file that's made for it", () => {
    for (const piece of ["/*", "`", '"', "'", "<!--", "'\\", '"\\', "`\\", "](", '"""']) {
      for (const path of ["a.ts", "a.py", "a.css", "a.html", "a.md"]) {
        const start = performance.now();
        paintCode(path, piece.repeat(50_000 / piece.length));
        expect(performance.now() - start, `${piece} in ${path}`).toBeLessThan(2000);
      }
    }
  }, 30_000);
});
