import type { Metadata } from "next";
import { Facts, LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy Policy · ForgeSpace" };

const contact = "https://github.com/jovanmorisd/forgespace/issues";

const sections = [
  {
    title: "What we store",
    body: (
      <Facts
        facts={[
          [
            "If you sign in with Google",
            "Your account basics: name, email address, profile picture link and Google account ID. We never see your Google password.",
          ],
          [
            "If you sign in with a password",
            <>
              Your email address, and a scrambled form of the password (a &quot;hash&quot;). It&apos;s enough to check the password, but nobody can
              read it, not even us.
            </>,
          ],
          ["Your name", "If you type one under \"Edit my details\", we greet you with that one."],
          ["Sign-in cookies", "Needed to keep you signed in. We use no advertising or tracking cookies."],
          [
            "Your workspace and projects",
            <>A private &quot;Personal&quot; workspace created when you sign up, and the project names and descriptions you type in.</>,
          ],
          [
            "AI keys you connect",
            "The provider, the key itself in encrypted form, its last four characters so you can recognize it, and the server address if you use your own server. Saved keys are never shown again, and are only used for requests you ask for.",
          ],
          [
            "Your project plans and tasks",
            "The plans an AI model writes for you, what you asked it to consider, your edited versions, and the tasks on your boards with their progress.",
          ],
          [
            "Your documents",
            "The name, number of pages and text of the PDFs you add, and for each piece of text a list of numbers that describes what it's about, so it can be searched. The PDF file itself never leaves your device: your browser reads it. Don't add documents with secrets or with personal data of other people.",
          ],
          [
            "The link of your code",
            "If you connect a project from GitHub, its owner and its name there. Your code itself is never saved here.",
          ],
          [
            "Your chats",
            "Your questions, the answers, and which key and model you used last. Answers about your documents also keep a copy of the passages they name, so you can check them later. All of it is stored in readable form so we can show it to you again.",
          ],
          [
            "A usage log",
            "For each AI call the provider, model, key used (not the key itself), time, speed, number of tokens and whether it worked. Your questions and answers aren't part of this log.",
          ],
          [
            "A request counter",
            "How many AI requests you made in the current minute and day, so that everyone gets a fair share of the free service.",
          ],
          ["How the app looks for you", "Light or dark and the background you chose are saved only in your own browser and never sent to us."],
        ]}
      />
    ),
  },
  {
    title: "How we use it",
    body: (
      <p>
        Only to sign you in and run the features you use. We send emails only when you need one to get into your account: to confirm your address, or
        to choose a new password. We don&apos;t sell your data, show ads, or share your data with anyone except the services that run ForgeSpace
        (below).
      </p>
    ),
  },
  {
    title: "Services that process your data",
    body: (
      <Facts
        facts={[
          ["Google", "Sign-in with Google, and sending our emails through Gmail."],
          ["Supabase", "Our database and login service. It stores your account data."],
          [
            "Vercel",
            "Hosts the website. Like any web host, it sees technical details of each visit, such as your IP address and browser. Supabase sees them when you sign in. We don't collect or use them ourselves.",
          ],
          [
            "GitHub",
            "Only if you connect a project: your browser gets the list of its files and the files you open straight from GitHub, not through us. Like any website, GitHub then sees your IP address and what you open.",
          ],
          [
            "AI providers you choose",
            <div key="ai" className="flex flex-col gap-4">
              <p>When you connect or test a key, we send that key to its provider to check it.</p>
              <p>When you chat, your message and the earlier messages of that chat go to the provider whose key you picked.</p>
              <p>When you make a plan, the project&apos;s name and description and your notes go there. When you add a document, its name and text go there.</p>
              <p>
                When you ask about your documents, your question and the one before it go to the provider whose key the documents were added with (or, if
                you deleted that key, to the one you picked), to search them. Then the question, the passages that fit best and the earlier messages go
                to the provider whose key you picked.
              </p>
              <p>
                That provider&apos;s privacy policy applies. Some providers use what you send on free plans to improve their products. We ask OpenAI not
                to keep a copy for later use.
              </p>
            </div>,
          ],
        ]}
      />
    ),
  },
  {
    title: "Keeping it safe",
    body: (
      <p>
        Everything travels over HTTPS. Your data is separated from other users&apos; data at the database level, so one user can never read another
        user&apos;s data. AI keys are encrypted before they reach the database, and the secret that unlocks them is kept somewhere else.
      </p>
    ),
  },
  {
    title: "Deleting your data",
    body: (
      <>
        <p>
          Open the round profile button at the top right of your projects and choose <strong>Delete my account</strong>. It immediately and permanently
          deletes your account, your workspace, and all your projects, plans, tasks, documents, chats, AI keys and usage.
        </p>
        <p>
          You can also delete single projects, plans, documents, chats and keys at any time, with the three dots next to them. Deleting a project also
          deletes the questions about its documents. If you delete only a document, answers that name it keep those passages until you delete the chat.
        </p>
        <p>
          The usage log keeps about your newest 5,000 calls and is deleted with your account. Deleting a key here doesn&apos;t switch it off at the
          provider: do that on the provider&apos;s website.
        </p>
      </>
    ),
  },
  { title: "Children", body: <p>ForgeSpace is not meant for children under 13.</p> },
  {
    title: "Contact",
    body: (
      <p className="break-words">
        Questions about privacy: <a href={contact}>github.com/jovanmorisd/forgespace/issues</a>
      </p>
    ),
  },
];

export default function Privacy() {
  return (
    <LegalPage
      address="/privacy"
      title="Privacy Policy"
      updated="28 December 2026"
      intro="ForgeSpace is a free, non-commercial project run by an independent developer. This page explains what we store about you, why, and how to remove it. We update it before any new feature starts storing new kinds of data."
      sections={sections}
    />
  );
}
