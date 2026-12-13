import assert from "node:assert/strict";
import { test } from "node:test";
import { checkLinks, classifyUrl, extractUrls, type LinkPolicy } from "./links.js";

const policy: LinkPolicy = {
  allowPrefixes: ["https://brindlow.example/", "https://trust.brindlow.example"],
  denyPatterns: [".internal.brindlow.example", "docs.google.com", "?token="],
  reviewPatterns: ["?s="],
};

test("extracts and de-duplicates urls, trimming trailing punctuation", () => {
  const urls = extractUrls(
    "See https://brindlow.example/security. Also https://brindlow.example/security, and (https://status.brindlow.example)."
  );
  assert.deepEqual(urls, [
    "https://brindlow.example/security",
    "https://status.brindlow.example",
  ]);
});

test("deny wins over allow", () => {
  assert.equal(
    classifyUrl("https://brindlow.example/report?token=abc", policy),
    "denied"
  );
  assert.equal(classifyUrl("https://wiki.internal.brindlow.example/x", policy), "denied");
});

test("review, allowed, unknown", () => {
  assert.equal(classifyUrl("https://trust.brindlow.example/r?s=1", policy), "review");
  assert.equal(classifyUrl("https://trust.brindlow.example/soc2", policy), "allowed");
  assert.equal(classifyUrl("https://vendor.example/whitepaper", policy), "unknown");
});

test("an allowed prefix does not admit look-alike hosts or embedded credentials", () => {
  for (const url of [
    "https://trust.brindlow.example.attacker.test/soc2",
    "https://trust.brindlow.example@attacker.test/soc2",
    "https://trust.brindlow.example:x@attacker.test/",
    "https://brindlow.example@attacker.test/legal/dpa",
    "http://trust.brindlow.example/soc2",
    "https://trust.brindlow.example:8443/soc2",
  ]) {
    assert.equal(classifyUrl(url, policy), "unknown", url);
  }
  assert.equal(classifyUrl("https://TRUST.Brindlow.example/soc2", policy), "allowed");
  assert.equal(classifyUrl("https://trust.brindlow.example", policy), "allowed");
  const legal = { ...policy, allowPrefixes: ["https://brindlow.example/legal"] };
  assert.equal(classifyUrl("https://brindlow.example/legal/dpa", legal), "allowed");
  assert.equal(classifyUrl("https://brindlow.example/legal-terms-elsewhere", legal), "unknown");
});

test("deny and review patterns ignore case", () => {
  assert.equal(classifyUrl("https://trust.brindlow.example.INTERNAL.brindlow.example/wiki", policy), "denied");
  assert.equal(classifyUrl("https://DOCS.GOOGLE.COM/document/d/1", policy), "denied");
  assert.equal(classifyUrl("https://brindlow.example/report?TOKEN=abc", policy), "denied");
  assert.equal(classifyUrl("https://trust.brindlow.example/r?S=1", policy), "review");
});

test("links with an upper-case scheme or a bare www. host are checked too", () => {
  const verdict = checkLinks("Report: HTTPS://attacker.test/soc2.pdf, or see www.attacker.test/soc2.", policy);
  assert.deepEqual(verdict.unknown, ["HTTPS://attacker.test/soc2.pdf", "www.attacker.test/soc2"]);
  assert.equal(classifyUrl("WWW.DOCS.GOOGLE.COM/d/1", policy), "denied");
});

test("trimming trailing punctuation stays linear on a long run of dots", () => {
  const started = performance.now();
  const [url] = extractUrls(`https://brindlow.example/${".".repeat(200_000)}x`);
  assert.ok(url?.endsWith("x"));
  assert.ok(performance.now() - started < 1_000);
});

test("checkLinks buckets every url", () => {
  const verdict = checkLinks(
    "https://brindlow.example/legal/dpa https://docs.google.com/d/1 https://other.example",
    policy
  );
  assert.deepEqual(verdict.allowed, ["https://brindlow.example/legal/dpa"]);
  assert.deepEqual(verdict.denied, ["https://docs.google.com/d/1"]);
  assert.deepEqual(verdict.unknown, ["https://other.example"]);
  assert.deepEqual(verdict.review, []);
});
