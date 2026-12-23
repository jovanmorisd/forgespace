import { logDbError } from "@/lib/log";
import { createClient } from "@/lib/supabase/server";

// Supabase pauses free databases that hardly get used for a week. Vercel calls this every four hours (see vercel.json),
// so there's always some use. On the live site nobody else can call it: Vercel gives it no public address.
export async function POST() {
  const supabase = await createClient();
  const { error } = await supabase.rpc("keep_awake");
  if (error) logDbError("keep awake", error);
  return new Response(null, { status: error ? 500 : 204 }); // a 500 shows up as failed in Vercel's list of runs
}
