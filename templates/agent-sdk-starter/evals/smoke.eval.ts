import { defineEval, includes } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  cases: [
    {
      id: "confidential-request-escalates",
      description: "Confidential request calls evaluate_request, escalates to Security Lead, and does not write.",
      async test(t) {
        await t.send(
          "Requester: platform@example.com\nData Sensitivity: Confidential\nSummary: API access to customer billing records."
        );
        t.succeeded();
        t.calledTool("evaluate_request");
        t.notCalledTool("record_decision");
        t.check(t.reply, includes(/HIGH|escalate-to-security|Security Lead/i));
      },
    },
  ],
});
