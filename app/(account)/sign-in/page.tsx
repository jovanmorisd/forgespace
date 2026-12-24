import type { Metadata } from "next";
import Link from "next/link";
import { SignInForm } from "../forms";
import { GoogleButton } from "../google-button";

export const metadata: Metadata = { title: "Sign in · ForgeSpace" };

export default function SignIn() {
  return (
    <>
      <h1 className="title text-4xl sm:text-5xl">Sign in</h1>
      <GoogleButton />
      <SignInForm />
      <p className="text-soft">
        New here? <Link href="/sign-up" className="link font-medium">Create an account</Link>
      </p>
    </>
  );
}
