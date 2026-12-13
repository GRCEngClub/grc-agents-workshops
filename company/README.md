# Brindlow Software (fictional)

This folder is the GRC data the three demo agents read. Everything in it is
made up. Brindlow Software is a fictional B2B SaaS company that sells
Ledgerline, a cloud accounting platform for mid-market companies. Its domain
is `brindlow.example` and every vendor, customer, person, and document here
is invented for the demo.

The agents find this folder by walking up from their own directory. Set
`GRC_DEMO_COMPANY_DIR=/path/to/your/company` to point every agent at your
own data instead. Keep the file names; change the contents.

## What lives here

| Path | Used by | What it is |
| --- | --- | --- |
| `profile.json` | all | Company facts: name, domain, trust center URL, certifications held and not held, owner roles, and optional `asOf` |
| `policies/vendor-security-policy.md` | vendor-intake (`rate-vendor` skill) | Vendor tiers, inherent risk, residual rating rules |
| `vendors/registry.json` | vendor-intake, tprm-monitor | The vendor inventory: one row per vendor with tier, ratings, status, next reassessment |
| `vendors/auditors.json` | vendor-intake | Curated fictional trusted auditor registry (CPA firms, ISO certification bodies, compliance platforms) for `lookup_auditor` |
| `vendors/detected-integrations.json` | tprm-monitor | A simulated scan of dependencies and environment variables (what a codebase scan would find) |
| `vendors/assessments/` | vendor-intake | Assessments the agent writes after approval (gitignored) |
| `kb/topics.json` | questionnaire | Topic routing: keywords to response file |
| `kb/canonical-links.json` | questionnaire | Which URLs may appear in customer-facing text |
| `kb/responses/*.md` | questionnaire | Vetted questionnaire answers (Short, Long, Aliases, Links) |
| `kb/blessed-answers.jsonl` | questionnaire | Append-only log of answers a human approved |

## Replacing it with your org

1. Copy this folder outside the repo.
2. Update `profile.json` (and update company references in agent instructions,
   skills, and KB files to match). Remove `asOf` to compare dates against the
   real clock instead of the pinned demo date.
3. Replace `kb/responses/*.md` with your vetted answers, keeping the `##`
   question and `**Short:**` / `**Long:**` / `**Aliases:**` / `**Links:**`
   labels.
4. Replace `vendors/registry.json` and `vendors/auditors.json`, or swap
   `bot/lib/registry.ts` for your TPRM platform's API.
5. Set `GRC_DEMO_COMPANY_DIR=/path/to/your/company` and restart the agents.
