import { z } from "zod";

// Reads public repos from GitHub. This runs in the visitor's browser, not on our server: GitHub allows 60 such
// requests an hour for every internet connection, and on our server all users together would have to share them.
// Every message of an error thrown here is meant for the user.

const encode = (path: string) => path.split("/").map(encodeURIComponent).join("/");

async function ask(address: string, cache: RequestCache = "default") {
  const response = await fetch(address, { cache, signal: AbortSignal.timeout(20_000) }).catch(() => {
    throw new Error("GitHub didn't answer. Check your internet connection and try again.");
  });
  if (response.ok) return response;
  if (response.status === 404) throw new Error("GitHub can't find this. Check the link. Private repos don't work here yet.");
  if (response.status === 409) throw new Error("This repo is still empty on GitHub.");
  if (response.headers.get("X-RateLimit-Remaining") === "0") {
    const minutes = Math.max(1, Math.ceil((Number(response.headers.get("X-RateLimit-Reset")) - Date.now() / 1000) / 60));
    throw new Error(`GitHub allows 60 requests an hour, and yours are used up. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`);
  }
  throw new Error("GitHub didn't answer as expected. Please try again in a moment.");
}

const answer = z.object({
  sha: z.string().regex(/^[\da-f]{40,64}$/),
  truncated: z.boolean(),
  tree: z.array(z.object({ path: z.string(), type: z.string(), size: z.number().optional() })),
});

export type CodeFile = { path: string; size: number };
// `version` is the exact state of the code (a "commit"), so all files fit together even when someone changes them meanwhile.
export type Listing = { version: string; files: CodeFile[]; isCutOff: boolean };

export async function listFiles(repo: string, { fresh = false } = {}): Promise<Listing> {
  const response = await ask(`https://api.github.com/repos/${repo}/git/trees/HEAD?recursive=1`, fresh ? "no-cache" : "default");
  const { success, data } = answer.safeParse(await response.json().catch(() => undefined));
  if (!success) throw new Error("GitHub didn't answer as expected. Please try again in a moment.");
  return {
    version: data.sha,
    files: data.tree.flatMap(({ path, type, size = 0 }) => (type === "blob" ? [{ path, size }] : [])), // folders are part of the paths
    isCutOff: data.truncated,
  };
}

// The text of one file, or nothing if it isn't text (a picture, for example).
export async function readFile(repo: string, version: string, path: string) {
  const response = await ask(`https://raw.githubusercontent.com/${repo}/${version}/${encode(path)}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.subarray(0, 8000).includes(0)) return undefined; // text never contains a zero, and git uses the same trick
  return new TextDecoder().decode(bytes).replace(/\r\n?/g, "\n");
}

export const linkOnGitHub = (repo: string, version: string, path: string) => `https://github.com/${repo}/blob/${version}/${encode(path)}`;
