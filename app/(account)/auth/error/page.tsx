import type { Metadata } from "next";
import Link from "next/link";
import { button } from "@/components/form-styles";

export const metadata: Metadata = { title: "Sign-in didn't work · ForgeSpace" };

export default function AuthError() {
  return (
    <>
      <h1 className="title text-4xl sm:text-5xl">Sign-in didn&apos;t work</h1>
      <p className="leading-7 text-soft">
        Please try again. If you came from an email: its link works only once, and only for a while. It may also need the same browser
        you started in.
      </p>
      <div><Link href="/sign-in" className={`${button} btn-primary`}>Back to sign in</Link></div>
    </>
  );
}
