import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import type { AuthContext } from "@grok/agent-sdk";
import type { ToolContext } from "@grok/agent-sdk/tools";
import type { ZodTypeAny } from "zod";
import { companyDir } from "../lib/company.js";
import tool from "./record_blessed_answer.js";

const LOCAL: AuthContext = { authenticator: "local-dev-strict", principalId: "local", principalType: "user" };
const SLACK: AuthContext = {
  authenticator: "slack",
  principalId: "slack:TEXAMPLE:CEXAMPLE:1700000000.000100",
  principalType: "user",
  attributes: { team_id: "TEXAMPLE", channel_id: "CEXAMPLE", thread_ts: "1700000000.000100", user_id: "UAPPROVER" },
};
const INPUT = {
  question: "Do you support SAML single sign-on?",
  answer: "Yes. SAML 2.0 single sign-on is available to every customer.",
  requestedBy: "Morgan (GRC lead)",
};

let dir = "";
let previous: string | undefined;

beforeEach(() => {
  previous = process.env.GRC_DEMO_COMPANY_DIR;
  delete process.env.GRC_DEMO_COMPANY_DIR;
  dir = mkdtempSync(join(tmpdir(), "grc-blessed-"));
  cpSync(companyDir(), dir, { recursive: true, filter: (src) => !/\.local\.jsonl?$/.test(src) });
  process.env.GRC_DEMO_COMPANY_DIR = dir;
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
  if (previous === undefined) {
    delete process.env.GRC_DEMO_COMPANY_DIR;
  } else {
    process.env.GRC_DEMO_COMPANY_DIR = previous;
  }
});

function parse(input: object): unknown {
  return (tool.inputSchema as ZodTypeAny).parse(input);
}

function call(purpose: "live" | "eval", approvedBy?: AuthContext): Promise<Record<string, any>> {
  const ctx: Partial<ToolContext> = {
    session: { id: "ses_test", channelId: "http", mode: "chat", purpose, auth: LOCAL },
    approvedBy,
  };
  const execute = tool.execute as unknown as (input: unknown, ctx: ToolContext) => Promise<Record<string, any>>;
  return execute(parse(INPUT), ctx as ToolContext);
}

const overlay = () => join(dir, "kb", "blessed-answers.local.jsonl");
const records = () =>
  readFileSync(overlay(), "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));

test("records the playground approver as blessedBy and the model's name as requestedBy", async () => {
  const result = await call("live", LOCAL);
  assert.equal(result.recorded, true);
  const [record] = records();
  assert.equal(record.id, "do-you-support-saml-single-sign-on");
  assert.equal(record.blessedBy, "local (local-dev-strict)");
  assert.equal(record.requestedBy, "Morgan (GRC lead)");
});

test("a Slack approval records the user who clicked, not the thread", async () => {
  const result = await call("live", SLACK);
  assert.equal(result.recorded, true);
  assert.equal(records()[0].blessedBy, "UAPPROVER (slack)");
});

test("refuses to write when no one approved the call", async () => {
  const result = await call("live");
  assert.equal(result.recorded, false);
  assert.match(result.error, /no approver/);
  assert.equal(existsSync(overlay()), false);
});

test("eval sessions return the stub and write nothing, approved or not", async () => {
  for (const approvedBy of [LOCAL, undefined]) {
    const result = await call("eval", approvedBy);
    assert.deepEqual(Object.keys(result).sort(), ["dryRun", "record", "recorded"]);
    assert.equal(result.recorded, false);
    assert.equal(result.dryRun, true);
    assert.equal(result.record.id, "do-you-support-saml-single-sign-on");
  }
  assert.equal(existsSync(overlay()), false);
});

test("dry-run sessions get dryRunResult because the tool is a write", () => {
  assert.equal(tool.effect, "write");
  assert.equal(tool.needsApproval, true);
  const dryRunResult = tool.dryRunResult as (input: unknown) => unknown;
  assert.deepEqual(dryRunResult(parse(INPUT)), {
    recorded: false,
    dryRun: true,
    id: "do-you-support-saml-single-sign-on",
  });
});
