// Rules and messages for accounts with email and password.

export const SHORTEST_PASSWORD = 10; // the same number is set in Supabase, for requests that don't come from our pages

const somethingWentWrong = "Something went wrong on our side. Please try again in a moment.";

// What to call someone. "display_name" is what they typed themselves. Google's "full_name" is written again every time
// they sign in with Google, so their own name needs a place of its own. Accounts with a password start without a name.
// Only for showing: people can change user_metadata as they like, so it must never decide what someone may do.
export function nameOf({ user_metadata: details }: { user_metadata?: Record<string, unknown> }) {
  return [details?.display_name, details?.full_name].find((name): name is string => typeof name === "string" && !!name.trim());
}

// Supabase says what went wrong with a code. This turns it into words for the person at the screen.
export function explainAuthError(code?: string) {
  switch (code) {
    case "invalid_credentials":
      // Never say which of the two is wrong: that would tell strangers who has an account here.
      return "Wrong email or password. If you joined with Google, use the Google button, or choose a password with \"Forgot your password?\".";
    case "email_not_confirmed":
      return "Please confirm your email first: open the link we sent you. Can't find it? Look in your spam folder, or sign in again in a minute to get a new one.";
    case "email_address_invalid":
      return "This address can't get emails. Is there a typo in it?";
    case "weak_password":
      return "This password is too easy to guess. Please choose another one.";
    case "same_password":
      return "That's already your password. Choose a different one, or keep it and go to your projects.";
    case "over_request_rate_limit":
      return "Too many tries. Please wait a few minutes.";
    case "over_email_send_rate_limit":
      return "We can't send more emails right now. Please try again in an hour, or use Google.";
    case "email_provider_disabled":
    case "signup_disabled":
    case "email_address_not_authorized": // Supabase's own test sender only writes to the project's team
      return "Accounts with email and password aren't available right now. Please use Google.";
    default:
      return somethingWentWrong;
  }
}

// Did this person sign in with a link from an email, less than an hour ago? Only then may they choose a new password.
// Otherwise anyone at an unlocked computer could take over the account. "amr" is the part of the login token where
// Supabase notes how and when someone signed in.
export function hasFreshEmailLink(amr: unknown, now = Date.now()) {
  if (!Array.isArray(amr)) return false;
  return amr.some(({ method, timestamp }) => ["otp", "recovery"].includes(method) && now / 1000 - timestamp < 3600);
}
