import assert from "node:assert/strict";
import { test } from "node:test";
import type { AuthContext } from "@grok/agent-sdk";
import type { ToolContext } from "@grok/agent-sdk/tools";
import type { ZodTypeAny } from "zod";
import tool from "./record_review_finding.js";

const LOCAL: AuthContext = { authenticator: "local-dev-strict", principalId: "local", principalType: "user" };
const SLACK: AuthContext = {
  authenticator: "slack",
  principalId: "slack:TEXAMPLE:CEXAMPLE:1700000000.000100",
  principalType: "user",
  attributes: { team_id: "TEXAMPLE", channel_id: "CEXAMPLE", thread_ts: "1700000000.000100", user_id: "UAPPROVER" },
};
const INPUT = {
  prRef: "PR-42",
  verdict: "block",
  blockingCount: 2,
  summary: "Blocked: export_vendor_summary.ts is missing needsApproval and calls plain http://.",
};

function parse(input: object): unknown {
  return (tool.inputSchema as ZodTypeAny).parse(input);
}

async function call(purpose: "live" | "eval", approvedBy?: AuthContext) {
  const store = new Map<string, unknown>();
  const ctx: Partial<ToolContext> = {
    session: { id: "ses_test", channelId: "http", mode: "chat", purpose, auth: LOCAL },
    approvedBy,
    host: {
      kv: {
        async put(key: string, value: unknown) {
          store.set(key, value);
        },
      },
    } as unknown as ToolContext["host"],
  };
  const execute = tool.execute as unknown as (input: unknown, ctx: ToolContext) => Promise<Record<string, any>>;
  const result = await execute(parse(INPUT), ctx as ToolContext);
  return { result, store };
}

test("records the playground approver and writes to host KV", async () => {
  const { result, store } = await call("live", LOCAL);
  assert.equal(result.recorded, true);
  assert.equal(result.record.approvedBy, "local (local-dev-strict)");
  assert.deepEqual(store.get("sdlc-reviews/PR-42"), result.record);
});

test("a Slack approval records the user who clicked, not the thread", async () => {
  const { result, store } = await call("live", SLACK);
  assert.equal(result.recorded, true);
  assert.equal(result.record.approvedBy, "UAPPROVER (slack)");
  assert.equal(store.size, 1);
});

test("refuses to write when no one approved the call", async () => {
  const { result, store } = await call("live");
  assert.equal(result.recorded, false);
  assert.match(result.error, /no approver/);
  assert.equal(store.size, 0);
});

test("eval sessions return the stub and write nothing, approved or not", async () => {
  for (const approvedBy of [LOCAL, undefined]) {
    const { result, store } = await call("eval", approvedBy);
    assert.deepEqual(result, { recorded: false, dryRun: true, prRef: "PR-42" });
    assert.equal(store.size, 0);
  }
});

test("dry-run sessions get dryRunResult because the tool is a write", () => {
  assert.equal(tool.effect, "write");
  assert.equal(tool.needsApproval, true);
  const dryRunResult = tool.dryRunResult as (input: unknown) => unknown;
  assert.deepEqual(dryRunResult(parse(INPUT)), {
    recorded: false,
    dryRun: true,
    prRef: "PR-42",
  });
});
