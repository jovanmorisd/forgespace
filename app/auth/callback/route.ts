import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Google sends the user back here with a one-time code. We trade it for a login session (saved in cookies).
// The links in Supabase's standard emails lead here too.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    // The library remembers in a cookie what this browser asked for. Its types don't mention it.
    const isForgotPassword = "redirectType" in data && data.redirectType === "recovery";
    if (!error) return NextResponse.redirect(`${origin}${isForgotPassword ? "/new-password" : "/dashboard"}`);
  }

  return NextResponse.redirect(`${origin}/auth/error`);
}
