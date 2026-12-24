import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Terms of Service · ForgeSpace" };

const sections = [
  {
    title: "The service",
    body: (
      <p>
        ForgeSpace is free and provided &quot;as is&quot;, without any warranty. Features can change, and the service can be paused or stopped at any
        time. Keep your own copies of anything important.
      </p>
    ),
  },
  {
    title: "Your AI keys and costs",
    body: (
      <p>
        AI features use AI providers and keys that you connect yourself. Any costs from those providers are yours, and you must follow their terms.
        ForgeSpace never pays for or resells AI usage.
      </p>
    ),
  },
  {
    title: "Your content",
    body: (
      <p>
        You own what you create and upload. You&apos;re responsible for having the right to upload it. We only use it to run the features you ask for.
      </p>
    ),
  },
  {
    title: "Fair use",
    body: (
      <>
        <ul className="divide-y divide-line border-y border-line text-base leading-7 [&>li]:py-4">
          <li>Don&apos;t use ForgeSpace for anything illegal or harmful.</li>
          <li>Don&apos;t try to access other users&apos; data, break security, or overload the service.</li>
          <li>Don&apos;t upload content you don&apos;t have the right to share.</li>
          <li>
            There are limits per user, so the free service lasts for everyone: for example 20 AI requests per minute, 300 per day, and 10 MB for chats,
            plans and documents. A question about your documents counts as two requests or more: searching, then answering. They can change.
          </li>
        </ul>
        <p>Accounts that break these rules can be suspended or removed.</p>
      </>
    ),
  },
  {
    title: "Limitation of liability",
    body: (
      <p>
        As far as the law allows, ForgeSpace and its developer aren&apos;t liable for any loss or damage from using the service, including AI output that
        is wrong. Always check AI-generated plans and answers yourself.
      </p>
    ),
  },
  {
    title: "Privacy",
    body: (
      <p>
        See the <Link href="/privacy">Privacy Policy</Link> for what we store and how to delete it.
      </p>
    ),
  },
];

export default function Terms() {
  return (
    <LegalPage
      address="/terms"
      title="Terms of Service"
      updated="21 December 2026"
      intro="By using ForgeSpace you agree to these terms. ForgeSpace is a free, non-commercial project run by an independent developer."
      sections={sections}
    />
  );
}
