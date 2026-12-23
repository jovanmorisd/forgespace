import Markdown, { RuleType, type MarkdownToJSX } from "markdown-to-jsx/react";
import { Fragment } from "react";
import { splitMarks } from "@/lib/citations";

// Shows a model's answer with headings, lists, tables and code. The answer is untrusted text: it can contain anything.
// `linkTo` is for answers about documents: it turns the number in a mark like [2] into the id of its passage on the page.
export function FormattedAnswer({ text, isStreaming, linkTo }: { text: string; isStreaming: boolean; linkTo?: (number: number) => string | undefined }) {
  return (
    <Markdown
      className="flex flex-col gap-3 leading-7 break-words [&_a]:underline [&_a]:underline-offset-4 [&_code]:rounded [&_code]:bg-black/5 [&_code]:px-1 [&_code]:text-sm dark:[&_code]:bg-white/10 [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:border [&_pre]:border-black/10 [&_pre]:p-4 dark:[&_pre]:border-white/15 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_table]:block [&_table]:overflow-x-auto [&_td]:border [&_td]:border-black/10 [&_td]:px-3 [&_td]:py-1 dark:[&_td]:border-white/15 [&_th]:border [&_th]:border-black/10 [&_th]:px-3 [&_th]:py-1 [&_th]:text-left dark:[&_th]:border-white/15 [&_ul]:list-disc"
      options={{
        forceBlock: true,
        forceWrapper: true, // also around a single paragraph, so it gets the styles above
        disableParsingRawHTML: true,
        optimizeForStreaming: isStreaming,
        disableAutoLink: !!linkTo,
        renderRule: linkTo && ((next, node, renderChildren, state) => renderCited(linkTo, next, node, renderChildren, state)),
        overrides: {
          a: { props: { target: "_blank", rel: "noreferrer" } },
          // Loading an image tells its server the full address. A tricked model could hide your chat in that address.
          img: ({ alt }: { alt?: string }) => <span>[image: {alt || "no description"}]</span>,
        },
      }}
    >
      {text}
    </Markdown>
  );
}

function renderCited(
  linkTo: (number: number) => string | undefined,
  ...[next, node, renderChildren, state]: Parameters<NonNullable<MarkdownToJSX.Options["renderRule"]>>
) {
  // A document can come from anyone, and may trick the model into writing a link. So show where it goes instead of making it clickable.
  if (node.type === RuleType.link) return <span key={state.key}>{renderChildren(node.children, state)} ({node.target})</span>;
  if (node.type !== RuleType.text) return next();
  return (
    <Fragment key={state.key}>
      {splitMarks(node.text).map((part, i) => {
        const id = typeof part === "number" && linkTo(part);
        if (!id) return typeof part === "number" ? `[${part}]` : part;
        return (
          <a key={i} href={`#${id}`} aria-label={`Source ${part}`} onClick={() => document.getElementById(id)?.setAttribute("open", "")}>
            [{part}]
          </a>
        );
      })}
    </Fragment>
  );
}
