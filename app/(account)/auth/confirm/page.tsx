import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { emailLink } from "@/lib/validation";
import { EmailLinkForm } from "../../forms";

export const metadata: Metadata = { title: "Your link · ForgeSpace" };

// The links in our emails lead here. The page asks for a click before it uses up the link, for two reasons: some mail
// programs open every link to check it, and nobody should confirm an account that a stranger made with their address.
export default function Confirm({ searchParams }: PageProps<"/auth/confirm">) {
  return (
    <Suspense fallback={<p className="text-soft">One moment…</p>}>
      <OpenedLink searchParams={searchParams} />
    </Suspense>
  );
}

async function OpenedLink({ searchParams }: Pick<PageProps<"/auth/confirm">, "searchParams">) {
  const link = emailLink.safeParse(await searchParams);
  if (!link.success) {
    return (
      <>
        <h1 className="title text-4xl sm:text-5xl">This link isn&apos;t complete</h1>
        <p className="leading-7 text-soft">Please open it from the email again, or copy the whole address.</p>
        <p><Link href="/sign-in" className="link font-medium">Back to sign in</Link></p>
      </>
    );
  }

  const isNewAccount = link.data.type === "email";
  return (
    <>
      <h1 className="title text-4xl sm:text-5xl">{isNewAccount ? "Is this your account?" : "Choose a new password"}</h1>
      <p className="leading-7 text-soft">
        {isNewAccount
          ? "Someone used your email address to create a ForgeSpace account. If that was you, one click and it's ready. If not, close this page and nothing happens."
          : "Press the button, then type your new password. If you didn't ask for this, close this page: your old password stays."}
      </p>
      <EmailLinkForm link={link.data} label={isNewAccount ? "Yes, that was me" : "Continue"} />
      <p className="text-soft">
        The link works once.{" "}
        {isNewAccount ? (
          <>Already used it? Just <Link href="/sign-in" className="link font-medium">sign in</Link>.</>
        ) : (
          <>Too late? <Link href="/forgot-password" className="link font-medium">Get a new one</Link>.</>
        )}
      </p>
    </>
  );
}
