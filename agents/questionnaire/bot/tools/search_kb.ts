import { defineTool } from "@grok/agent-sdk/tools";
import { z } from "zod";
import { searchKb } from "../lib/kb.js";

export default defineTool({
  description:
    "Search the vetted questionnaire knowledge base. Returns the best matching entries with their id, topic, Short (one-line) and Long (paragraph) answers, aliases, and approved links. Call this before answering any row; if nothing relevant comes back, the answer is not in the KB.",
  effect: "read",
  inputSchema: z.object({
    query: z
      .string()
      .trim()
      .min(2)
      .max(600)
      .describe("The customer's question or questionnaire row, as written"),
    limit: z.number().int().min(1).max(10).default(5),
  }),
  async execute({ query, limit }) {
    const results = searchKb(query, limit);
    return {
      query,
      count: results.length,
      results,
      note:
        results.length === 0
          ? "No entry matched. Do not invent an answer; open the escalate skill."
          : "Use the highest-scoring entry whose question matches the row's meaning. A partial token match is not a match.",
    };
  },
});
