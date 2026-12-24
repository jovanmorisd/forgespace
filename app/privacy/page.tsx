import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy Policy · ForgeSpace" };

const contact = "https://github.com/jovanmorisd/forgespace/issues";

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy" updated="24 December 2026">
      <p>
        ForgeSpace is a free, non-commercial project run by an independent developer. This page explains what
        we store about you, why, and how to remove it. We update it before any new feature starts storing new
        kinds of data.
      </p>

      <h2>What we store</h2>
      <ul>
        <li>
          <strong>If you sign in with Google, your account basics</strong>: name, email address, profile picture link and
          Google account ID. We never see your Google password.
        </li>
        <li>
          <strong>If you sign in with a password</strong>: your email address, and a scrambled form of the password (a
          &quot;hash&quot;). It&apos;s enough to check the password, but nobody can read it, not even us.
        </li>
        <li>
          <strong>Sign-in cookies</strong>: needed to keep you signed in. We use no advertising or tracking cookies.
        </li>
        <li>
          <strong>Your workspace and projects</strong>: a private &quot;Personal&quot; workspace created when you sign
          up, and the project names and descriptions you type in.
        </li>
        <li>
          <strong>AI keys you connect</strong>: the provider, the key itself in encrypted form, its last four
          characters so you can recognize it, and the server address if you use your own server. Saved keys are
          never shown again, and are only used for requests you ask for.
        </li>
        <li>
          <strong>Your project plans and tasks</strong>: the plans an AI model writes for you, what you asked it to
          consider, your edited versions, and the tasks on your boards with their progress.
        </li>
        <li>
          <strong>Your documents</strong>: the name, number of pages and text of the PDFs you add, and for each piece of text a
          list of numbers that describes what it&apos;s about, so it can be searched. The PDF file itself never leaves your device:
          your browser reads it. Don&apos;t add documents with secrets or with personal data of other people.
        </li>
        <li>
          <strong>Your chats</strong>: your questions, the answers, and which key and model you used last. Answers about your
          documents also keep a copy of the passages they name, so you can check them later. All of it is stored in readable
          form so we can show it to you again.
        </li>
        <li>
          <strong>A usage log</strong>: for each AI call the provider, model, key used (not the key itself), time, speed,
          number of tokens and whether it worked. Your questions and answers aren&apos;t part of this log.
        </li>
        <li>
          <strong>A request counter</strong>: how many AI requests you made in the current minute and day, so that everyone
          gets a fair share of the free service.
        </li>
        <li>
          <strong>Your theme choice</strong> (light or dark) is saved only in your own browser and never sent to us.
        </li>
      </ul>

      <h2>How we use it</h2>
      <p>
        Only to sign you in and run the features you use. We send emails only when you need one to get into your account: to
        confirm your address, or to choose a new password. We don&apos;t sell your data, show ads, or share your
        data with anyone except the services that run ForgeSpace (below).
      </p>

      <h2>Services that process your data</h2>
      <ul>
        <li><strong>Google</strong>: sign-in with Google, and sending our emails through Gmail.</li>
        <li><strong>Supabase</strong>: our database and login service; stores your account data.</li>
        <li>
          <strong>Vercel</strong>: hosts the website. Like any web host, it sees technical details of each visit, such as your IP
          address and browser. Supabase sees them when you sign in. We don&apos;t collect or use them ourselves.
        </li>
        <li>
          <strong>AI providers you choose</strong>: when you connect or test a key, we send that key to its provider
          to check it. When you chat, your message and the earlier messages of that chat go to the provider whose key
          you picked. When you make a plan, the project&apos;s name and description and your notes go there. When
          you add a document, its name and text go there. When you ask about your documents, your question and the one before
          it go to the provider whose key the documents were added with (or, if you deleted that key, to the one you picked), to
          search them. Then the question, the passages that fit best and the earlier messages go to the provider whose key you picked. That provider&apos;s privacy policy applies. Some providers use what you send on free plans to
          improve their products. We ask OpenAI not to keep a copy for later use.
        </li>
      </ul>

      <h2>Keeping it safe</h2>
      <p>
        Everything travels over HTTPS. Your data is separated from other users&apos; data at the database level, so
        one user can never read another user&apos;s data. AI keys are encrypted before they reach the database, and the
        secret that unlocks them is kept somewhere else.
      </p>

      <h2>Deleting your data</h2>
      <p>
        Use <strong>Delete my account</strong> at the bottom of your dashboard. It immediately and permanently
        deletes your account, your workspace, and all your projects, plans, tasks, documents, chats, AI keys and usage. You can
        also delete single projects, plans, documents, chats and keys at any time. Deleting a project also deletes the questions about
        its documents. If you delete only a document, answers that name it keep those passages until you delete the chat. The usage log keeps about your newest 5,000 calls and is deleted
        with your account. Deleting a
        key here doesn&apos;t switch it off at the provider: do that on the provider&apos;s website.
      </p>

      <h2>Children</h2>
      <p>ForgeSpace is not meant for children under 13.</p>

      <h2>Contact</h2>
      <p>
        Questions about privacy: <a href={contact}>github.com/jovanmorisd/forgespace/issues</a>
      </p>
    </LegalPage>
  );
}
