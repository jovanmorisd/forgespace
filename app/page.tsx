import Link from "next/link";
import { button } from "@/components/form-styles";
import { Scene } from "@/components/scene";
import { ThemeToggle } from "@/components/theme-toggle";
import { TryBoard } from "@/components/try-board";

const wide = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const headline = "title text-4xl sm:text-5xl";

// An example of a plan, much shorter than a real one.
const plan = [
  {
    title: "Requirements",
    rows: [
      ["Add a recipe with a photo", "Must have"],
      ["Large text and few buttons", "Must have"],
      ["Find recipes by ingredient", "Should have"],
    ],
  },
  { title: "Built with", rows: [["Next.js", "The website"], ["Supabase", "Sign-in and storage"]] },
  { title: "Step 1: A recipe you can read", rows: [["Create the project", "small"], ["Show one recipe", "medium"]] },
];

// In the same order and colours as the planets in components/scenes/planets.ts.
const planets = [
  { name: "Plan", text: "What to build, and in which order.", color: "bg-[#e8ecee]" },
  { name: "Board", text: "What's done, and what comes next.", color: "bg-[#1f4fc4]" },
  { name: "Documents", text: "The PDFs your project needs.", color: "bg-[#0e7a55]" },
  { name: "Questions", text: "Answers that name the page they come from.", color: "bg-[#b23221]" },
];

const providers = [
  ["Google Gemini", "Has a free plan. The easiest way to start."],
  ["Groq and OpenRouter", "Both have free models. You connect them by their server address."],
  ["OpenAI and Anthropic", "Paid by you, straight to them."],
  ["Your own server", "FreeLLMAPI, Ollama or LM Studio, if it has a public https address."],
];

const promises = [
  ["Your PDF files", "stay on your device. Your browser reads them, and only the text is saved."],
  ["Your AI key", "is encrypted before it's saved. It's never shown again, not even to you."],
  ["Your projects", "are kept apart from everyone else's by the database itself."],
  ["Your account", "can be deleted at any time, with everything in it, and without asking us."],
];

const questions = [
  [
    "Is it really free?",
    "Yes. ForgeSpace has no paid plan. If the AI key you bring is a paid one, its provider bills you for what you use. With a free key you pay nothing at all.",
  ],
  [
    "I've never had an AI key. Is that hard?",
    'No. Open Google AI Studio, choose "Create API key", copy it, and paste it into ForgeSpace. The AI keys page shows you how.',
  ],
  [
    "Are there limits?",
    "Yes, so the free service lasts for everyone: 20 AI requests a minute, 300 a day, and 10 MB for your chats, plans and documents.",
  ],
  [
    "Can I trust the answers?",
    "Check them. AI makes mistakes. That's why answers about your documents name the page, and why nothing reaches your board before you approve it.",
  ],
  ["Does it write the code?", "No. It plans and remembers. You build it yourself, or with a coding tool you like."],
];

export default function Home() {
  return (
    <main className="flex-1 overflow-x-clip">
      <section className="relative isolate flex min-h-svh flex-col">
        <div className="absolute inset-0 -z-10 mask-[linear-gradient(0deg,transparent_30%,black_58%)] landscape:mask-[linear-gradient(90deg,transparent_8%,black_52%)]">
          <Scene
            name="city"
            stillClassName="absolute top-20 -right-1/4 w-[170%] max-w-none landscape:top-1/2 landscape:right-0 landscape:w-3/5 landscape:-translate-y-1/2"
          />
        </div>
        <header className={`${wide} flex items-center justify-between py-5`}>
          <span className="title text-xl">ForgeSpace</span>
          <div className="flex items-center gap-3">
            {/* Without prefetch: visitors who only look around shouldn't use up free-plan function calls (see proxy.ts). */}
            <Link href="/sign-in" prefetch={false} className={`${button} btn-quiet`}>Sign in</Link>
            <ThemeToggle />
          </div>
        </header>
        <div className={`${wide} mt-auto pt-[44svh] pb-14 landscape:my-auto landscape:py-10`}>
          <div className="flex flex-col items-start gap-6 landscape:max-w-[46%]">
            <h1 className="title text-[clamp(2.4rem,5.6vw,5rem)]">Your idea, drawn up and ready to build.</h1>
            <p className="max-w-md text-lg leading-8 text-soft">
              Describe your software idea. ForgeSpace writes the requirements, the design and the tasks with you, and answers questions about your own
              PDFs.
            </p>
            <Link href="/sign-up" prefetch={false} className={`${button} btn-primary min-h-13 px-7 text-lg`}>Create a free account</Link>
            <p className="text-soft">Free. You bring your own AI key, and free keys work too.</p>
          </div>
        </div>
      </section>

      <section className={`${wide} grid gap-10 py-20 lg:grid-cols-[2fr_3fr] lg:gap-16 lg:py-28`}>
        <div className="flex flex-col gap-6">
          <h2 className={headline}>Two sentences in, a whole plan out.</h2>
          <figure className="flex flex-col gap-2">
            <figcaption className="text-soft">You write</figcaption>
            <blockquote className="border-l-4 border-gold pl-5 text-xl leading-8">
              An app where my family shares recipes. My grandma should be able to use it on her phone.
            </blockquote>
          </figure>
          <p className="leading-7 text-soft">
            Change any line you don&apos;t like, or ask for another plan. Your earlier versions stay. This one is a short example: yours depends on
            your idea and on the AI model you pick.
          </p>
        </div>
        <div className="card rise flex origin-bottom flex-col gap-7 p-6 sm:p-9">
          {plan.map((part) => (
            <div key={part.title}>
              <h3 className="text-lg font-semibold">{part.title}</h3>
              <ul className="mt-2 divide-y divide-line border-y border-line">
                {part.rows.map(([name, note]) => (
                  <li key={name} className="flex items-baseline justify-between gap-4 py-2.5">
                    <span>{name}</span>
                    <span className="shrink-0 text-sm text-soft">{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-surface py-20 lg:py-28">
        <div className={`${wide} flex flex-col gap-10`}>
          <div className="flex max-w-2xl flex-col gap-4">
            <h2 className={headline}>Approve it, and the work is on your board.</h2>
            <p className="text-lg leading-8 text-soft">Go on, move a task. This board works, it just doesn&apos;t save anything.</p>
          </div>
          <TryBoard />
        </div>
      </section>

      <section className={`${wide} grid items-start gap-10 py-20 lg:grid-cols-2 lg:gap-16 lg:py-28`}>
        <div className="flex flex-col gap-4 lg:order-2">
          <h2 className={headline}>Ask your PDFs. Check the page yourself.</h2>
          <p className="text-lg leading-8 text-soft">
            Add a manual, a syllabus or a research paper to your project and ask about it. Every answer names the page it comes from, and shows you
            the passage.
          </p>
        </div>
        <div className="flex flex-col gap-4 leading-7">
          <p className="card self-end p-5">How often do I have to descale the machine?</p>
          <p className="mt-2 max-w-md">Every three months, with vinegar. Rinse it twice afterwards. [1]</p>
          <details open className="card rise origin-bottom p-5">
            <summary className="cursor-pointer font-semibold">[1] coffee-machine.pdf, page 12</summary>
            <p className="mt-2 text-soft">
              Descale the machine every three months. Fill the tank with equal parts of water and vinegar, run one full cycle, then rinse twice with
              clear water.
            </p>
          </details>
          <p className="text-sm text-soft">A made-up example.</p>
        </div>
      </section>

      <section className="relative border-t border-line lg:flex lg:min-h-[max(100svh,44rem)] lg:items-center">
        <div className="relative aspect-square max-h-svh w-full lg:absolute lg:inset-y-0 lg:left-0 lg:aspect-auto lg:h-full lg:w-[58%]">
          <Scene name="planets" stillClassName="absolute inset-0 size-full object-contain" canPause />
        </div>
        <div className={`${wide} grid gap-8 pb-20 lg:grid-cols-[6fr_5fr] lg:py-20`}>
          <h2 className="title relative text-5xl sm:text-6xl lg:col-start-2">Your whole project, moving as one.</h2>
          <ul className="relative flex flex-col gap-5 lg:col-start-2">
            {planets.map((planet) => (
              <li key={planet.name} className="grid grid-cols-[auto_1fr] gap-x-4">
                <span aria-hidden="true" className={`mt-1 size-5 rounded-full border border-line ${planet.color}`} />
                <div>
                  <h3 className="text-lg font-semibold">{planet.name}</h3>
                  <p className="text-soft">{planet.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-line py-20 lg:py-28">
        <div className={`${wide} grid gap-10 lg:grid-cols-[2fr_3fr] lg:gap-16`}>
          <div className="flex flex-col gap-4">
            <h2 className={headline}>Your key. Your choice of AI.</h2>
            <p className="text-lg leading-8 text-soft">
              A key is a long password that an AI company gives you. ForgeSpace uses yours, so you pick the model, and nobody has to pay for anyone
              else.
            </p>
          </div>
          <dl className="divide-y divide-line border-y border-line">
            {providers.map(([name, text]) => (
              <div key={name} className="grid gap-1 py-5 sm:grid-cols-2 sm:gap-6">
                <dt className="text-xl font-semibold">{name}</dt>
                <dd className="leading-7 text-soft">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-surface py-20 lg:py-28">
        <div className={wide}>
          <h2 className={`${headline} max-w-xl`}>What happens to your things</h2>
          <ul className="mt-10 grid gap-x-16 gap-y-10 text-2xl leading-9 sm:grid-cols-2">
            {promises.map(([what, text]) => (
              <li key={what} className="text-soft">
                <strong className="font-semibold text-foreground">{what}</strong> {text}
              </li>
            ))}
          </ul>
          <p className="mt-10">
            <Link href="/privacy" className="link font-semibold">Read exactly what we store</Link>
          </p>
        </div>
      </section>

      <section className={`${wide} grid gap-10 py-20 lg:grid-cols-[2fr_3fr] lg:gap-16 lg:py-28`}>
        <h2 className={headline}>Good questions</h2>
        <div className="flex flex-col gap-4">
          {questions.map(([question, answer]) => (
            <details key={question} className="card px-5 py-4">
              <summary className="cursor-pointer text-lg font-semibold">{question}</summary>
              <p className="mt-3 leading-7 text-soft">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* The colour of the blueprint, in both modes. */}
      <section className="bg-[#12378c] text-white">
        <div className={`${wide} flex flex-col items-start gap-8 py-20 lg:py-28`}>
          <h2 className="title max-w-3xl text-5xl sm:text-7xl">What do you want to build?</h2>
          <Link href="/sign-up" prefetch={false} className={`${button} press min-h-13 bg-white px-7 text-lg text-[#12378c] shadow-[0_3px_0_#9db4ea]`}>
            Start your first project
          </Link>
        </div>
      </section>

      <footer className={`${wide} flex flex-wrap gap-x-6 gap-y-3 py-10 text-soft`}>
        <span className="mr-auto">ForgeSpace is free for everyone.</span>
        <Link href="/privacy" className="link">Privacy</Link>
        <Link href="/terms" className="link">Terms</Link>
        <a href="https://github.com/jovanmorisd/forgespace/issues" className="link">Report a problem</a>
      </footer>
    </main>
  );
}
