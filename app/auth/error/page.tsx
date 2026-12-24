import Link from "next/link";

export default function AuthError() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-4 px-4 py-10">
      <h1 className="title text-4xl">Sign-in didn&apos;t work</h1>
      <p className="text-soft">
        Something went wrong while signing you in with Google. Please try again.
      </p>
      <Link href="/" className="font-medium link underline">
        Back to ForgeSpace
      </Link>
    </main>
  );
}
