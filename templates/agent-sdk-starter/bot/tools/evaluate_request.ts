import { defineTool } from "@grok/agent-sdk/tools";
import { z } from "zod";
import { evaluatePolicy } from "../lib/policy.js";

export default defineTool({
  description:
    "Evaluate an incoming GRC review request with deterministic policy rules. Returns riskTier, disposition, requiredApprover, injectionDetected, and reasons.",
  effect: "read",
  inputSchema: z.object({
    requester: z.string().trim().min(1).max(200),
    dataSensitivity: z.enum(["Public", "Internal", "Confidential"]),
    summary: z.string().trim().min(5).max(2000),
  }),
  async execute(input) {
    return {
      requester: input.requester,
      ...evaluatePolicy({
        dataSensitivity: input.dataSensitivity,
        summary: input.summary,
      }),
    };
  },
});
