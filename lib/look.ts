// How the app looks for you. This device remembers it (localStorage), and it stands on <html> as data-theme, data-backdrop
// and data-moves, so both CSS and our scenes can see it. A small script in app/layout.tsx puts it there before anything is painted.

export const backdrops = [
  { id: "forge", name: "Forge" },
  { id: "valley", name: "Valley" },
  { id: "pond", name: "Pond" },
  { id: "city", name: "City" },
  { id: "planets", name: "Planets" },
  { id: "blueprint", name: "Blueprint" },
  { id: "plain", name: "Plain" },
] as const;
export type BackdropId = (typeof backdrops)[number]["id"];

export function saveLook(name: "theme" | "backdrop" | "moves", value: string) {
  document.documentElement.dataset[name] = value;
  try {
    localStorage.setItem(name, value);
  } catch {} // the browser doesn't let us save anything: then it's only for now
}

// Only for development, where React clears <html>'s attributes once. Same logic as the script in app/layout.tsx.
export function putLookBack() {
  const { dataset } = document.documentElement;
  if (dataset.theme) return;
  const read = (name: string) => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  };
  const theme = read("theme");
  const backdrop = read("backdrop");
  dataset.theme = theme === "light" || theme === "dark" ? theme : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  dataset.backdrop = backdrops.some(({ id }) => id === backdrop) ? backdrop! : "forge";
  dataset.moves = read("moves") ?? (matchMedia("(prefers-reduced-motion: reduce)").matches ? "no" : "yes");
}
