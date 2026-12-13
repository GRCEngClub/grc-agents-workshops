---
description: Use when the message contains a table, CSV, numbered list, or more than five questionnaire rows. Answer each row from the KB and collect the rest for a human.
---

# Batch questionnaire

1. Split the input into rows. Keep the customer's numbering or row ids so
   the reader can paste answers back into their sheet.
2. Cap at 25 rows per turn. If there are more, answer the first 25 and
   list the remaining row ids under "Deferred" so the person can send
   them in the next message.
3. For each row, run the `answer-row` procedure: `search_kb` (and
   `lookup_blessed_answers` when the row reads like a request rather than
   a control question), pick the matching entry or none, draft.
4. Output one Markdown table:

   | Row | Short | Long | Sources | Confidence |

   Long is a single paragraph per cell. Links must have passed
   `check_links`; run it once over the finished table text.
5. After the table, a section titled `Needs a human` listing every row you
   could not answer from the KB, with one clause each on what is missing
   (no entry, asks for a commitment, asks about a certification the KB
   does not state).
6. Never fill a cell with a guess to make the table look complete. An
   empty Short with the row listed under `Needs a human` is the correct
   output for an unsupported row.
