import { homedir } from "node:os";
import { join } from "node:path";
import { defineAgent } from "@grok/agent-sdk";

/**
 * Questionnaire agent for the fictional Brindlow Software.
 *
 * Everything the model knows about the company comes through server tools
 * that read the shared company/ folder, so the built-in harness toolset is
 * switched off (`tools: []`). Session workspaces live under ~/.cache so a
 * checkout's rules never leak into a turn.
 */
export default defineAgent({
  name: "Questionnaire Agent",
  description:
    "Answers security questionnaire rows from the vetted knowledge base, cites only approved links, and escalates instead of guessing.",
  model: {
    id: "grok-4.6",
    params: [
      { id: "effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
  tools: [],
  local: {
    cwd: join(homedir(), ".cache", "grc-agents-workshops", "questionnaire"),
  },
});
