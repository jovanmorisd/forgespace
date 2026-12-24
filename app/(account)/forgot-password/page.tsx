import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "../forms";

export const metadata: Metadata = { title: "Forgot password · ForgeSpace" };

export default function ForgotPassword() {
  return (
    <>
      <h1 className="title text-4xl sm:text-5xl">Forgot your password?</h1>
      <p className="leading-7 text-soft">
        Enter your email, and we&apos;ll send you a link to choose a new one. This also works if you joined with Google and want a
        password too.
      </p>
      <ForgotPasswordForm />
      <p><Link href="/sign-in" className="link font-medium">Back to sign in</Link></p>
    </>
  );
}
