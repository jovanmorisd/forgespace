"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Blueprint } from "./blueprint";
import { Scene } from "./scene";
import { StillScene } from "./still-scene";

// The background of the signed-in pages, behind their windows. Which one: Profile → Appearance. It moves on the projects
// page only: movement next to something you read is tiring.
export function Backdrop() {
  const look = useLook("backdrop");
  const moves = useLook("moves") === "yes";
  const count = Number(useLook("projects") ?? 0);
  const isHome = usePathname() === "/dashboard";
  const rests = useRest();

  if (!look || look === "plain") return null;
  if (look === "blueprint") return <Blueprint />;
  if (look === "city") {
    return (
      // On the projects page it scrolls away with the welcome.
      <div className={`inset-x-0 -z-10 mask-[linear-gradient(180deg,black_62%,transparent)] ${isHome ? "absolute top-4 h-[34rem] md:top-0 md:h-[max(46rem,100svh)]" : "fixed top-0 h-dvh"}`}>
        <div className="absolute inset-0 md:mask-[linear-gradient(90deg,transparent_18%,black_54%)]">
          <Scene name="city" isPaused={!moves} still={<StillScene name="city" className="absolute top-12 right-0 mask-[linear-gradient(180deg,black_70%,transparent_97%)] md:top-24 md:w-3/5" />} />
        </div>
      </div>
    );
  }

  const isPaused = !moves || !isHome || rests;
  return (
    // On a phone the planet machine stands above the words, so there it scrolls away with them.
    <div className={`inset-0 -z-10 ${look === "planets" ? "absolute md:fixed" : "fixed"}`}>
      {look === "planets" ? (
        <div className="absolute top-16 right-0 h-80 w-full mask-[linear-gradient(180deg,black_82%,transparent)] md:top-0 md:h-full md:w-[64%] md:mask-[linear-gradient(90deg,transparent,black_30%)]">
          <Scene name="planets" isPaused={isPaused} still={<StillScene name="planets" className="absolute inset-0 size-full object-contain" />} />
        </div>
      ) : (
        <Scene key={look} name={look as "forge" | "valley" | "pond"} isPaused={isPaused} count={count} still={<Blueprint />} />
      )}
    </div>
  );
}

// Tells the background how many projects you have: that many cabins stand in the valley, and that many fish swim in the pond.
export function ProjectCount({ count }: { count: number }) {
  useEffect(() => {
    document.documentElement.dataset.projects = String(count);
  }, [count]);
  return null;
}

// Reads a data-… attribute of <html>, and notices when it changes. See lib/look.ts.
export function useLook(name: "backdrop" | "moves" | "projects") {
  return useSyncExternalStore(watch, () => document.documentElement.dataset[name], () => undefined);
}
function watch(tell: () => void) {
  const changes = new MutationObserver(tell);
  changes.observe(document.documentElement, { attributes: true });
  return () => changes.disconnect();
}

// Nobody touched the page for two minutes? Then the background rests too, and saves your battery.
function useRest() {
  const [rests, setRests] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setRests(true), 120_000);
    };
    const wake = () => {
      setRests(false);
      wait();
    };
    wait();
    const stop = new AbortController();
    for (const sign of ["pointermove", "pointerdown", "keydown", "scroll"]) addEventListener(sign, wake, { passive: true, signal: stop.signal });
    return () => {
      stop.abort();
      clearTimeout(timer);
    };
  }, []);
  return rests;
}
