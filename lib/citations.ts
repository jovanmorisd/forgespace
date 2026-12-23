// A passage of a document. An answer names it by its number, like [2].
export type Source = { number: number; name: string; page: number; text: string };

// Takes a text apart at its marks: "Rinse it [1, 2]." becomes ["Rinse it ", 1, 2, "."]. Some models write 【1】 instead.
export const splitMarks = (text: string) =>
  text
    .split(/([[【]\d{1,2}(?:\s*,\s*\d{1,2})*[\]】])/) // the round brackets keep the marks, at every second place
    .flatMap((part, i): (string | number)[] => (i % 2 ? part.match(/\d+/g)!.map(Number) : [part]));

export function citedIn(text: string, sources: Source[]) {
  const parts = splitMarks(text);
  return sources.filter((source) => parts.includes(source.number));
}

export const withoutMarks = (text: string) => splitMarks(text).filter((part) => typeof part === "string").join("");

// Merges several lists of results: first the best of each list, then the second best, and so on.
// The scores of different models can't be compared, but places can.
export function takeTurns<T extends { id: number }>(lists: T[][], count: number) {
  const chosen = new Map<number, T>();
  for (let place = 0; place < count; place++) {
    for (const list of lists) if (list[place] && chosen.size < count) chosen.set(list[place].id, list[place]);
  }
  return [...chosen.values()];
}
