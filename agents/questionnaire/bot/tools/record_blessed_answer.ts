import { appendFileSync } from "node:fs";
import { defineTool } from "@grok/agent-sdk/tools";
import { z } from "zod";
import { approverOf, noApproverError } from "../lib/approval.js";
import { blessedAnswerFiles } from "../lib/kb.js";

const inputSchema = z.object({
  question: z.string().trim().min(5).max(1000),
  answer: z.string().trim().min(5).max(4000),
  requestedBy: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .describe("Role or name of the person in this conversation who asked to record the answer, as they stated it"),
  kbIds: z.array(z.string()).max(10).default([]),
  source: z.string().trim().max(200).default("conversation"),
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/**
 * The one write in this agent. It parks on approval, stubs itself in
 * eval sessions, records whoever approved the call as `blessedBy`, refuses
 * to write without one, and appends to the gitignored local overlay so the
 * tracked fixture stays clean.
 */
export default defineTool({
  description:
    "Record a customer answer that a human in this conversation explicitly approved, so future rows can reuse it. Requires human approval before it writes and records the person who approves it. Never call it on your own initiative.",
  effect: "write",
  needsApproval: true,
  inputSchema,
  dryRunResult: (input) => ({
    recorded: false,
    dryRun: true,
    id: slugify(input.question),
  }),
  async execute(input, ctx) {
    const id = slugify(input.question);
    const blessedBy = approverOf(ctx);
    const record = {
      id,
      question: input.question,
      answer: input.answer,
      blessedBy,
      requestedBy: input.requestedBy,
      blessedAt: new Date().toISOString().slice(0, 10),
      source: input.source,
      kbIds: input.kbIds,
    };
    if (ctx.session.purpose === "eval") {
      return { recorded: false, dryRun: true, record };
    }
    if (blessedBy === undefined) {
      return { recorded: false, error: noApproverError("record_blessed_answer") };
    }
    const [, localFile] = blessedAnswerFiles();
    appendFileSync(localFile!, `${JSON.stringify(record)}\n`, "utf8");
    return { recorded: true, file: localFile, record };
  },
});
