import { paintCode } from "@/lib/paint-code";

// Code with line numbers and colours. The code comes from strangers, so it's only ever shown as text, never as HTML.
export function CodeView({ path, code }: { path: string; code: string }) {
  return (
    <ol className="code-view py-3">
      {paintCode(path, code).map((line, i) => (
        <li key={i} value={i + 1}>
          <span>{line.map(({ look, text }, i) => (look ? <span key={i} className={look}>{text}</span> : text))}{"\n"}</span>
        </li>
      ))}
    </ol>
  );
}
