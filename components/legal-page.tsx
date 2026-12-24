import Link from "next/link";
import type { ReactNode } from "react";
import { SiteFooter, SiteHeader, wide } from "./site-frame";
import { StillScene } from "./still-scene";

type Section = { title: string; body: ReactNode };

const pages = [["/privacy", "Privacy"], ["/terms", "Terms"]] as const;
const idOf = (title: string) => title.toLowerCase().replaceAll(" ", "-");

// Shared frame for the Privacy and Terms pages.
export function LegalPage({ address, title, updated, intro, sections }: {
  address: (typeof pages)[number][0];
  title: string;
  updated: string;
  intro: string;
  sections: Section[];
}) {
  return (
    <>
      <main className="flex-1 overflow-x-clip">
        <div className="relative isolate border-b border-line bg-surface">
          <div className="absolute top-16 right-0 bottom-0 -z-10 w-1/2 mask-[linear-gradient(90deg,transparent,black_45%)] max-md:hidden">
            <StillScene name="city" className="size-full object-cover object-[70%_40%]" />
          </div>
          <SiteHeader />
          <div className={`${wide} flex flex-col items-start gap-5 pt-10 pb-14 md:pt-16 md:pb-20`}>
            <h1 className="title text-5xl sm:text-6xl">{title}</h1>
            <p className="text-lg leading-8 text-soft md:max-w-[48%]">{intro}</p>
            <nav aria-label="Privacy and terms" className="tabs">
              {pages.map(([href, name]) => (
                <Link key={href} href={href} aria-current={href === address ? "page" : undefined} className="flex min-h-11 items-center px-6">{name}</Link>
              ))}
            </nav>
          </div>
        </div>

        <div className={`${wide} grid gap-12 py-14 lg:grid-cols-[1fr_3fr] lg:gap-16 lg:py-20`}>
          <nav aria-label="On this page" className="self-start max-lg:hidden lg:sticky lg:top-10">
            <ul className="flex flex-col border-l border-line">
              {sections.map((section) => (
                <li key={section.title}>
                  <a href={`#${idOf(section.title)}`} className="-ml-px block border-l border-transparent py-2 pl-5 text-soft hover:border-link hover:text-foreground">
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <article className="flex max-w-3xl min-w-0 flex-col gap-14 text-lg leading-8 text-soft [&_a]:text-link [&_a]:underline [&_a]:underline-offset-4 [&_strong]:text-foreground">
            {sections.map((section) => (
              <section key={section.title} id={idOf(section.title)} className="flex scroll-mt-10 flex-col gap-5">
                <h2 className="title text-3xl text-foreground">{section.title}</h2>
                {section.body}
              </section>
            ))}
            <p className="text-base">Last updated: {updated}</p>
          </article>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

// Rows with a name on the left and what it means on the right.
export function Facts({ facts }: { facts: [name: string, text: ReactNode][] }) {
  return (
    <dl className="divide-y divide-line border-y border-line text-base leading-7">
      {facts.map(([name, text]) => (
        <div key={name} className="grid gap-1 py-5 sm:grid-cols-[2fr_3fr] sm:gap-8">
          <dt className="font-semibold text-foreground">{name}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}
