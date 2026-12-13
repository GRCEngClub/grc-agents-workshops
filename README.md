# GRC Agents Workshops

Slides and runnable code from two [GRC Engineering Club](https://github.com/GRCEngClub)
live sessions led by Ethan Troy.

| Session | Date | Deck | Code |
| --- | --- | --- | --- |
| **Building GRC Agents for Security Questionnaires and Vendor Due Diligence** | Wed Dec 9, 2026 | [`decks/2026-12-09-questionnaires-and-vendor-due-diligence.html`](decks/2026-12-09-questionnaires-and-vendor-due-diligence.html) (28 slides) | [`grok-bot-templates/`](grok-bot-templates/README.md), [`agents/vendor-intake`](agents/vendor-intake), [`agents/tprm-monitor`](agents/tprm-monitor), [`agents/questionnaire`](agents/questionnaire), [`templates/agent-sdk-starter`](templates/agent-sdk-starter/README.md) |
| **AI Code Review in the SDLC** | Thu Dec 10, 2026 | [`decks/2026-12-10-ai-code-review-in-the-sdlc.html`](decks/2026-12-10-ai-code-review-in-the-sdlc.html) (19 slides) | [`agents/sdlc-code-review`](agents/sdlc-code-review), [`security/invariants/`](security/invariants/README.md), [`scripts/check-invariants.mjs`](scripts/check-invariants.mjs), [`scripts/safety-sweep.mjs`](scripts/safety-sweep.mjs), [`.github/workflows/ci.yml`](.github/workflows/ci.yml) |

Each deck is a self-contained HTML file — open it in any browser (arrows/`Space`
to navigate, `N` for speaker notes, `G` for overview grid). All company, vendor,
and knowledge-base fixtures under [`company/`](company/README.md) are fictional
demo data for **Brindlow Software** (`brindlow.example`).

## What's in the repo

### No-code templates (Grok Bot)

| Template | What it does | Files |
| --- | --- | --- |
| [`grok-bot-templates/questionnaires`](grok-bot-templates/questionnaires/README.md) | Answers customer security questions verbatim from an approved KB, tracks open requests, drafts email cards, and runs daily queue routines | `recipe.json`, `instructions.md`, `demo-approved-answers.md` |
| [`grok-bot-templates/tprm-watch`](grok-bot-templates/tprm-watch/README.md) | Weekly vendor watch (CISA KEV, breach news, expiring SOC 2 / ISO attestations) with every item labeled `confirmed` or `unconfirmed` | `recipe.json`, `instructions.md` |

### Code-first agents (`@grok/agent-sdk`)

| Agent | What it does | Approval-gated write |
| --- | --- | --- |
| [`agents/vendor-intake`](agents/vendor-intake) | Point-in-time vendor assessment: intake parsing, registry dedup, CISA KEV + FIRST EPSS + RDAP checks, trusted auditor lookup, deterministic 0–100 risk scoring | `record_assessment` |
| [`agents/tprm-monitor`](agents/tprm-monitor) | Ongoing TPRM: reassessments due, new KEV hits on registered vendors, scan vs. registry reconciliation | `update_vendor_status` |
| [`agents/questionnaire`](agents/questionnaire) | Questionnaire drafting from a vetted Markdown KB with deterministic link policy and escalation on gaps | `record_blessed_answer` |
| [`agents/sdlc-code-review`](agents/sdlc-code-review) | SDLC PR review agent (`BUGBOT.md`, GitHub PR channel, deterministic diff checks, sample PR diff, and the linter for [`security/invariants/`](security/invariants/README.md)) | `record_review_finding` |
| [`templates/agent-sdk-starter`](templates/agent-sdk-starter) | Minimal copy-paste [`@grok/agent-sdk`](https://cursor.com/docs/sdk) blank template (`bot/`, policy helper + tests, approval-gated write, Slack channel, smoke eval) | `record_decision` |

## Quickstart

Requires **Node 22.13+** (use Node, not Bun) and a **Cursor account** for live
model turns (deterministic checks and unit/integration tests need no login).

```bash
git clone https://github.com/GRCEngClub/grc-agents-workshops.git
cd grc-agents-workshops
npm install
npx agent-sdk login          # one-time; opens a browser
npm run dev                  # serves every agent under agents/
```

Open `http://127.0.0.1:3000/` for the index, or jump straight to a playground at
`http://127.0.0.1:3000/<slug>/playground`:

- **vendor-intake:** paste the sample intake from [`agents/vendor-intake/README.md`](agents/vendor-intake/README.md)
- **tprm-monitor:** `Run the weekly TPRM digest.`
- **questionnaire:** `Questionnaire row: Are you FedRAMP authorized?`
- **sdlc-code-review:** `Review samples/sample-pr.diff before merge.`

To run a single agent: `npx agent-sdk serve --dir agents/<slug> --dev`.

## Core patterns

Each code-first agent follows the same layout: `bot/agent.ts` (model and
sandbox/egress config), `bot/instructions.md` (routing and hard rules),
`bot/skills/*.md` (focused runbooks), `bot/tools/*.ts` (typed server tools),
`bot/lib/` (deterministic logic + unit tests), `bot/channels/` (optional
Slack/GitHub), and `evals/`.

- **Policy in code, judgment in skills.** Risk scoring, auditor lookup, link
  policy, registry joins, diff checks, and invariant linting live in unit-tested
  TypeScript so the same inputs always produce the same result.
- **Untrusted input is data.** Intake forms, questionnaire rows, and PR diffs
  include planted prompt-injection fixtures that the agents flag and ignore.
- **Never assume a yes.** The KB includes explicit `No.` answers, and gaps
  escalate to an owner instead of guessing.
- **Approval-gated writes.** Every write tool sets `needsApproval: true`,
  verifies `ctx.approvedBy` from the platform (refusing direct unapproved calls),
  stubs itself in evals, and writes locally to gitignored overlays so fixtures
  stay clean.

## Slack (optional)

The three Brindlow agents ship `bot/channels/slack.ts` with `toolApprovals: true`
for Approve / Deny cards in Slack threads:

```bash
npx agent-sdk slack create --dir agents/vendor-intake --name "Vendor Intake Agent"
```

Tokens are written to a gitignored `.env.local`. Without tokens, Slack stays
idle and the local playground keeps working. See
[`agents/vendor-intake/bot/channels/slack.ts`](agents/vendor-intake/bot/channels/slack.ts)
for channel-post configuration.

## Adapt to your org

1. Copy [`company/`](company/README.md) outside the repo, replace the profile,
   KB, vendor registry, and auditor registry with your own, and set
   `GRC_DEMO_COMPANY_DIR=/path/to/your/company`.
2. Swap `bot/lib/registry.ts` or `bot/lib/kb.ts` when integrating with your
   real TPRM platform or knowledge base.
3. Add `bot/schedules/*.ts` for recurring TPRM digests, or attach
   `agents/sdlc-code-review` to GitHub PR events with `--cursor-events --repo owner/repo`.
4. Copy [`security/invariants/`](security/invariants/README.md) and
   [`agents/sdlc-code-review/BUGBOT.md`](agents/sdlc-code-review/BUGBOT.md)
   (`.cursor/BUGBOT.md`) into your own repo to start with merge-blocking SDLC
   checks.

## Verify

```bash
npm run validate          # structural checks on every agent
npm run check             # tsc --noEmit across workspaces and tests/
npm test                  # unit tests, script tests, and approval-gate integration suite
npm run safety-sweep      # scans for leaked secrets, private links, and foreign npm registries
npm run check:invariants  # lints security/invariants/*.toml and fails on expired exceptions
npm run eval              # smoke evals (requires Cursor login)
```

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) shows how these steps wire
into a GitHub Actions PR gate. You can also invoke individual read tools
directly without a model turn:

```bash
npx agent-sdk tool call kev_search --dir agents/vendor-intake --input '{"vendor":"Fathomsearch"}'
npx agent-sdk tool call lookup_auditor --dir agents/vendor-intake --input '{"name":"Harborview Assurance LLP","evidenceType":"soc2"}'
```

## License

Workshop materials in this repo are MIT licensed — see [LICENSE](LICENSE).
`@grok/agent-sdk` (and its `@cursor/sdk` dependency) is governed separately by
the [Cursor Terms of Service](https://cursor.com/terms-of-service).
