// Gives code its colours. It doesn't understand the code: it only knows what comments, texts, keywords and numbers look
// like in most languages.
// shortcut: a keyword inside normal words gets a colour too, take a real highlighter like Shiki when that bothers someone
export type Look = "note" | "text" | "word" | "number" | "head"; // see the colours in app/globals.css
export type Line = { look?: Look; text: string }[];

// A file can be made to freeze the page: if the end of something is missing, the search for it starts again at every letter.
// So comments that are never closed go on until the end of the file, and texts in quotes are at most 1000 letters long.
const END = "(?![^])";
const blockNote = String.raw`/\*[^]*?(?:\*/|${END})`;
const quoted = String.raw`"(?:\\.|[^"\\\n]){0,1000}"|'(?:\\.|[^'\\\n]){0,1000}'`;
const number = String.raw`\b\d[\w.]*`;
const anyOf = (words: string) => String.raw`(?<![.$-])\b(?:${words.replaceAll(" ", "|")})\b(?!-)`;

const rules = (looks: Partial<Record<Look, string>>, flags = "gm") =>
  new RegExp(Object.entries(looks).map(([look, shape]) => `(?<${look}>${shape})`).join("|"), flags);

const languages: [files: RegExp, rules: RegExp][] = [
  [
    /\.(?:[cm]?[jt]sx?|json[c5]?|java|kts?|c|h|cc|cpp|hpp|cs|go|rs|swift|dart|php|scala|gradle|proto|prisma|glsl|wgsl)$/i,
    rules({
      note: `${blockNote}|//.*`,
      text: `${quoted}|\`(?:\\\\[^]|[^\`\\\\])*(?:\`|\\\\?${END})`,
      word: anyOf(
        "import export from default const let var function return if else for of in while do new async await try catch finally throw throws type interface enum extends implements as typeof instanceof keyof satisfies null undefined nil true false void class this super switch case break continue static public private protected readonly abstract final override package namespace using struct impl trait fn pub mut match func defer fun foreach echo int float double bool boolean char long unsigned",
      ),
      number,
    }),
  ],
  [
    /(?:\.(?:py|rb|sh|bash|zsh|ps1|ya?ml|toml|r|jl|exs?|tf|ini|conf|env[\w.]*|gitignore)|(?:^|\/)(?:Dockerfile|Makefile))$/i,
    rules({
      note: String.raw`(?<!\S)#.*`,
      text: `"""[^]*?(?:"""|${END})|'''[^]*?(?:'''|${END})|${quoted}`,
      word: anyOf(
        "import from as def class return if elif else for in while with try except finally raise pass break continue lambda yield async await not and or is None True False true false null nil self global nonlocal del function do done then fi case esac end module require unless begin rescue export local echo",
      ),
      number,
    }),
  ],
  [
    /\.(?:sql|lua|hs)$/i,
    rules(
      {
        note: `--.*|${blockNote}`,
        text: "'(?:''|[^'])*'",
        word: anyOf(
          "create table alter add drop column policy on for to using with check select insert update delete from where and or not null primary foreign key references default index function returns return language as begin end if then else raise grant revoke execute security definer set values into is in exists constraint unique cascade enable row level trigger before after each declare limit order group by desc asc join left inner outer distinct union having case when local",
        ),
        number,
      },
      "gim",
    ),
  ],
  [/\.(?:css|scss|less)$/i, rules({ note: blockNote, text: quoted, word: String.raw`@[\w-]+|--[\w-]+`, number: String.raw`#[\da-f]{3,8}\b|\b\d[\d.]*(?:[a-z]+|%)?` }, "gim")],
  [/\.(?:html?|xml|svg|vue|svelte)$/i, rules({ note: `<!--[^]*?(?:-->|${END})`, text: quoted, word: String.raw`</?[\w:-]+|/?>` })],
  [/\.mdx?$/i, rules({ head: "^#{1,6} .*", text: "`[^`\\n]+`", word: String.raw`(?<=\])\([^)\n]{0,1000}\)` })],
];

// The file as lines, and every line as pieces with their look.
export function paintCode(path: string, code: string): Line[] {
  const lines: Line[] = [[]];
  const add = (piece: string, look?: Look) =>
    piece.split("\n").forEach((text, i) => {
      if (i) lines.push([]);
      if (text) lines.at(-1)!.push({ look, text });
    });

  const shapes = languages.find(([files]) => files.test(path))?.[1];
  let done = 0;
  for (const match of shapes ? code.matchAll(shapes) : []) {
    add(code.slice(done, match.index));
    add(match[0], Object.keys(match.groups!).find((look) => match.groups![look] !== undefined) as Look);
    done = match.index + match[0].length;
  }
  add(code.slice(done));
  if (lines.length > 1 && !lines.at(-1)!.length) lines.pop(); // a line break at the very end starts no new line
  return lines;
}
