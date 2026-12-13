import { defineTool } from "@grok/agent-sdk/tools";
import { z } from "zod";

/**
 * Approval-gated write template.
 * Swap the ctx.host.kv write below for your ticketing, GRC, or Git PR API.
 */
export default defineTool({
  description:
    "Record a reviewed GRC decision in durable key-value storage after human approval. Never call until a human asks to record it.",
  effect: "write",
  needsApproval: true,
  inputSchema: z.object({
    requestId: z.string().trim().min(2).max(80),
    riskTier: z.enum(["HIGH", "MEDIUM", "LOW"]),
    disposition: z.enum(["escalate-to-security", "standard-review", "fast-track"]),
    note: z.string().trim().min(5).max(1000),
  }),
  dryRunResult: (input) => ({ recorded: false, dryRun: true, requestId: input.requestId }),
  async execute(input, ctx) {
    if (ctx.session.purpose === "eval") {
      return { recorded: false, dryRun: true, requestId: input.requestId };
    }
    const auth = ctx.approvedBy;
    if (auth === undefined) {
      return {
        recorded: false,
        error:
          "record_decision writes only after a person approves the call in the playground or on a Slack card. Direct calls skip approval and write nothing.",
      };
    }
    const slackUser = auth.attributes?.user_id;
    const approvedBy = `${auth.authenticator === "slack" && slackUser ? slackUser : auth.principalId} (${auth.authenticator})`;
    const record = {
      requestId: input.requestId,
      riskTier: input.riskTier,
      disposition: input.disposition,
      note: input.note,
      approvedBy,
      recordedAt: new Date().toISOString(),
    };
    await ctx.host.kv.put(`decisions/${input.requestId}`, record);
    return { recorded: true, record };
  },
});
