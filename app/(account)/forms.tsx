"use client";

import Link from "next/link";
import { useActionState, useState, type ReactNode } from "react";
import { forgotPassword, openEmailLink, saveNewPassword, signInWithPassword, signUp } from "@/app/auth/actions";
import { button, input } from "@/components/form-styles";
import { ResultMessage } from "@/components/result-message";
import { SHORTEST_PASSWORD } from "@/lib/accounts";
import type { ActionResult } from "@/lib/action-result";

// These forms hand their action straight to React (unlike lib/use-form-action.ts), so they also work before our
// JavaScript has loaded. Nobody should have to wait to get into their account.

type Props = {
  action: (previous: ActionResult | undefined, form: FormData) => Promise<ActionResult>;
  label: string;
  busy: string;
  whenDone?: ReactNode; // shown below the message, instead of the form
  children?: ReactNode | ((email?: string) => ReactNode);
};

function AccountForm({ action, label, busy, whenDone, children }: Props) {
  const [result, submit, pending] = useActionState(action, undefined);

  if (result?.ok) {
    return (
      <div className="card flex flex-col gap-3 p-5 leading-7">
        <p role="status" className="text-lg font-semibold break-words">{result.message}</p>
        {whenDone}
      </div>
    );
  }
  return (
    <form action={submit} className="flex flex-col gap-4">
      {typeof children === "function" ? children(result?.email) : children}
      <ResultMessage result={result} />
      <button type="submit" disabled={pending} className={`${button} btn-primary w-full`}>
        {pending ? busy : label}
      </button>
    </form>
  );
}

function EmailField({ typed }: { typed?: string }) {
  return (
    <label className="flex flex-col gap-1.5 font-medium">
      Email
      <input name="email" type="email" required maxLength={254} autoComplete="username" defaultValue={typed} className={input} />
    </label>
  );
}

function PasswordField({ label = "Password", isNew }: { label?: string; isNew?: boolean }) {
  const [isShown, setIsShown] = useState(false);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="password" className="font-medium">{label}</label>
      <div className="relative">
        <input
          id="password"
          name="password"
          type={isShown ? "text" : "password"}
          required
          minLength={isNew ? SHORTEST_PASSWORD : undefined}
          autoComplete={isNew ? "new-password" : "current-password"}
          aria-describedby={isNew ? "password-rule" : undefined}
          className={`${input} pr-20`}
        />
        <button
          type="button"
          onClick={() => setIsShown(!isShown)}
          aria-label={isShown ? "Hide password" : "Show password"}
          className="link absolute inset-y-0 right-0 min-w-11 rounded-lg px-4 font-medium"
        >
          {isShown ? "Hide" : "Show"}
        </button>
      </div>
      {isNew && (
        <p id="password-rule" className="text-sm text-soft">
          At least {SHORTEST_PASSWORD} characters. A few random words are easy to remember and hard to guess.
        </p>
      )}
    </div>
  );
}

export function SignInForm() {
  return (
    <AccountForm action={signInWithPassword} label="Sign in" busy="Signing in…">
      {(email) => (
        <>
          <EmailField typed={email} />
          <PasswordField />
          <Link href="/forgot-password" className="link self-start py-1 font-medium">Forgot your password?</Link>
        </>
      )}
    </AccountForm>
  );
}

export function SignUpForm() {
  return (
    <AccountForm
      action={signUp}
      label="Create account"
      busy="Creating your account…"
      whenDone={
        <>
          <p className="text-soft">
            Nothing there after a few minutes? Look in your spam folder. If you already have an account, we don&apos;t send this email:
            just <Link href="/sign-in" className="link font-medium">sign in</Link>.
          </p>
          {/* A plain link on purpose: loading the page anew is what empties the form. */}
          <p><a href="/sign-up" className="link font-medium">Use another address</a></p>
        </>
      }
    >
      {(email) => (
        <>
          <EmailField typed={email} />
          <PasswordField isNew />
        </>
      )}
    </AccountForm>
  );
}

export function ForgotPasswordForm() {
  return (
    <AccountForm
      action={forgotPassword}
      label="Send me a link"
      busy="Sending…"
      whenDone={
        <>
          <p className="text-soft">Nothing there after a few minutes? Look in your spam folder, and check the address for typos.</p>
          <p><a href="/forgot-password" className="link font-medium">Try again</a></p>
        </>
      }
    >
      {(email) => <EmailField typed={email} />}
    </AccountForm>
  );
}

export function EmailLinkForm({ link, label }: { link: { token_hash: string; type: string }; label: string }) {
  return (
    <AccountForm action={openEmailLink} label={label} busy="One moment…">
      <input type="hidden" name="token_hash" value={link.token_hash} />
      <input type="hidden" name="type" value={link.type} />
    </AccountForm>
  );
}

export function NewPasswordForm({ email }: { email?: string }) {
  return (
    <AccountForm action={saveNewPassword} label="Save new password" busy="Saving…">
      {/* Tells password managers which account this new password belongs to. */}
      <input type="email" autoComplete="username" value={email ?? ""} readOnly hidden />
      <PasswordField label="New password" isNew />
    </AccountForm>
  );
}
