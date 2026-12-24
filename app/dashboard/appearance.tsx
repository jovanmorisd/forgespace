"use client";

import Image from "next/image";
import { useLook } from "@/components/backdrop";
import { Dialog } from "@/components/dialog";
import { Icon } from "@/components/icons";
import { backdrops, saveLook } from "@/lib/look";

// Choose the background of the signed-in pages. Every click counts at once, so there's no Save button.
export function AppearanceDialog({ onClose }: { onClose: () => void }) {
  const look = useLook("backdrop");
  const moves = useLook("moves") === "yes";

  return (
    <Dialog title="Appearance" onClose={onClose}>
      <fieldset>
        <legend className="mb-3 font-medium">Background</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {backdrops.map(({ id, name }) => (
            <label key={id} className="picture-choice">
              <input type="radio" name="backdrop" value={id} checked={look === id} onChange={() => saveLook("backdrop", id)} className="sr-only" />
              {["light", "dark"].map((theme) => (
                <Image
                  key={theme}
                  src={`/backdrops/${id}-${theme}.webp`}
                  alt=""
                  width={360}
                  height={225}
                  unoptimized
                  className={`w-full rounded-lg ${theme === "light" ? "dark:hidden" : "hidden dark:block"}`}
                />
              ))}
              <span className="flex min-h-6 items-center justify-between px-1">
                {name}
                {look === id && <Icon name="test" className="text-link" />}
              </span>
            </label>
          ))}
          <p className="col-span-2 self-center text-sm leading-6 text-soft sm:pl-2">
            In Valley every project is a cabin. In Pond every project is a fish, and you can call them with a click.
          </p>
        </div>
      </fieldset>
      <label className="flex items-start gap-3 border-t border-line pt-5">
        <input type="checkbox" checked={moves} onChange={(e) => saveLook("moves", e.target.checked ? "yes" : "no")} className="mt-1 size-5 shrink-0 accent-accent" />
        <span>
          <span className="font-medium">Let it move</span>
          <span className="block text-sm leading-6 text-soft">It moves on your projects page and stands still everywhere else. Switch it off to save battery.</span>
        </span>
      </label>
      <p className="text-sm text-soft">This device remembers your choice.</p>
    </Dialog>
  );
}
