import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { signInWithGoogle } from "@/app/auth/actions";

const features = [
  {
    title: "Plan",
    text: "Describe your idea. Get requirements, tasks and a technical design you can edit and approve.",
  },
  {
    title: "Know",
    text: "Upload your PDFs and docs. Ask questions and get answers that cite their sources.",
  },
  {
    title: "Your key, your model",
    text: "Bring your own AI key from Gemini, OpenAI, Anthropic, Groq or OpenRouter. Free keys work too.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-10 sm:px-8">
      <header className="flex items-center justify-between">
        <span className="text-lg font-semibold tracking-tight">ForgeSpace</span>
        <ThemeToggle />
      </header>

      <section className="flex flex-col gap-6 py-20 sm:py-28">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Your project&apos;s brain.
        </h1>
        <p className="max-w-2xl text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          ForgeSpace turns software ideas into clear plans and keeps your plan, tasks and documents in one
          place, so every AI answer knows your project.
        </p>
        <form action={signInWithGoogle}>
          <button
            type="submit"
            className="h-12 rounded-full bg-foreground px-6 font-medium text-background hover:opacity-90"
          >
            Sign in with Google
          </button>
        </form>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="rounded-2xl border border-black/10 p-5 dark:border-white/15"
          >
            <h2 className="font-semibold">{feature.title}</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">{feature.text}</p>
          </div>
        ))}
      </section>

      <footer className="mt-auto flex flex-wrap gap-x-4 gap-y-2 pt-16 text-sm text-zinc-500">
        <span>Free for everyone. Under construction: phase 8 of 10.</span>
        <Link href="/privacy" className="underline underline-offset-4">Privacy</Link>
        <Link href="/terms" className="underline underline-offset-4">Terms</Link>
      </footer>
    </main>
  );
}
