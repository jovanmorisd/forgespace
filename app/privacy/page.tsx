import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy Policy · ForgeSpace" };

const contact = "https://github.com/jovanmorisd/forgespace/issues";

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy" updated="21 December 2026">
      <p>
        ForgeSpace is a free, non-commercial project run by an independent developer. This page explains what
        we store about you, why, and how to remove it. We update it before any new feature starts storing new
        kinds of data.
      </p>

      <h2>What we store</h2>
      <ul>
        <li>
          <strong>Your Google account basics</strong>: name, email address, profile picture link and Google account
          ID, received when you sign in with Google. We never see your Google password.
        </li>
        <li>
          <strong>Sign-in cookies</strong>: needed to keep you signed in. We use no advertising or tracking cookies.
        </li>
        <li>
          <strong>Your workspace and projects</strong>: a private &quot;Personal&quot; workspace created when you sign
          up, and the project names and descriptions you type in.
        </li>
        <li>
          <strong>Your theme choice</strong> (light or dark) is saved only in your own browser and never sent to us.
        </li>
      </ul>
      <p>
        Features still being built (uploaded documents, AI keys and AI usage records) will be added to this list,
        with details, before they launch. AI keys will always be stored encrypted.
      </p>

      <h2>How we use it</h2>
      <p>
        Only to sign you in and run the features you use. We don&apos;t sell your data, show ads, or share your
        data with anyone except the services that run ForgeSpace (below).
      </p>

      <h2>Services that process your data</h2>
      <ul>
        <li><strong>Google</strong>: sign-in.</li>
        <li><strong>Supabase</strong>: our database and login service; stores your account data.</li>
        <li><strong>Vercel</strong>: hosts the website.</li>
        <li>
          <strong>AI providers you choose</strong> (in future features): when you use an AI feature, your request
          goes to the provider you connected, using your own key, under that provider&apos;s privacy policy.
        </li>
      </ul>

      <h2>Keeping it safe</h2>
      <p>
        Everything travels over HTTPS. Your data is separated from other users&apos; data at the database level, so
        one user can never read another user&apos;s data.
      </p>

      <h2>Deleting your data</h2>
      <p>
        Use <strong>Delete my account</strong> at the bottom of your dashboard. It immediately and permanently
        deletes your account, your workspace and all your projects. You can also delete single projects at any time.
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
