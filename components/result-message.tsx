import type { ActionResult } from "@/lib/action-result";

// Shows what a form action reported. The role makes screen readers read it out loud.
export function ResultMessage({ result }: { result?: ActionResult }) {
  if (!result) return null;
  return (
    <p
      role={result.ok ? "status" : "alert"}
      className={`text-sm break-words ${result.ok ? "text-ok" : "text-danger"}`}
    >
      {result.message}
    </p>
  );
}
