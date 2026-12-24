import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { hasFreshEmailLink } from "@/lib/accounts";
import { requireUser } from "@/lib/supabase/server";
import { NewPasswordForm } from "../forms";

export const metadata: Metadata = { title: "New password · ForgeSpace" };

export default function NewPassword() {
  return (
    <>
      <h1 className="title text-4xl sm:text-5xl">Choose a new password</h1>
      <Suspense fallback={<p className="text-soft">One moment…</p>}>
        <Form />
      </Suspense>
    </>
  );
}

async function Form() {
  const { claims } = await requireUser();
  if (!hasFreshEmailLink(claims.amr)) redirect("/forgot-password");

  return (
    <>
      <p className="leading-7 break-words text-soft">
        For {claims.email}. You stay signed in here, and get signed out on all other devices.
      </p>
      <NewPasswordForm email={claims.email} />
      <p><Link href="/dashboard" className="link font-medium">Not now, go to my projects</Link></p>
    </>
  );
}
