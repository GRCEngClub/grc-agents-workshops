import { defineTool } from "@grok/agent-sdk/tools";
import { z } from "zod";
import { checkLinks, loadLinkPolicy } from "../lib/links.js";

export default defineTool({
  description:
    "Check every URL in a draft against the customer-facing link policy. Returns allowed, denied, review, and unknown buckets plus the recommended links. Run it on any draft that contains a URL and remove denied or unknown links before presenting the draft.",
  effect: "read",
  inputSchema: z.object({
    text: z.string().min(1).max(20_000).describe("The draft to check"),
  }),
  async execute({ text }) {
    const policy = loadLinkPolicy();
    const verdict = checkLinks(text, policy.policy);
    return {
      ...verdict,
      ok: verdict.denied.length === 0 && verdict.unknown.length === 0,
      recommended: policy.recommended,
    };
  },
});
