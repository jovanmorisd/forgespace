"use client";

import { useEffect, useRef, useState } from "react";
import { button } from "./form-styles";
import { StillScene } from "./still-scene";

// The 3D code is big, so it loads only after the page is there, and only for a scene that's nearly on screen.
const shows = { city: () => import("./scenes/city"), planets: () => import("./scenes/planets") };

// A live 3D scene. It's decoration: screen readers skip it, and the words next to it say everything.
// `canPause`: for a scene that never stops by itself. People must be able to stop it.
export function Scene({ name, stillClassName, canPause }: { name: keyof typeof shows; stillClassName: string; canPause?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<{ setPaused: (paused: boolean) => void }>(null);
  const [look, setLook] = useState<"waiting" | "live" | "still">("waiting"); // still: 3D doesn't work here, so show a picture
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    let isGone = false;
    let stop = () => {};
    const start = async () => {
      try {
        const [{ startStage }, { createShow }] = await Promise.all([import("./scenes/stage"), shows[name]()]);
        if (isGone) return;
        const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const started = startStage(box.current!, createShow, {
          isStill,
          onReady: () => setLook("live"),
          onLost: () => {
            stop();
            setLook("still");
          },
        });
        stage.current = started;
        stop = started.stop;
        setIsPaused(isStill);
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
    };
  }, [name]);

  return (
    <>
      <div ref={box} aria-hidden="true" className={`absolute inset-0 transition-opacity duration-700 ${look === "live" ? "" : "opacity-0"}`} />
      {look === "still" && <StillScene name={name} className={stillClassName} />}
      <noscript>
        <StillScene name={name} className={stillClassName} />
      </noscript>
      {canPause && look === "live" && (
        <button
          type="button"
          onClick={() => {
            stage.current?.setPaused(!isPaused);
            setIsPaused(!isPaused);
          }}
          className={`${button} btn-quiet absolute right-2 bottom-4 text-sm`}
        >
          {isPaused ? "Play" : "Pause"}
        </button>
      )}
    </>
  );
}
