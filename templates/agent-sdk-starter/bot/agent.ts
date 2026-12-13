import { homedir } from "node:os";
import { join } from "node:path";
import { defineAgent } from "@grok/agent-sdk";

/**
 * Minimal GRC starter agent on @grok/agent-sdk.
 *
 * Pattern:
 * - Policy decisions live in tested TypeScript (bot/lib/policy.ts).
 * - Procedures live in small Markdown skills (bot/skills/*.md).
 * - Writes park on human approval (needsApproval: true) and verify ctx.approvedBy.
 */
export default defineAgent({
  name: "GRC Starter Agent",
  description:
    "Minimal starter template for a GRC workflow: evaluates a request with deterministic policy code and records a decision only after human approval.",
  model: {
    id: "grok-4.6",
    params: [
      { id: "effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
  tools: [],
  local: {
    cwd: join(homedir(), ".cache", "grc-agents-workshops", "agent-sdk-starter"),
  },
});
