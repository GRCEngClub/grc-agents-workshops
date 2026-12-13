import { homedir } from "node:os";
import { join } from "node:path";
import { defineAgent } from "@grok/agent-sdk";

/**
 * SDLC AI Code Review Agent on @grok/agent-sdk.
 *
 * Pattern:
 * - Deterministic static diff checks run in tested TypeScript (bot/lib/diff-checks.ts).
 * - Untrusted PR diffs stay confined to local.sandbox: true with read/glob/ls only (no grep, no shell).
 * - GitHub channel wakes on opened/synchronize PR events (comments only; never merges).
 * - Recording an official review finding parks on human approval (needsApproval: true).
 */
export default defineAgent({
  name: "SDLC Code Review Agent",
  description:
    "Reviews pull request diffs for GRC and agent-security flaws (missing approval gates, sandbox regressions, insecure URLs, prompt injection) alongside deterministic CI.",
  model: {
    id: "grok-4.6",
    params: [
      { id: "effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
  tools: ["read", "glob", "ls"],
  local: {
    cwd: join(homedir(), ".cache", "grc-agents-workshops", "sdlc-code-review"),
    sandbox: true,
  },
});
