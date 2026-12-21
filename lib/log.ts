// Writes database errors to the server log (Vercel → Logs) so problems are visible.
// Only the error code and message: never user input, keys or tokens.
export function logDbError(where: string, error: { code?: string; message: string }) {
  console.error(`[db] ${where}: ${error.code ?? "?"} ${error.message}`);
}
