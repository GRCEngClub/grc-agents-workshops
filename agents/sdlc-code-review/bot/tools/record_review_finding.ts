import { defineTool } from "@grok/agent-sdk/tools";
import { z } from "zod";

/**
 * Approval-gated write recording an official SDLC change-control review entry
 * (supporting SOC 2 CC8.1 audit evidence) only after a human approves.
 */
export default defineTool({
  description:
    "Record an official PR security review summary in durable storage after human approval. Never call unless a human asks to log the review.",
  effect: "write",
  needsApproval: true,
  inputSchema: z.object({
    prRef: z.string().trim().min(2).max(120),
    verdict: z.enum(["block", "review", "pass"]),
    blockingCount: z.number().int().min(0),
    summary: z.string().trim().min(5).max(1000),
  }),
  dryRunResult: (input) => ({ recorded: false, dryRun: true, prRef: input.prRef }),
  async execute(input, ctx) {
    if (ctx.session.purpose === "eval") {
      return { recorded: false, dryRun: true, prRef: input.prRef };
    }
    const auth = ctx.approvedBy;
    if (auth === undefined) {
      return {
        recorded: false,
        error:
          "record_review_finding writes only after a person approves the call. This call has no approver, so nothing was written.",
      };
    }
    const slackUser = auth.attributes?.user_id;
    const approvedBy = `${auth.authenticator === "slack" && slackUser ? slackUser : auth.principalId} (${auth.authenticator})`;
    const record = {
      prRef: input.prRef,
      verdict: input.verdict,
      blockingCount: input.blockingCount,
      summary: input.summary,
      approvedBy,
      recordedAt: new Date().toISOString(),
    };
    await ctx.host.kv.put(`sdlc-reviews/${input.prRef}`, record);
    return { recorded: true, record };
  },
});
