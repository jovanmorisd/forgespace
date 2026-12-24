import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions } from "@/lib/supabase/cookie-options";

// Runs before every page that depends on being signed in: refreshes the login session, sends signed-out visitors to the
// sign-in page, and people who are already signed in past it.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions,
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  // Supabase docs: no code between creating the client and getClaims(), or users get logged out at random.
  const { data } = await supabase.auth.getClaims();

  // Form submissions pass: their Server Action checks the login itself (requireUser) and answers in the way the
  // waiting form understands. A redirect from here would show the user an error page instead.
  const isSignInPage = ["/sign-in", "/sign-up"].includes(request.nextUrl.pathname);
  const isSignedIn = !!data?.claims;
  if (isSignedIn !== isSignInPage || request.method === "POST") return response;

  const target = request.nextUrl.clone();
  target.pathname = isSignedIn ? "/dashboard" : "/sign-in";
  target.search = "";
  const redirect = NextResponse.redirect(target);
  // If the session was just refreshed, its new cookies must come along. The old ones stop working.
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  // Only these pages, so the other public pages don't use up free-plan function calls.
  matcher: ["/dashboard/:path*", "/sign-in", "/sign-up", "/new-password"],
};
