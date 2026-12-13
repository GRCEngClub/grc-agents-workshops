import { defineTool } from "@grok/agent-sdk/tools";
import { z } from "zod";
import { searchBlessedAnswers } from "../lib/kb.js";

export default defineTool({
  description:
    "Look up answers a human has already approved for a similar question. A match here should be reused with its wording and cited as a prior blessed answer. Call it alongside search_kb.",
  effect: "read",
  inputSchema: z.object({
    query: z.string().trim().min(2).max(600),
    limit: z.number().int().min(1).max(5).default(3),
  }),
  async execute({ query, limit }) {
    const matches = searchBlessedAnswers(query, limit);
    return {
      query,
      count: matches.length,
      matches,
    };
  },
});
