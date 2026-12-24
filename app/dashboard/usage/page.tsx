import type { Metadata } from "next";
import { Suspense } from "react";
import { seconds, tokensPerSecond, type CallStats } from "@/lib/call-stats";
import { dayAndTime } from "@/lib/dates";
import { logDbError } from "@/lib/log";
import { providers, type Provider } from "@/lib/providers";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Usage · ForgeSpace" };

type CallRow = CallStats & { id: number; provider: Provider; error_code: number | null; created_at: string };

export default function Usage() {
  return (
    <div className="flex flex-col gap-8 py-10">
      <section className="flex flex-col gap-2">
        <h1 className="title text-4xl">Usage</h1>
        <p className="max-w-2xl leading-7 text-soft">
          Your last 100 AI calls. Tokens are the word pieces a provider counts and bills. Your questions and answers
          aren&apos;t part of this log.
        </p>
      </section>
      <Suspense fallback={<p className="text-soft">Loading your usage…</p>}>
        <Calls />
      </Suspense>
    </div>
  );
}

async function Calls() {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("model_calls")
    .select("id, provider, model, status, error_code, input_tokens, output_tokens, first_token_ms, total_ms, created_at")
    .order("id", { ascending: false })
    .limit(100);

  if (error) {
    logDbError("usage: list", error);
    return <p role="alert" className="text-danger">Couldn&apos;t load your usage. Please refresh the page.</p>;
  }
  const calls = data as CallRow[];
  if (!calls.length) return <p className="text-soft">No AI calls yet. They appear here once you make a plan or start a chat.</p>;

  const result = (call: CallRow) =>
    call.status === "ok" ? "OK" : call.status === "stopped" ? "Stopped" : `Failed${call.error_code ? ` (${call.error_code})` : ""}`;

  return (
    <div className="card overflow-x-auto px-5 py-2">
      <table className="w-full text-left text-sm whitespace-nowrap [&_td]:border-t [&_td]:border-line [&_td]:py-3 [&_td]:pr-6 [&_th]:py-3 [&_th]:pr-6 [&_th]:font-medium [&_th]:text-soft">
        <thead>
          <tr>
            <th scope="col">When (UTC)</th>
            <th scope="col">Model</th>
            <th scope="col">Result</th>
            <th scope="col">Tokens in</th>
            <th scope="col">Tokens out</th>
            <th scope="col">First word</th>
            <th scope="col">Total time</th>
            <th scope="col">Tokens/s</th>
          </tr>
        </thead>
        <tbody>
          {calls.map((call) => (
            <tr key={call.id}>
              <td>{dayAndTime(call.created_at)}</td>
              <td>{call.model}<span className="block text-soft">{providers[call.provider]}</span></td>
              <td>{result(call)}</td>
              <td>{call.input_tokens ?? "–"}</td>
              <td>{call.output_tokens ?? "–"}</td>
              <td>{call.first_token_ms === null ? "–" : seconds(call.first_token_ms)}</td>
              <td>{seconds(call.total_ms)}</td>
              <td>{tokensPerSecond(call) ?? "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
