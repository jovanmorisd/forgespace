// Splits a document into pieces small enough to search. Runs in the user's browser.
export type Piece = { page: number; content: string };

export const MAX_PIECES = 1000; // per document
export const PIECE_SIZE = 1200; // characters, about 300 tokens or a few paragraphs
const OVERLAP = 200; // the end of a piece is repeated in the next one, so a thought on the border is whole in one of them

// pages[0] is the text of page 1. A piece never crosses a page, so an answer can always say which page it comes from.
export function splitPages(pages: string[]): Piece[] {
  return pages.flatMap((text, index) => splitText(clean(text)).map((content) => ({ page: index + 1, content })));
}

// Removes what only costs tokens: control characters (the database refuses some), and more than one space or empty line.
function clean(text: string) {
  return text
    .replace(/(?!\n)\p{Cc}/gu, " ")
    .replace(/\s*\n\s*/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .trim();
}

function splitText(text: string) {
  const pieces: string[] = [];
  let start = 0;
  while (text.length - start > PIECE_SIZE) {
    const end = start + placeToCut(text.slice(start, start + PIECE_SIZE));
    pieces.push(text.slice(start, end));

    start = end - OVERLAP;
    const space = text.slice(start, end).search(/\s/);
    if (space >= 0) start += space + 1; // begin with a whole word
  }
  pieces.push(text.slice(start));
  // An emoji is two characters long. If one was cut in half, the leftover half becomes "�": the database refuses it otherwise.
  return pieces.map((piece) => piece.trim().toWellFormed()).filter(Boolean);
}

// After the last sentence, or else the last word. Text without spaces, like Chinese, is cut anywhere.
function placeToCut(part: string) {
  const after = (...marks: string[]) => Math.max(...marks.map((mark) => part.lastIndexOf(mark) + mark.length));
  const places = [after(". ", ".\n", "? ", "?\n", "! ", "!\n", "。"), after(" ", "\n")];
  return places.find((place) => place > part.length / 2) ?? part.length;
}
