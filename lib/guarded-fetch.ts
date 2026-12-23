import "server-only";
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { Readable } from "node:stream";

// Users can type any server address, and OUR server then calls it. Without this guard someone could enter an
// internal address and use our server to reach places they can't reach themselves. That attack is called SSRF.

export class BlockedAddressError extends Error {
  message =
    "Use a public address that starts with https://. The live site can't reach servers on your own computer or home network, like localhost.";
}

function blockList(family: "ipv4" | "ipv6", ranges: string[]) {
  const list = new BlockList();
  for (const range of ranges) {
    const [start, bits] = range.split("/");
    list.addSubnet(start, Number(bits), family);
  }
  return list;
}

// Everything that isn't the public internet, from IANA's lists of special-purpose addresses.
// Two lists, because in one shared list the IPv6 ranges would also block every IPv4 address.
const privateIPv4 = blockList("ipv4", [
  "0.0.0.0/8", // "any address on this computer"
  "10.0.0.0/8", // private networks
  "100.64.0.0/10", // inside internet providers
  "127.0.0.0/8", // this computer
  "169.254.0.0/16", // link-local, including the service that hands out secrets inside clouds (169.254.169.254)
  "172.16.0.0/12", // private networks
  "192.0.0.0/24", // reserved
  "192.0.2.0/24", // only for examples in documentation
  "192.88.99.0/24", // reserved
  "192.168.0.0/16", // home networks
  "198.18.0.0/15", // speed tests between network devices
  "198.51.100.0/24", // only for examples
  "203.0.113.0/24", // only for examples
  "224.0.0.0/3", // multicast and reserved
]);
const privateIPv6 = blockList("ipv6", [
  "::/3", // public IPv6 addresses all start with 2 or 3, so block 0 and 1 here...
  "4000::/2", // ...4 to 7...
  "8000::/1", // ...and 8 to f
  "2001::/23", // reserved, includes Teredo tunnels
  "2001:db8::/32", // only for examples
  "2002::/16", // 6to4 tunnels, which can hide a private IPv4 address
  "3fff::/20", // only for examples
]);

export function isPublicAddress(address: string): boolean {
  const version = isIP(address);
  if (version === 4) return !privateIPv4.check(address, "ipv4");
  if (version !== 6) return false; // not an IP address at all

  // Many mobile networks wrap IPv4 addresses in IPv6 ones (NAT64): 64:ff9b::a00:1 is really 10.0.0.1.
  const wrapped = /^64:ff9b::([\da-f]+):([\da-f]+)$/i.exec(address);
  if (wrapped) {
    const [high, low] = [parseInt(wrapped[1], 16), parseInt(wrapped[2], 16)];
    return isPublicAddress([high >> 8, high & 255, low >> 8, low & 255].join("."));
  }
  return !privateIPv6.check(address, "ipv6");
}

const inDevelopment = () => process.env.NODE_ENV === "development"; // on your own computer, localhost is fine

// The checks that need no DNS lookup. IP addresses written directly in the URL must be caught here:
// Node never calls publicLookup for them.
export function isAllowed(url: URL) {
  if (inDevelopment()) return true;
  const host = url.hostname.replace(/^\[|\]$/g, ""); // IPv6 addresses come in [brackets]
  return url.protocol === "https:" && (isIP(host) === 0 || isPublicAddress(host));
}

// Node calls this at the moment it connects. Checking here, not earlier, means a name can't pass the check
// and then point somewhere else a moment later ("DNS rebinding").
const publicLookup: LookupFunction = (hostname, options, callback) =>
  dns.lookup(hostname, { ...options, all: true }, (error, found) => {
    if (error) callback(error, []);
    else if (!found.every(({ address }) => isPublicAddress(address))) callback(new BlockedAddressError(), []);
    else if (options.all) callback(null, found);
    else callback(null, found[0].address, found[0].family);
  });

// No server may send more than this in one answer. An endless one would fill up our server's memory.
const MAX_ANSWER_BYTES = 10_000_000;

function stopWhenTooBig() {
  let received = 0;
  return new TransformStream<Uint8Array, Uint8Array>({
    transform(piece, controller) {
      received += piece.byteLength;
      if (received > MAX_ANSWER_BYTES) throw new Error("The server sent too much data");
      controller.enqueue(piece);
    },
  });
}

// Works like fetch(), but only reaches public https:// servers and never follows redirects.
export async function guardedFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = new Request(input, init);
  const url = new URL(request.url);
  if (!isAllowed(url)) throw new BlockedAddressError();
  const body = request.body ? Buffer.from(await request.arrayBuffer()) : undefined;

  const answer = await new Promise<http.IncomingMessage>((resolve, reject) => {
    const send = url.protocol === "https:" ? https.request : http.request;
    send(url, {
      method: request.method,
      headers: Object.fromEntries(request.headers),
      lookup: inDevelopment() ? undefined : publicLookup,
      signal: request.signal,
    })
      .on("response", resolve)
      .on("error", reject)
      .end(body);
  });

  return new Response((Readable.toWeb(answer) as ReadableStream).pipeThrough(stopWhenTooBig()), {
    status: answer.statusCode,
    headers: answer.headers as Record<string, string>,
  });
}
