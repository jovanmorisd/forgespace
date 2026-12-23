import dns from "node:dns";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { BlockedAddressError, guardedFetch, isAllowed, isPublicAddress } from "./guarded-fetch";

// A small server on this computer. It notes every connection and page, so "blocked" really means "never touched".
let connections = 0;
let pages: string[] = [];
let endlessClosed = false;
const server = http.createServer(async (request, response) => {
  pages.push(request.url!);
  if (request.url === "/redirect") return response.writeHead(302, { location: "/secret" }).end();
  if (request.url === "/slow") return; // never answers
  if (request.url === "/weird") return void request.socket.end("HTTP/1.1 999 Weird\r\ncontent-length: 0\r\n\r\n");
  if (request.url === "/endless") {
    const more = () => {
      while (!response.destroyed && response.write(Buffer.alloc(100_000)));
    };
    response.on("drain", more).on("close", () => (endlessClosed = true));
    return more();
  }
  if (request.url === "/stream") {
    response.write("one ");
    return void setTimeout(() => response.end("two"), 20);
  }
  let body = "";
  for await (const chunk of request) body += chunk;
  response.setHeader("content-type", "application/json");
  response.end(JSON.stringify({ method: request.method, key: request.headers.authorization, body }));
});
server.on("connection", () => connections++);

let port: number;
beforeAll(async () => {
  await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
  port = (server.address() as AddressInfo).port;
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
});
beforeEach(() => {
  connections = 0;
  pages = [];
  vi.restoreAllMocks();
});

function pretendDnsSays(...addresses: string[]) {
  const answer = addresses.map((address) => ({ address, family: address.includes(":") ? 6 : 4 }));
  const fake = (_name: string, _options: unknown, callback: (error: null, found: typeof answer) => void) =>
    callback(null, answer);
  return vi.spyOn(dns, "lookup").mockImplementation(fake as unknown as typeof dns.lookup);
}

describe("isPublicAddress", () => {
  it.each([
    "8.8.8.8",
    "104.18.2.1",
    "172.32.0.1",
    "100.128.0.1",
    "2606:4700::1111",
    "2a00:1450:4001::200e",
    "64:ff9b::808:808", // 8.8.8.8 wrapped by a mobile network (NAT64)
  ])("allows %s", (address) => expect(isPublicAddress(address)).toBe(true));

  it.each([
    ["this computer", "127.0.0.1"],
    ["this computer (IPv6)", "::1"],
    ["any address", "0.0.0.0"],
    ["home network", "192.168.1.10"],
    ["office network", "10.1.2.3"],
    ["office network, upper edge", "172.31.255.255"],
    ["cloud secrets service", "169.254.169.254"],
    ["cloud secrets service (IPv6)", "fd00:ec2::254"],
    ["internet provider's inside", "100.64.0.1"],
    ["broadcast", "255.255.255.255"],
    ["link-local IPv6", "fe80::1"],
    ["127.0.0.1 dressed up as IPv6", "::ffff:127.0.0.1"],
    ["10.0.0.1 wrapped by NAT64", "64:ff9b::a00:1"],
    ["the cloud secrets service wrapped by NAT64", "64:FF9B::A9FE:A9FE"],
    ["10.0.0.1 through a 6to4 address", "2002:a00:1::"],
    ["not an address at all", "example.com"],
  ])("blocks %s: %s", (_what, address) => expect(isPublicAddress(address)).toBe(false));
});

describe("on the live site", () => {
  it.each([
    "http://api.groq.com/openai/v1", // not encrypted: the key could be read on the way
    "ftp://example.com",
    "https://127.0.0.1/v1",
    "https://2130706433/v1", // 127.0.0.1 written as one number
    "https://0x7f.1/v1", // 127.0.0.1 in hexadecimal
    "https://[::ffff:169.254.169.254]/v1",
    "https://169.254.169.254/latest/meta-data",
  ])("refuses %s", async (url) => {
    expect(isAllowed(new URL(url))).toBe(false);
    await expect(guardedFetch(url)).rejects.toThrow(BlockedAddressError);
  });

  it("refuses localhost without ever connecting to it", async () => {
    await expect(guardedFetch(`https://localhost:${port}/`)).rejects.toThrow(BlockedAddressError);
    await expect(guardedFetch(`https://127.0.0.1:${port}/`)).rejects.toThrow(BlockedAddressError);
    expect(connections).toBe(0);
  });

  it("refuses an innocent-looking name that leads to a private address", async () => {
    pretendDnsSays("10.0.0.5");
    await expect(guardedFetch("https://looks-harmless.example/v1")).rejects.toThrow(BlockedAddressError);
  });

  it("refuses a name with one public and one private address", async () => {
    pretendDnsSays("8.8.8.8", "127.0.0.1");
    await expect(guardedFetch(`https://mixed.example:${port}/`)).rejects.toThrow(BlockedAddressError);
    expect(connections).toBe(0);
  });

  it("looks the name up only once, so the answer can't change between the check and the connection", async () => {
    const lookup = pretendDnsSays("127.0.0.1");
    await expect(guardedFetch("https://changes-its-mind.example/")).rejects.toThrow(BlockedAddressError);
    expect(lookup).toHaveBeenCalledTimes(1);
  });
});

describe("while developing on your own computer", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "development");
  });

  it("reaches localhost and passes on the method, headers and body", async () => {
    const response = await guardedFetch(`http://localhost:${port}/`, {
      method: "POST",
      headers: { authorization: "Bearer test" },
      body: "hello",
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(await response.json()).toEqual({ method: "POST", key: "Bearer test", body: "hello" });
  });

  it("streams the answer piece by piece", async () => {
    const response = await guardedFetch(`http://localhost:${port}/stream`);
    const pieces: string[] = [];
    for await (const piece of response.body as unknown as AsyncIterable<Uint8Array>) pieces.push(Buffer.from(piece).toString());
    expect(pieces).toEqual(["one ", "two"]);
  });

  it("does not follow redirects", async () => {
    const response = await guardedFetch(`http://localhost:${port}/redirect`);
    expect(response.status).toBe(302);
    expect(pages).toEqual(["/redirect"]);
  });

  it("gives up when time runs out", async () => {
    await expect(guardedFetch(`http://localhost:${port}/slow`, { signal: AbortSignal.timeout(50) })).rejects.toThrow();
  });

  it("hangs up on a server that never stops sending", async () => {
    const response = await guardedFetch(`http://localhost:${port}/endless`);
    await expect(response.text()).rejects.toThrow("too much data");
    await vi.waitFor(() => expect(endlessClosed).toBe(true));
  });

  it("closes the connection when we stop reading", async () => {
    endlessClosed = false;
    const response = await guardedFetch(`http://localhost:${port}/endless`);
    await response.body?.cancel();
    await vi.waitFor(() => expect(endlessClosed).toBe(true));
  });

  it("turns a nonsense answer into an ordinary error", async () => {
    await expect(guardedFetch(`http://localhost:${port}/weird`)).rejects.toThrow();
  });
});
