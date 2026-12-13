import assert from "node:assert/strict";
import { test } from "node:test";
import { parseResponseFile, scoreEntry, searchKb, tokenize } from "./kb.js";

const SAMPLE = `# Cryptography

## Is customer data encrypted at rest?

<!-- id: BRI-CR-01 -->

**Short:** Yes.

**Long:**

Customer data is encrypted at rest using AES-256.

Keys live in a KMS.

**Aliases:** encryption at rest, AES-256

**Links:**
- https://brindlow.example/security

---

## Do you support customer-managed encryption keys (CMEK or BYOK)?

<!-- id: BRI-CR-03 -->

**Short:** Not currently.

**Aliases:** CMEK, BYOK, bring your own key
`;

test("parses labelled blocks", () => {
  const entries = parseResponseFile(SAMPLE, "cryptography", "responses/cryptography.md");
  assert.equal(entries.length, 2);
  const [first, second] = entries;
  assert.equal(first?.id, "BRI-CR-01");
  assert.equal(first?.short, "Yes.");
  assert.match(first?.long ?? "", /AES-256/);
  assert.match(first?.long ?? "", /Keys live in a KMS/);
  assert.deepEqual(first?.aliases, ["encryption at rest", "AES-256"]);
  assert.deepEqual(first?.links, ["https://brindlow.example/security"]);
  assert.equal(second?.long, "");
  assert.equal(second?.links.length, 0);
});

test("tokenize drops stopwords and punctuation", () => {
  assert.deepEqual(tokenize("Do you encrypt data at rest?"), ["encrypt", "data", "rest"]);
});

test("alias phrase match outranks a weak token overlap", () => {
  const entries = parseResponseFile(SAMPLE, "cryptography", "responses/cryptography.md");
  const results = searchKb("Do you offer BYOK?", 5, entries);
  assert.equal(results[0]?.id, "BRI-CR-03");
  assert.ok(scoreEntry(entries[1]!, "byok") > scoreEntry(entries[0]!, "byok"));
});

test("no overlap yields no results", () => {
  const entries = parseResponseFile(SAMPLE, "cryptography", "responses/cryptography.md");
  assert.deepEqual(searchKb("penguin migration", 5, entries), []);
});
