// Loaded into the website's server during browser tests only (see playwright.config.mts).
// The live site refuses to call addresses on your own computer, and the tests must not switch that protection off.
// So the test user types a public-looking address, it passes the real check, and only here it's led to our pretend AI.
import http from "node:http";
import https from "node:https";

const realRequest = https.request;
https.request = (url, options, ...rest) =>
  url.hostname === "pretend-ai.example"
    ? http.request(new URL(url.pathname + url.search, "http://127.0.0.1:3009"), { ...options, lookup: undefined }, ...rest)
    : realRequest(url, options, ...rest);
