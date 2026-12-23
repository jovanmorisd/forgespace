import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions } from "@/lib/supabase/cookie-options";

// Runs before every signed-in page: refreshes the login session and sends signed-out visitors home.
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
  if (!data?.claims && request.method !== "POST") {
    const home = request.nextUrl.clone();
    home.pathname = "/";
    home.search = "";
    return NextResponse.redirect(home);
  }

  return response;
}

export const config = {
  // Only signed-in pages, so public pages don't use up free-plan function calls.
  matcher: ["/dashboard/:path*"],
};
