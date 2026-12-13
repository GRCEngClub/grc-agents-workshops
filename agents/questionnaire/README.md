# Questionnaire Agent

Answers security questionnaire rows for the fictional Brindlow Software from
a vetted knowledge base. Drafts only; a person sends.

What it shows:

- a knowledge base as Markdown with a strict entry shape, parsed by a
  server tool (`search_kb`) so the model never free-reads files
- a deterministic link policy (`check_links`) that keeps internal or
  unvetted URLs out of customer text
- "never assume a yes": the KB contains real `No.` and `Not currently.`
  answers, and the eval checks that a `No` survives
- prompt-injection handling for untrusted rows
- one approval-gated write (`record_blessed_answer`) that appends to a
  gitignored overlay, with Slack Approve / Deny cards when the channel is
  connected

## Run

```bash
npm install            # from the repo root
npx agent-sdk serve --dir agents/questionnaire --dev
# playground: http://127.0.0.1:3000/questionnaire/playground
```

Try: `Questionnaire row: Do you support customer-managed encryption keys?`

## Tools

| Tool | Effect | Does |
| --- | --- | --- |
| `search_kb` | read | Lexical match over `company/kb/responses/*.md`; returns Short, Long, aliases, links |
| `lookup_blessed_answers` | read | Prior human-approved answers from `company/kb/blessed-answers*.jsonl` |
| `check_links` | read | Buckets every URL in a draft as allowed, denied, review, or unknown per `company/kb/canonical-links.json` |
| `record_blessed_answer` | write, approval | Appends an approved answer to `blessed-answers.local.jsonl` |

## Skills

`answer-row`, `batch-questionnaire`, `escalate`, `bless-answer`.

## Adapt it

- Replace `company/kb/responses/*.md` with your vetted answers, keeping the
  `**Short:**` / `**Long:**` / `**Aliases:**` / `**Links:**` labels.
- Edit `company/kb/canonical-links.json` for your domains.
- To pull answers from a questionnaire platform or a document store
  instead of Markdown, replace `bot/lib/kb.ts`; the tools do not change.

## Verify

```bash
npm run validate -w agents/questionnaire
npm test -w agents/questionnaire
npx agent-sdk tool call search_kb --dir agents/questionnaire --input '{"query":"Do you offer BYOK?"}'
npx agent-sdk eval --dir agents/questionnaire   # needs a Cursor credential
```
