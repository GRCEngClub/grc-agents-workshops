# TPRM Vendor Watch Bot (Grok Bot Template)

No-code Grok Bot template for continuous third-party risk monitoring: weekly CISA KEV and breach checks across your vendor list, plus overdue reassessment and stale attestation reminders.

## Files

- [`recipe.json`](recipe.json) — complete Grok Bot template recipe (`profile`, `memory`, `skills`, `routines`, `gettingStarted`)
- [`instructions.md`](instructions.md) — copy-paste standing rules for manual setup

## Quickstart

1. Create a new bot in Grok Bot using [`recipe.json`](recipe.json) (or paste [`instructions.md`](instructions.md)).
2. Upload your vendor inventory (to try it immediately with fictional data, upload [`company/vendors/registry.json`](../../company/vendors/registry.json)).
3. Test with: `Run a weekly vendor watch and list any overdue or upcoming reassessments.`

## Graduating to code

When you need deterministic 0–100 risk scoring, trusted auditor registry lookups, live CISA KEV/EPSS/RDAP tools, approval-gated writes, unit tests, and evals, see:

- [`agents/vendor-intake/`](../../agents/vendor-intake/README.md) — point-in-time vendor security assessments
- [`agents/tprm-monitor/`](../../agents/tprm-monitor/README.md) — code-first continuous monitoring & integration reconciliation
