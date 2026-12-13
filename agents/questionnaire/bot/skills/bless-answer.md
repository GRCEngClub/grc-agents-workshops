---
description: Use when a human in the conversation says a drafted answer is approved, blessed, final, or good to send. Record it with record_blessed_answer after they confirm.
---

# Record a blessed answer

A blessed answer is customer-facing wording a human approved. Recording it
means the next similar row reuses that wording instead of a fresh draft.

1. Confirm the approval is explicit: "approved", "blessed", "send this",
   "this is final", or an equivalent from a person in this conversation.
   A thumbs-up on your draft counts if the person says it is the final
   text. Your own confidence never counts.
2. Sanitize before recording: remove customer names, deal context, people,
   internal systems, and anything a different customer should not see.
   The answer must read correctly for any reader.
3. Run `check_links` on the answer text. Recording a denied or unknown
   link is not allowed.
4. Call `record_blessed_answer` with the question as the customer asked
   it, the sanitized answer, `requestedBy` (who asked to record it, as
   they identified themselves), and the KB ids you drew from. The call
   waits for approval in the playground or Slack and records whoever
   approves it; tell the person a card is waiting.
5. Reply with the record id and one line confirming what was stored. If
   the approval is denied, say so and do not retry.
