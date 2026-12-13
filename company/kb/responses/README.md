# Response files

One Markdown file per topic. Each answer is a `##` heading followed by an
HTML comment carrying a stable id, then labelled blocks:

```md
## Is customer data encrypted at rest?

<!-- id: BRI-CR-01 -->

**Short:** Yes.

**Long:**

One or more paragraphs suitable for an email or a questionnaire cell.

**Aliases:** encryption at rest, data at rest encryption, AES-256

**Links:**
- https://brindlow.example/security
```

Rules the agents rely on:

- `**Short:**` is required. It is the questionnaire one-liner and the
  matching anchor. For yes/no questions start with `Yes`, `No`,
  `Not currently`, or `Not applicable`.
- `**Long:**` is optional when Short is self-sufficient.
- `**Aliases:**` drives matching for natural customer wording. Comma
  separated.
- `**Links:**` must satisfy `../canonical-links.json`.
- Answers describe what is true today. Never write a commitment the
  company has not made. "No." is a valid answer.
