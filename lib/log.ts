// Writes database errors to the server log (Vercel → Logs) so problems are visible.
// Only the error code and message: never user input, keys or tokens.
export function logDbError(where: string, error: { code?: string; message: string }) {
  console.error(`[db] ${where}: ${error.code ?? "?"} ${error.message}`);
}

// The same for signing in. Only the code: Supabase's messages can contain the email address.
export function logAuthError(where: string, error: { code?: string; name: string; status?: number }) {
  console.error(`[auth] ${where}: ${error.code ?? error.name} ${error.status ?? ""}`);
}

// Gives the user a message about a failed save. Limits (see the board_and_limits migration) bring their own message.
export function explainDbError(where: string, error: { code?: string; message: string }, otherwise: string) {
  if (error.code === "PT429") return error.message;
  logDbError(where, error);
  return otherwise;
}
