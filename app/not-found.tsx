import type { Metadata } from "next";
import Link from "next/link";
import { button } from "@/components/form-styles";
import Frame from "./(account)/layout";

export const metadata: Metadata = { title: "Not found · ForgeSpace" };

export default function NotFound() {
  return (
    <Frame>
      <h1 className="title text-4xl sm:text-5xl">This page doesn&apos;t exist</h1>
      <p className="text-soft">
        The address may be wrong, or what was here has been deleted.
      </p>
      {/* The dashboard sends signed-out visitors to the sign-in page. */}
      <Link href="/dashboard" className={`${button} btn-primary self-start`}>Back to ForgeSpace</Link>
    </Frame>
  );
}
