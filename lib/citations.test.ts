import { expect, it } from "vitest";
import { citedIn, splitMarks, takeTurns, withoutMarks } from "./citations";

it("takes a text apart at its marks", () => {
  expect(splitMarks("Rinse it [1, 2]. Dry it[3]【4】")).toEqual(["Rinse it ", 1, 2, ". Dry it", 3, "", 4, ""]);
  expect(splitMarks("No marks: [a], [], [2026], [1](x")).toEqual(["No marks: [a], [], [2026], ", 1, "(x"]);
  expect(splitMarks("")).toEqual([""]);
});

it("keeps only the passages an answer names, and ignores invented numbers", () => {
  const sources = [1, 2, 3].map((number) => ({ number, name: "a.pdf", page: number, text: "" }));
  expect(citedIn("First [3], then [1], and [9] or 2.", sources).map(({ number }) => number)).toEqual([1, 3]);
  expect(citedIn("I couldn't find it.", sources)).toEqual([]);
});

it("removes the marks: in the next question the numbers mean other passages", () => {
  expect(withoutMarks("Rinse it [1][2]. Done [3, 4].")).toBe("Rinse it . Done .");
});

it("takes the best of every list first, each passage once", () => {
  const list = (...ids: number[]) => ids.map((id) => ({ id }));
  const merge = (lists: { id: number }[][], count = 4) => takeTurns(lists, count).map(({ id }) => id);
  expect(merge([list(1, 2, 3), list(9, 1, 8)])).toEqual([1, 9, 2, 3]);
  expect(merge([list(1, 2, 3, 4, 5, 6)])).toEqual([1, 2, 3, 4]);
  expect(merge([list(1), list(), list(7, 8)], 8)).toEqual([1, 7, 8]);
  expect(merge([])).toEqual([]);
});
