import type { Metadata } from "next";
import { Suspense } from "react";
import { day } from "@/lib/dates";
import { logDbError } from "@/lib/log";
import { providers, type Provider } from "@/lib/providers";
import { requireUser } from "@/lib/supabase/server";
import { AddKey, SavedKey } from "./forms";

export const metadata: Metadata = { title: "AI keys · ForgeSpace" };

type KeyRow = { id: string; provider: Provider; base_url: string | null; last_four: string; created_at: string };

export default function Keys() {
  return (
    <div className="flex flex-col gap-10 py-10">
      <section className="flex flex-col gap-2">
        <h1 className="title text-4xl">AI keys</h1>
        <p className="max-w-2xl leading-7 text-soft">
          ForgeSpace uses your own AI key, so the provider bills you and never ForgeSpace. Keys are encrypted before
          they&apos;re saved and never shown again, not even to you.
        </p>
      </section>

      <div className="grid items-start gap-10 lg:grid-cols-[3fr_2fr]">
        <section className="flex flex-col gap-4">
          <h2 className="title text-2xl">Your keys</h2>
          <Suspense fallback={<p className="text-soft">Loading your keys…</p>}>
            <SavedKeys />
          </Suspense>
        </section>

        <FreeKeys />
      </div>
    </div>
  );
}

async function SavedKeys() {
  const { supabase } = await requireUser();
  // The encrypted key stays in the database: this page only needs to know that it's there.
  const { data, error } = await supabase
    .from("api_keys")
    .select("id, provider, base_url, last_four, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    logDbError("keys: list", error);
    return <p role="alert" className="text-danger">Couldn&apos;t load your keys. Please refresh the page.</p>;
  }
  const keys = data as KeyRow[];

  return (
    <>
      {keys.length ? (
        <ul className="grid gap-4 sm:grid-cols-2">
          {keys.map((key) => (
            <li key={key.id} className="card flex flex-col gap-2 p-5">
              <SavedKey id={key.id} name={providers[key.provider]} />
              {key.base_url && <p className="text-sm break-all text-soft">{key.base_url}</p>}
              <p className="mt-auto text-sm text-soft">
                {key.last_four && `Ends in ${key.last_four} · `}Added {day(key.created_at)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-soft">No keys yet. Connect your first one below.</p>
      )}
      <AddKey isFirst={!keys.length} />
    </>
  );
}

function FreeKeys() {
  return (
    <section className="flex flex-col gap-3 leading-7 text-soft [&_a]:text-link [&_a]:underline [&_a]:underline-offset-4 [&_code]:text-sm [&_code]:wrap-anywhere [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-foreground">
      <h2 className="title text-2xl text-foreground">No key yet? Start with a free one</h2>
      <ul className="flex flex-col gap-2">
        <li>
          <strong>Google Gemini</strong> (easiest): open <a href="https://aistudio.google.com/apikey">Google AI Studio</a>,
          choose &quot;Create API key&quot;, copy it and paste it under &quot;API key&quot;. On the free plan Google may use what you send to
          improve its products, so keep private things out.
        </li>
        <li>
          <strong>Groq</strong>: create a key at <a href="https://console.groq.com/keys">console.groq.com</a>, choose
          &quot;OpenAI-compatible server&quot; as the provider and enter <code>https://api.groq.com/openai/v1</code>
        </li>
        <li>
          <strong>OpenRouter</strong>: create a key at <a href="https://openrouter.ai/settings/keys">openrouter.ai</a>, choose
          &quot;OpenAI-compatible server&quot; and enter <code>https://openrouter.ai/api/v1</code>
        </li>
        <li>
          <strong>Your own server</strong> (FreeLLMAPI, Ollama, LM Studio): choose &quot;OpenAI-compatible server&quot;. It
          needs a public address that starts with <code>https://</code>
        </li>
      </ul>
      <p>Free limits change often, so check the provider&apos;s page. Using a paid key? Set a spending limit there first.</p>
    </section>
  );
}
