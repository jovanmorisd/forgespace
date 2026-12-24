"use client";

import { useEffect, useState } from "react";
import { loadModels } from "@/app/dashboard/keys/actions";
import type { ModelKind } from "@/lib/list-models";
import { input } from "./form-styles";

export type KeyChoice = { id: string; name: string };

// Remembers which key and model are chosen, and loads the models that key can use.
export function useModelChoice(lastKeyId: string, lastModel: string, kind: ModelKind = "chat") {
  const [keyId, setKeyId] = useState(lastKeyId);
  const [model, setModel] = useState(lastModel);
  const [loaded, setLoaded] = useState<{ keyId: string; models: string[]; problem?: string }>();

  useEffect(() => {
    let isOld = false; // another key was chosen before this list arrived
    loadModels(keyId, kind).then((list) => {
      if (!isOld) setLoaded({ keyId, ...list });
    });
    return () => {
      isOld = true;
    };
  }, [keyId, kind]);

  return { keyId, setKeyId, model, setModel, list: loaded?.keyId === keyId ? loaded : undefined };
}

export function ModelPicker({ keys, choice }: { keys: KeyChoice[]; choice: ReturnType<typeof useModelChoice> }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium">
        Key
        <select
          value={choice.keyId}
          onChange={(e) => {
            choice.setKeyId(e.target.value);
            choice.setModel(""); // another provider has other models
          }}
          className={input}
        >
          {keys.map((key) => (
            <option key={key.id} value={key.id}>{key.name}</option>
          ))}
        </select>
      </label>
      <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium">
        Model
        <input
          value={choice.model}
          onChange={(e) => choice.setModel(e.target.value)}
          list="models"
          autoComplete="off"
          spellCheck={false}
          placeholder={choice.list ? "Click to choose, or type to search" : "Loading models…"}
          className={input}
        />
        <datalist id="models">
          {choice.list?.models.map((name) => <option key={name} value={name} />)}
        </datalist>
      </label>
    </div>
  );
}

export const problemText = (error: Error) =>
  error instanceof TypeError // what browsers report when the connection breaks
    ? "The connection was lost. Check your internet, then refresh the page to see what was saved."
    : error.message;

// What went wrong with the last answer, or else with loading the models.
export function AnswerProblem({ error, choice }: { error?: Error; choice: ReturnType<typeof useModelChoice> }) {
  const problem = error ? problemText(error) : choice.list?.problem;
  return problem && <p role="alert" className="text-sm break-words text-danger">{problem}</p>;
}
