#!/usr/bin/env node
/**
 * Fail-closed CI linter for declarative security/invariants/*.toml files and
 * expiring exceptions. Runs via `npm run check:invariants`.
 */
import { fileURLToPath } from "node:url";
import { validateInvariantDir } from "../agents/sdlc-code-review/bot/lib/invariants-validator.ts";

const DIR = fileURLToPath(new URL("../security/invariants", import.meta.url));
const todayIso = new Date().toISOString().slice(0, 10);
const { invariants, exceptions, errors } = validateInvariantDir(DIR, todayIso);

if (errors.length > 0) {
  for (const err of errors) {
    console.error(`${err.file}: ${err.message}`);
  }
  console.error(`\ninvariants check: ${errors.length} error(s).`);
  process.exit(1);
}

console.log(
  `invariants check: ${invariants.length} invariants and ${exceptions.length} unexpired exceptions valid (as of ${todayIso})`,
);
