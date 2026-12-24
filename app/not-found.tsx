import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Not found · ForgeSpace" };

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-4 px-4 py-10">
      <h1 className="title text-4xl">This page doesn&apos;t exist</h1>
      <p className="text-soft">
        The address may be wrong, or what was here has been deleted.
      </p>
      {/* The dashboard sends signed-out visitors to the sign-in page. */}
      <Link href="/dashboard" className="font-medium link underline">Back to ForgeSpace</Link>
    </main>
  );
}
