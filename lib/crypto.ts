import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// AES-256-GCM scrambles the text and also notices any later change to it.
// Stored as base64 of: iv (12 bytes) + tag (16 bytes) + scrambled text.
const IV_BYTES = 12;
const TAG_BYTES = 16;

function masterKey() {
  const key = Buffer.from(process.env.KEY_ENCRYPTION_SECRET ?? "", "base64");
  if (key.length !== 32) throw new Error("KEY_ENCRYPTION_SECRET must be 32 random bytes in base64 (see .env.example)");
  return key;
}

// `context` says where the text belongs (workspace, provider, address). It isn't secret, but the same context
// is needed to unlock. So an encrypted key copied to another workspace or server address is useless there.
export function encrypt(text: string, context: (string | null)[]) {
  const iv = randomBytes(IV_BYTES); // must be new every time: reusing one breaks AES-GCM
  const cipher = createCipheriv("aes-256-gcm", masterKey(), iv).setAAD(Buffer.from(JSON.stringify(context)));
  const scrambled = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), scrambled]).toString("base64");
}

// Throws if the text was changed, the context differs, or the master secret isn't the one it was locked with.
export function decrypt(encrypted: string, context: (string | null)[]) {
  const bytes = Buffer.from(encrypted, "base64");
  const decipher = createDecipheriv("aes-256-gcm", masterKey(), bytes.subarray(0, IV_BYTES), { authTagLength: TAG_BYTES })
    .setAAD(Buffer.from(JSON.stringify(context)))
    .setAuthTag(bytes.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
  return Buffer.concat([decipher.update(bytes.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]).toString("utf8");
}
