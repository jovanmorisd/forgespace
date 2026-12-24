"use client";

import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { button } from "./form-styles";
import type { Painting } from "./scenes/painting";
import type { startStage } from "./scenes/stage";

type Options = Parameters<typeof startStage>[2];
type Started = { setPaused: (paused: boolean) => void; setCount?: (count: number) => void; stop: () => void };

// Two kinds of scenes: built from 3D shapes (stage.ts), or painted pixel by pixel (painting.ts).
async function build(scene: Promise<{ createShow: Parameters<typeof startStage>[1] }>) {
  const [{ startStage }, { createShow }] = await Promise.all([import("./scenes/stage"), scene]);
  return (box: HTMLElement, options: Options): Started => startStage(box, createShow, options);
}
async function paint(scene: Promise<{ painting: Painting }>) {
  const [{ startPainting }, { painting }] = await Promise.all([import("./scenes/painting"), scene]);
  return (box: HTMLElement, options: Options): Started => startPainting(box, painting, options);
}

// This code is big, so it loads only after the page is there, and only for a scene that's nearly on screen.
const scenes = {
  city: () => build(import("./scenes/city")),
  planets: () => build(import("./scenes/planets")),
  forge: () => paint(import("./scenes/forge")),
  valley: () => paint(import("./scenes/valley")),
  pond: () => paint(import("./scenes/pond")),
};

type Props = {
  name: keyof typeof scenes;
  still: ReactNode; // what to show where live scenes don't work
  canPause?: boolean; // adds a Pause button, for a scene that never stops by itself. People must be able to stop it.
  isPaused?: boolean; // for a scene that somebody else starts and stops (backdrop.tsx)
  count?: number; // how many projects you have
};

// A live scene. It's decoration: screen readers skip it, and the words next to it say everything.
export function Scene({ name, still, canPause, isPaused, count = 0 }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const scene = useRef<Started>(null);
  const [look, setLook] = useState<"waiting" | "live" | "still">("waiting");
  const [isStopped, setIsStopped] = useState(false); // with our own Pause button
  const stands = isPaused ?? isStopped;
  const startsStill = useEffectEvent(() => isPaused ?? matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    let isGone = false;
    let stop = () => {};
    const start = async () => {
      try {
        const begin = await scenes[name]();
        if (isGone) return;
        const isStill = startsStill();
        scene.current = begin(box.current!, {
          isStill,
          onReady: () => setLook("live"),
          onLost: () => {
            stop();
            setLook("still");
          },
        });
        stop = scene.current.stop;
        setIsStopped(isStill);
      } catch {
        if (!isGone) setLook("still");
      }
    };
    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        nearby.disconnect();
        start();
      },
      { rootMargin: "400px" },
    );
    nearby.observe(box.current!);
    return () => {
      isGone = true;
      nearby.disconnect();
      stop();
      setLook("waiting"); // Next.js keeps a page you left, and starts this again when you come back
    };
  }, [name]);

  useEffect(() => {
    if (look === "live") scene.current?.setPaused(stands);
  }, [look, stands]);
  useEffect(() => {
    if (look === "live") scene.current?.setCount?.(count);
  }, [look, count]);

  return (
    <>
      <div ref={box} aria-hidden="true" className={`absolute inset-0 transition-opacity duration-700 ${look === "live" ? "" : "opacity-0"}`} />
      {look === "still" && still}
      <noscript>{still}</noscript>
      {canPause && look === "live" && (
        <button type="button" onClick={() => setIsStopped(!isStopped)} className={`${button} btn-quiet absolute right-2 bottom-4 text-sm`}>
          {isStopped ? "Play" : "Pause"}
        </button>
      )}
    </>
  );
}
