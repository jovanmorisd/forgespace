"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { explainAuthError, hasFreshEmailLink } from "@/lib/accounts";
import type { ActionResult } from "@/lib/action-result";
import { logAuthError } from "@/lib/log";
import { createClient, requireUser } from "@/lib/supabase/server";
import { emailAddress, emailLink, newPassword, signInInput, signUpInput } from "@/lib/validation";

// Never log or return a password here, and never tell strangers whether an address has an account.

// Where Supabase sends people back to. It only accepts addresses on its allow-list, so a faked origin can't send
// anyone elsewhere.
const returnAddress = async () => `${(await headers()).get("origin")}/auth/callback`;

// The form gets the typed address back, so a mistake doesn't mean typing it again.
const typedEmail = (form: FormData) => String(form.get("email") ?? "").slice(0, 254);

export async function signInWithGoogle() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: await returnAddress() },
  });

  if (error || !data.url) redirect("/auth/error");
  redirect(data.url);
}

export async function signInWithPassword(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const email = typedEmail(form);
  const input = signInInput.safeParse({ email, password: form.get("password") });
  if (!input.success) return { ok: false, message: input.error.issues[0].message, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(input.data);
  if (error) {
    if (error.code !== "invalid_credentials") logAuthError("sign in", error);
    // Supabase only says this when the password was right. So it's really them, and they need a new link.
    if (error.code === "email_not_confirmed") {
      await supabase.auth.resend({ type: "signup", email: input.data.email, options: { emailRedirectTo: await returnAddress() } });
    }
    return { ok: false, message: explainAuthError(error.code), email };
  }
  redirect("/dashboard");
}

export async function signUp(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const email = typedEmail(form);
  const input = signUpInput.safeParse({ email, password: form.get("password") });
  if (!input.success) return { ok: false, message: input.error.issues[0].message, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({ ...input.data, options: { emailRedirectTo: await returnAddress() } });
  if (error) {
    logAuthError("sign up", error);
    return { ok: false, message: explainAuthError(error.code), email };
  }
  // Supabase answers the same way when the address already has an account, and then sends nothing.
  return { ok: true, message: `We've sent an email to ${input.data.email}. Open the link in it, and your account is ready.` };
}

export async function forgotPassword(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const email = typedEmail(form);
  const input = emailAddress.safeParse(email);
  if (!input.success) return { ok: false, message: input.error.issues[0].message, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(input.data, { redirectTo: await returnAddress() });
  if (error) logAuthError("forgot password", error);
  // This error only happens for addresses that have an account. Showing it would give them away.
  if (error && error.code !== "over_email_send_rate_limit") return { ok: false, message: explainAuthError(error.code), email };
  return { ok: true, message: `If ${input.data} has an account here, an email with a link is on its way.` };
}

// The button on the page that our emails link to.
export async function openEmailLink(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const link = emailLink.safeParse({ token_hash: form.get("token_hash"), type: form.get("type") });
  if (!link.success) return { ok: false, message: "This link isn't complete. Please open it from the email again." };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp(link.data);
  if (error) {
    logAuthError("email link", error);
    if (error.code !== "otp_expired") return { ok: false, message: explainAuthError(error.code) };
    return { ok: false, message: "This link is too old, or it was already used." };
  }
  redirect(link.data.type === "recovery" ? "/new-password" : "/dashboard");
}

export async function saveNewPassword(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const { supabase, claims } = await requireUser();
  if (!hasFreshEmailLink(claims.amr)) redirect("/forgot-password");

  const password = newPassword.safeParse(form.get("password"));
  if (!password.success) return { ok: false, message: password.error.issues[0].message };

  // This also signs the account out everywhere else, so a thief who knew the old password is out.
  const { error } = await supabase.auth.updateUser({ password: password.data });
  if (error) {
    logAuthError("new password", error);
    return { ok: false, message: explainAuthError(error.code) };
  }
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
