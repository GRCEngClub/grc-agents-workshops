# Security Questionnaires Bot (Grok Bot Template)

No-code Grok Bot template for answering customer security questionnaires and ad-hoc security questions strictly from an approved knowledge base, with human-in-the-loop review and daily queue routines.

## Files

- [`recipe.json`](recipe.json) — complete Grok Bot template recipe (`profile`, `memory`, `skills`, `routines`, `gettingStarted`)
- [`instructions.md`](instructions.md) — copy-paste standing rules for manual setup
- [`demo-approved-answers.md`](demo-approved-answers.md) — five fictional Brindlow Software KB entries for a 15-minute live build-along (deliberately omits SCIM and uptime SLA % so you can test the refusal guardrails)

## 15-minute build-along

1. **Create the bot:** open Grok Bot, create a new bot (e.g., `Questionnaires Demo`), paste [`instructions.md`](instructions.md) as its standing rules, and confirm with `What are your rules?`.
2. **Give it truth:** upload [`demo-approved-answers.md`](demo-approved-answers.md) (or connect your real Notion KB / repo) and test three prompts:
   - Covered: `Acme Bank asks: do you encrypt data at rest?` → should quote `ENC-001` verbatim.
   - Missing topic: `Do you support SCIM provisioning?` → should state what is missing and who should own it.
   - Number trap: `What is your uptime SLA percentage?` → should refuse to invent a percentage.
3. **Add one routine:** ask the bot in plain English to create a weekday 9 AM routine that reviews open tracker items, lists missing KB entries with owners, drafts a follow-up note without sending, and replies with one line when nothing changed.

## Graduating to code

When you want deterministic link policy enforcement, unit-tested Markdown parsing, approval-gated writes in code, and CI/evals, see [`agents/questionnaire/`](../../agents/questionnaire/README.md).
