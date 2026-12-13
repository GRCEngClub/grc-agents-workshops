import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { validateInvariantDir } from "./invariants-validator.js";

const REPO_INVARIANTS_DIR = fileURLToPath(new URL("../../../../security/invariants", import.meta.url));
const AS_OF = "2026-12-10";

const RULE = [
  "[[invariant]]",
  'id = "require-tls"',
  'severity = "high"',
  'mode = "enforce"',
  'applies_to = ["services/**/*.ts"]',
  "body = '''",
  "All outbound requests must verify TLS certificates.",
  "'''",
];

const waiver = (expires: string): string[] => [
  "[[invariant.exception]]",
  'id = "legacy-waiver"',
  'paths = ["services/legacy.ts"]',
  `expires = "${expires}"`,
  'reason = "Legacy client is being replaced."',
];

/** Lints a throwaway directory holding the given files and returns the validator's result. */
function lint(files: Record<string, string[]>) {
  const dir = mkdtempSync(join(tmpdir(), "inv-test-"));
  try {
    for (const [name, lines] of Object.entries(files)) {
      writeFileSync(join(dir, name), lines.join("\n"));
    }
    return validateInvariantDir(dir, AS_OF);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("tracked security/invariants TOML library and inline exceptions are valid", () => {
  const result = validateInvariantDir(REPO_INVARIANTS_DIR, AS_OF);
  assert.deepEqual(result.errors, []);
  // Checks the shipped rules by name, not by count, so adding your own file keeps this green.
  for (const id of [
    "admin-routes-require-auth",
    "explicit-approved-cryptography",
    "webhooks-verify-signature-first",
    "outbound-fetches-block-ssrf",
    "ci-secrets-isolated-from-pr-code",
    "tls-rollout-staged-one-prod-resource",
    "write-tools-require-approval",
    "no-secrets-on-argv-or-raw-logs",
  ]) {
    assert.ok(result.invariants.includes(id), `missing invariant ${id}`);
  }
  for (const id of ["legacy-s3-content-md5-header", "legacy-vendor-export-migration"]) {
    assert.ok(result.exceptions.includes(id), `missing exception ${id}`);
  }
});

test("a well-formed rule with an unexpired waiver passes", () => {
  const result = lint({ "rule.toml": [...RULE, "", ...waiver("2027-01-31")] });
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.invariants, ["require-tls"]);
  assert.deepEqual(result.exceptions, ["legacy-waiver"]);
});

test("fails closed when a waiver has expired", () => {
  const result = lint({ "rule.toml": [...RULE, "", ...waiver("2025-01-01")] });
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0]!.message, /expired on 2025-01-01/);
});

test("fails closed when a waiver has no rule above it", () => {
  const result = lint({ "rule.toml": waiver("2027-01-31") });
  assert.ok(result.errors.some((e) => /must follow an \[\[invariant\]\] table/.test(e.message)));
});

test("fails closed on a misspelled table header instead of dropping the rule", () => {
  const second = RULE.map((line) => line.replace("[[invariant]]", "[[invarient]]").replace("require-tls", "rule-two"));
  const result = lint({ "rule.toml": [...RULE, "", ...second] });
  assert.ok(result.errors.some((e) => /Unknown table header \[\[invarient\]\]/.test(e.message)));
  // The first rule must survive untouched: the typo may not overwrite it.
  assert.deepEqual(result.invariants, ["require-tls"]);
});

test("fails closed on a misspelled exception header", () => {
  const typo = waiver("2020-01-01").map((line) => line.replace("[[invariant.exception]]", "[[invariant.exeption]]"));
  const result = lint({ "rule.toml": [...RULE, "", ...typo] });
  assert.ok(result.errors.some((e) => /Unknown table header/.test(e.message)));
});

test("fails closed on lines that are not TOML", () => {
  const broken = [...RULE.slice(0, 2), "severity = high", "this is not toml at all !!!", ...RULE.slice(3)];
  const result = lint({ "rule.toml": broken });
  assert.ok(result.errors.some((e) => /severity must be a quoted string/.test(e.message)));
  assert.ok(result.errors.some((e) => /Not a key = value line/.test(e.message)));
});

test("fails closed on a date that does not exist", () => {
  const result = lint({ "rule.toml": [...RULE, "", ...waiver("2027-13-45")] });
  assert.ok(result.errors.some((e) => /must set expires as a real YYYY-MM-DD date/.test(e.message)));
});

test("fails closed when the directory holds no rules at all", () => {
  const result = lint({});
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0]!.message, /No invariant files found/);
});
