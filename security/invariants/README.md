# Declarative Security Invariants

Eight real-world SDLC security invariants with inline expiring
`[[invariant.exception]]` blocks in the TOML format taught in
[`decks/2026-12-10-ai-code-review-in-the-sdlc.html`](../../decks/2026-12-10-ai-code-review-in-the-sdlc.html).

## Invariants

| File | ID | Severity | Mode | Owner | Scope |
| --- | --- | --- | --- | --- | --- |
| [`admin-route-auth.toml`](admin-route-auth.toml) | `admin-routes-require-auth` | `high` | `enforce` | `appsec` | Admin & privileged routes |
| [`cryptography-algorithms.toml`](cryptography-algorithms.toml) | `explicit-approved-cryptography` | `high` | `enforce` | `appsec` | Explicit approved/forbidden crypto algorithms (+ inline exception) |
| [`webhook-signature-first.toml`](webhook-signature-first.toml) | `webhooks-verify-signature-first` | `high` | `enforce` | `appsec` | Constant-time webhook verification before parse |
| [`ssrf-egress-controls.toml`](ssrf-egress-controls.toml) | `outbound-fetches-block-ssrf` | `high` | `enforce` | `appsec` | HTTPS public DNS, manual redirects, byte caps |
| [`ci-untrusted-checkout.toml`](ci-untrusted-checkout.toml) | `ci-secrets-isolated-from-pr-code` | `high` | `enforce` | `sec-infra` | GitHub Actions permissions, SHA pinning, PR isolation |
| [`tls-rollout-safety.toml`](tls-rollout-safety.toml) | `tls-rollout-staged-one-prod-resource` | `medium` | `shadow` | `infra-sec` | Non-prod first, one prod TLS listener per PR |
| [`write-tool-approval.toml`](write-tool-approval.toml) | `write-tools-require-approval` | `high` | `enforce` | `appsec` | `needsApproval: true`, `ctx.approvedBy`, eval stubs (+ inline exception) |
| [`no-argv-secrets-or-raw-logs.toml`](no-argv-secrets-or-raw-logs.toml) | `no-secrets-on-argv-or-raw-logs` | `high` | `enforce` | `appsec` | No secrets on `argv` or raw user strings in logs |

## Inline expiring exceptions (`[[invariant.exception]]`)

Exceptions live directly under their parent `[[invariant]]` in the same `.toml`
file so one CODEOWNERS rule protects both the rule and its waivers:

- `write-tool-approval.toml`: `legacy-vendor-export-migration` (expires `2027-06-30`)
- `cryptography-algorithms.toml`: `legacy-s3-content-md5-header` (scoped to path + `line`, expires `2027-03-31`)

Once a waiver's `expires` date passes, `npm run check:invariants` fails on
purpose so the finding gets fixed or explicitly renewed. For urgent incident
hotfixes blocked by a `high` invariant, pair the gate with an audited
break-glass path in your merge queue.

## Use them in your own repo

1. Start with one rule. Copy the file closest to a check your team already does
   by hand, then rewrite `title`, `applies_to`, and `body` for your codebase.
2. Make it testable. Name exact algorithms, routes, or required ordering — if
   two reviewers could disagree on pass/fail, tighten the rule.
3. Run in `mode = "shadow"` first and review what it flags before flipping to
   `enforce`.
4. Record known violations as `[[invariant.exception]]` blocks with a `reason`,
   an `expires` date, and exact `paths` (plus `line` when practical).
5. Always load rules and exceptions from the base branch (`origin/main`), never
   from the PR head, so a PR cannot waive itself.

## Validate (fail closed)

```bash
npm run check:invariants
```

Lints `security/invariants/*.toml` (structure, unique kebab-case IDs, valid
severities/modes, non-empty `applies_to` and exception `paths`/`reason`, and
real, unexpired UTC `YYYY-MM-DD` dates). It validates the rule library itself;
reviewers (human or AI) judge diffs against the rules.
