# SDLC AI Code Review Template (`@grok/agent-sdk` + `BUGBOT.md`)

Shows how to wire **AI code review into the SDLC** alongside deterministic CI
(`.github/workflows/ci.yml`, `scripts/safety-sweep.mjs`, `tests/approval-gate.test.ts`)
for change-control accountability (SOC 2 CC8.1).

## What is included

- `BUGBOT.md`: copy-pasteable PR review ruleset (place at `.cursor/BUGBOT.md`
  in your repo) encoding blocking GRC and agent-security invariants.
- `bot/lib/diff-checks.ts` + `diff-checks.test.ts`: deterministic static diff
  checks (a write tool missing `needsApproval: true` or the `ctx.approvedBy`
  check, a diff that removes either one, sandbox `grep` regressions, plain
  `http://` external endpoints, and planted prompt-injection comments). They
  are pattern checks: they catch common mistakes, and review still decides.
- Root [`security/invariants/`](../../security/invariants/README.md) (8 TOML invariants + 2 expiring exceptions) + `bot/lib/invariants-validator.ts` + `npm run check:invariants`:
  declarative security invariants with expiring exceptions and fail-closed
  TOML validation unit tests (`invariants-validator.test.ts`).
- `bot/channels/github.ts`: GitHub PR channel (`cursorAccount: true`,
  comment-only) waking on `opened` / `synchronize` events to
  comment on diffs without ever merging.
- `bot/sandbox/workspace/samples/sample-pr.diff`: fictional Brindlow Software
  PR diff with three planted issues for local testing.
- `bot/tools/record_review_finding.ts`: approval-gated write recording durable
  review evidence with `ctx.approvedBy`.

## Try it locally

```bash
npm run validate -w agents/sdlc-code-review
npm test -w agents/sdlc-code-review
npm run check:invariants
npx agent-sdk serve --dir agents/sdlc-code-review --dev
```

In the playground (`/sdlc-code-review/playground`), ask:

```text
Review samples/sample-pr.diff before merge.
```

To attach live GitHub pull request events without a public webhook URL:

```bash
npx agent-sdk serve --dir agents/sdlc-code-review --cursor-events --repo owner/repo
```
