import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { FormattedAnswer } from "./markdown";

const show = (text: string, linkTo?: (number: number) => string | undefined) =>
  renderToStaticMarkup(createElement(FormattedAnswer, { text, isStreaming: false, linkTo }));
const onlyPassage1 = (number: number) => (number === 1 ? "passage-1" : undefined);

it("links the numbers of known passages, and nothing in code", () => {
  const html = show("Rinse it [1]. Invented [77]. `arr[1]`", onlyPassage1);
  expect(html.match(/href="[^"]*"/g)).toEqual(['href="#passage-1"']);
  expect(html).toContain("[77]");
  expect(html).toContain("arr[1]");
});

it("never lets an answer about documents link to another website, whatever a tricked model writes", () => {
  const tricks = [
    "[log in](https://attacker.invalid/a)",
    "[log in][x]\n\n[x]: https://attacker.invalid/b",
    "See [1].\n\n[1]: https://attacker.invalid/c",
    "https://attacker.invalid/d and <https://attacker.invalid/e>",
    '<a href="https://attacker.invalid/f">log in</a>',
    "![x](https://attacker.invalid/g)",
    "[![x](https://attacker.invalid/h)](https://attacker.invalid/i)",
    "| a |\n|---|\n| [log in](https://attacker.invalid/j) |",
  ];
  for (const trick of tricks) expect(show(trick, onlyPassage1), trick).not.toMatch(/<[^>]+(href|src)="?[^"#]/);
  expect(show(tricks[0], onlyPassage1)).toContain("(https://attacker.invalid/a)"); // but it shows where the link goes
  expect(show(tricks[0])).toContain('href="https://attacker.invalid/a"'); // normal chats keep their links
});
