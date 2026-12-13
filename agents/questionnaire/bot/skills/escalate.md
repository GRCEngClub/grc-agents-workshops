---
description: Use when no KB entry supports an answer, when a row asks for a commitment or attestation, or when the row is about a topic the company does not cover. Say so plainly and name who decides.
---

# Escalate instead of guessing

Some rows cannot be answered from the knowledge base. That is a normal
outcome, not a failure.

Escalate when:

- `search_kb` returns nothing that means the same as the row
- the row asks Brindlow to commit to something (a certification by a date,
  a custom SLA, a contract representation, a specific configuration for
  one customer)
- the row asks about a certification, regulation, or program the KB does
  not mention at all
- the row asks about an incident, CVE, or exposure that needs a live check
  of systems rather than a policy statement

Write:

- **Short:** `Needs a human.` (never a Yes or No you cannot source)
- **Why:** one sentence: what is missing from the KB.
- **Owner:** the role that decides, from the company profile: the GRC
  lead for posture and certifications, the legal team for contract
  representations and regulated-data questions, security on-call for
  live exposure checks, the account team for commercial asks.
- **What you can say now:** if an adjacent KB entry is relevant, quote
  its Short so the person has a starting point, labelled as adjacent.

Do not soften an unsupported claim into "we believe" or "typically". If
the KB does not say it, it is not said.
