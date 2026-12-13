import { defineTool } from "@grok/agent-sdk/tools";
import { z } from "zod";
import { analyzePrDiff } from "../lib/diff-checks.js";

export default defineTool({
  description:
    "Run deterministic SDLC security and GRC checks on a unified pull request diff (write-tool approval gates, sandbox grep regressions, insecure HTTP URLs, prompt injection).",
  effect: "read",
  inputSchema: z.object({
    diffText: z.string().min(1).max(120_000),
  }),
  async execute({ diffText }) {
    return analyzePrDiff(diffText);
  },
});
