import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "../forms";
import { GoogleButton } from "../google-button";

export const metadata: Metadata = { title: "Create an account · ForgeSpace" };

export default function SignUp() {
  return (
    <>
      <h1 className="title text-4xl sm:text-5xl">Create your account</h1>
      <GoogleButton />
      <SignUpForm />
      <p className="text-soft">
        Already have an account? <Link href="/sign-in" className="link font-medium">Sign in</Link>
      </p>
      <p className="text-sm leading-6 text-soft">
        With an account you agree to our <Link href="/terms" className="link">Terms</Link>. What we store is in
        the <Link href="/privacy" className="link">Privacy Policy</Link>.
      </p>
    </>
  );
}
