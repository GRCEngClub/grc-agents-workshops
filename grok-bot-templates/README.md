# Grok Bot Templates (No-Code GRC Path)

Ready-to-use **Grok Bot** templates for teams starting with no-code GRC agents before graduating to code-first [`@grok/agent-sdk`](../templates/agent-sdk-starter/README.md) projects.

Each template folder includes:

- **`recipe.json`** — structured Grok Bot template recipe (`profile`, `memory`, `skills`, `routines`, `plugins`, `gettingStarted`)
- **`instructions.md`** — plain-text standing rules you can paste directly into a new bot
- **`README.md`** — what each file is for, a quick start, and the code-first equivalent

| Template | Use case | Code-first equivalent in this repo |
| --- | --- | --- |
| [`questionnaires/`](questionnaires/README.md) | Answer customer security questionnaires & ad-hoc Slack questions verbatim from an approved KB, with draft-only email cards and daily queue routines | [`agents/questionnaire/`](../agents/questionnaire/README.md) |
| [`tprm-watch/`](tprm-watch/README.md) | Weekly vendor watch (CISA KEV, breach news, expiring SOC 2 / ISO attestations) with every item labeled `confirmed` or `unconfirmed` | [`agents/vendor-intake/`](../agents/vendor-intake/README.md) & [`agents/tprm-monitor/`](../agents/tprm-monitor/README.md) |

## When to stay in Grok Bot vs. move to Agent SDK

- **Start in Grok Bot** when you want a fast, conversational bot wired to Slack, Notion, email, Drive, or CRM with Markdown skills and scheduled routines.
- **Graduate to `@grok/agent-sdk`** (`agents/` or `templates/agent-sdk-starter/`) when you need deterministic numeric scoring, custom typed tools, approval-gated writes enforced in code, unit tests, CI validation, or automated eval suites.
