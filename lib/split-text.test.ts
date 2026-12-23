import { describe, expect, it } from "vitest";
import { PIECE_SIZE, splitPages } from "./split-text";

const words = (count: number) => Array.from({ length: count }, (_, i) => `word${i}`).join(" ");
const textOf = (pages: string[]) => splitPages(pages).map((piece) => piece.content);

describe("splitPages", () => {
  it("keeps short pages whole, remembers their number and skips empty ones", () => {
    expect(splitPages(["First page.", " \n ", "Third\npage."])).toEqual([
      { page: 1, content: "First page." },
      { page: 3, content: "Third\npage." },
    ]);
  });

  it("loses no word of a long page and never makes a piece too big", () => {
    const pieces = textOf([words(2000)]);
    expect(pieces.length).toBeGreaterThan(5);
    expect(pieces.every((piece) => piece.length <= PIECE_SIZE)).toBe(true);
    expect(new Set(pieces.join(" ").split(" "))).toEqual(new Set(words(2000).split(" "))); // no word lost or cut in half
  });

  it("repeats the end of a piece at the start of the next one", () => {
    const [first, second] = textOf([words(400)]);
    const lastWords = first.slice(-60);
    expect(second.slice(0, 210)).toContain(lastWords.slice(lastWords.indexOf(" ") + 1));
  });

  it("cuts after a sentence if it can", () => {
    const text = `${"a".repeat(700)} end of it. ${"b ".repeat(600)}`;
    expect(textOf([text])[0]).toMatch(/end of it\.$/);
  });

  it("cuts text without spaces too, and never leaves half an emoji", () => {
    for (const text of ["漢".repeat(5000), "👍".repeat(3000), "x" + "👍".repeat(3000)]) {
      const pieces = textOf([text]);
      expect(pieces.every((piece) => piece.length <= PIECE_SIZE && piece.isWellFormed())).toBe(true);
      expect(pieces.join("").length).toBeGreaterThanOrEqual(text.length);
    }
  });

  it("removes control characters and extra space", () => {
    expect(textOf(["a\u0000b \t  c\r\n\n\n  d\u0007"])).toEqual(["a b c\nd"]);
  });
});
