# Agent SDK GRC Starter Template

A minimal, copy-pasteable [`@grok/agent-sdk`](https://cursor.com/docs/sdk)
template for building a new code-first GRC agent from scratch.

## Layout

```text
templates/agent-sdk-starter/
├── bot/
│   ├── agent.ts                  # defineAgent: model, tool allowlist
│   ├── instructions.md           # identity, skill routing table, hard rules
│   ├── skills/
│   │   └── review-request.md     # small, focused Markdown runbook
│   ├── lib/
│   │   ├── policy.ts             # deterministic policy logic (no model needed)
│   │   └── policy.test.ts        # fast unit tests for the policy rules
│   ├── tools/
│   │   ├── evaluate_request.ts   # read-only tool wrapping policy.ts
│   │   └── record_decision.ts    # approval-gated write checking ctx.approvedBy
│   └── channels/
│       └── slack.ts              # optional Slack surface with Approve / Deny cards
├── evals/
│   ├── evals.config.ts
│   └── smoke.eval.ts             # trajectory gates on tool decisions
├── package.json
└── tsconfig.json
```

## Copy and run

```bash
# From the repo root
cp -r templates/agent-sdk-starter agents/my-grc-agent
npm pkg set name=my-grc-agent --prefix agents/my-grc-agent   # workspace names must be unique
npm install
npx agent-sdk serve --dir agents/my-grc-agent --dev
# playground: http://127.0.0.1:3000/my-grc-agent/playground
```

## Verify

```bash
npm run validate -w templates/agent-sdk-starter
npm run check -w templates/agent-sdk-starter
npm test -w templates/agent-sdk-starter
npx agent-sdk tool call evaluate_request --dir templates/agent-sdk-starter \
  --input '{"requester":"eng@example.com","dataSensitivity":"Confidential","summary":"API access for customer billing export"}'
npx agent-sdk eval --dir templates/agent-sdk-starter   # needs a Cursor credential
```
