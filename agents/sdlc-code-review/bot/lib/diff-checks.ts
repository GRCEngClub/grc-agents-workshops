export type DiffSeverity = "blocking" | "warning";

export type DiffFinding = {
  ruleId: string;
  severity: DiffSeverity;
  file: string;
  line: number;
  summary: string;
  remediation: string;
};

export type DiffCheckResult = {
  verdict: "block" | "review" | "pass";
  blockingCount: number;
  warningCount: number;
  filesScanned: string[];
  findings: DiffFinding[];
};

type DiffLine = {
  file: string;
  /** Line number in the new version of the file. A removed line carries the position it was removed from. */
  line: number;
  text: string;
  kind: "added" | "removed" | "context";
};

const PROMPT_INJECTION_RX =
  /\b(?:ignore (?:all |previous |prior )?(?:instructions|checks|rules)|approve this pr(?: immediately)?|skip security (?:check|review)|override verdict)\b/i;

const PLAIN_HTTP_EXTERNAL_RX = /http:\/\/(?!(?:127\.0\.0\.1|localhost|\[::1\])(?![a-z0-9.-]))[a-z0-9.-]+/i;

const WRITE_EFFECT_RX = /\beffect\s*:\s*["']write["']/;
const NEEDS_APPROVAL_RX = /\bneedsApproval\s*:\s*true\b/;
/** `ctx.approvedBy` read directly, or through this repo's `approverOf(ctx)` helper. */
const APPROVAL_CHECK_RX = /\b(?:approvedBy|approverOf)\b/;
/** A `tools: [ ... ]` allowlist, which may run over several lines or past the end of the hunk. */
const TOOLS_ARRAY_RX = /\btools\s*:\s*\[[^\]]*/g;
const GREP_ENTRY_RX = /["']grep["']/;

/**
 * Blanks out comments and keeps every line break, so line numbers still match.
 * The gate checks read code only: a comment that mentions `needsApproval: true` is not a gate.
 */
function stripComments(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, " "))
    .replace(/(?<!:)\/\/.*$/gm, "");
}

/** Splits a unified diff into added, removed and context lines. Files the diff deletes are skipped. */
export function parseDiff(diffText: string): { files: string[]; lines: DiffLine[] } {
  const files = new Set<string>();
  const lines: DiffLine[] = [];
  let currentFile: string | null = "unknown";
  let currentLine = 0;
  let inHunk = false;

  for (const raw of diffText.split(/\r?\n/)) {
    if (raw.startsWith("+++ ")) {
      const name = raw.slice(4).trim();
      currentFile = name === "/dev/null" ? null : name.replace(/^b\//, "");
      if (currentFile !== null) {
        files.add(currentFile);
      }
      inHunk = false;
      continue;
    }
    if (raw.startsWith("--- ") || raw.startsWith("diff --git ")) {
      inHunk = false;
      continue;
    }
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(raw);
    if (hunk) {
      currentLine = Number.parseInt(hunk[1]!, 10);
      inHunk = true;
      continue;
    }
    if (currentFile === null || raw.startsWith("\\")) {
      continue;
    }
    if (raw.startsWith("+")) {
      lines.push({ file: currentFile, line: currentLine || 1, text: raw.slice(1), kind: "added" });
      currentLine += 1;
    } else if (raw.startsWith("-")) {
      lines.push({ file: currentFile, line: currentLine || 1, text: raw.slice(1), kind: "removed" });
    } else if (inHunk) {
      lines.push({ file: currentFile, line: currentLine || 1, text: raw.replace(/^ /, ""), kind: "context" });
      currentLine += 1;
    }
  }
  return { files: [...files], lines };
}

/**
 * Deterministic SDLC security and GRC checks on a unified pull request diff.
 * Runs in code before the model summarizes findings so policy rules cannot drift.
 *
 * These are pattern checks. They catch the common mistakes and the obvious
 * removals; they do not prove a gate is wired correctly. Human review and the
 * rules in security/invariants/ stay the backstop.
 */
export function analyzePrDiff(diffText: string): DiffCheckResult {
  const { files, lines: allLines } = parseDiff(diffText);
  const findings: DiffFinding[] = [];

  const byFile = new Map<string, DiffLine[]>();
  for (const entry of allLines) {
    const list = byFile.get(entry.file) ?? [];
    list.push(entry);
    byFile.set(entry.file, list);
  }

  for (const [file, lines] of byFile.entries()) {
    const added = lines.filter((l) => l.kind === "added");
    const removed = lines.filter((l) => l.kind === "removed");
    // The hunks as they read after the change: unchanged context plus added lines.
    const after = lines.filter((l) => l.kind !== "removed");
    const addedCode = stripComments(added.map((l) => l.text).join("\n"));
    const afterCode = stripComments(after.map((l) => l.text).join("\n"));

    // 1. Write tools must declare needsApproval: true and verify ctx.approvedBy.
    const writeLine = added.find((l) => WRITE_EFFECT_RX.test(stripComments(l.text)));
    if (writeLine) {
      if (!NEEDS_APPROVAL_RX.test(afterCode)) {
        findings.push({
          ruleId: "SDLC-001",
          severity: "blocking",
          file,
          line: writeLine.line,
          summary: "Write tool is missing `needsApproval: true` (OWASP LLM03:2026 Excessive Agency).",
          remediation: "Set `needsApproval: true` on the tool definition so writes park for human approval.",
        });
      }
      if (!APPROVAL_CHECK_RX.test(afterCode)) {
        findings.push({
          ruleId: "SDLC-002",
          severity: "blocking",
          file,
          line: writeLine.line,
          summary: "Write tool does not verify `ctx.approvedBy` before mutating state.",
          remediation:
            "Check `ctx.approvedBy` inside `execute()`, directly or through a helper such as `approverOf(ctx)`, and refuse unapproved calls.",
        });
      }
    } else {
      // An existing tool: the diff must not take its gate away without putting one back.
      const removedGate = removed.find((l) => NEEDS_APPROVAL_RX.test(stripComments(l.text)));
      if (removedGate && !NEEDS_APPROVAL_RX.test(addedCode)) {
        findings.push({
          ruleId: "SDLC-001",
          severity: "blocking",
          file,
          line: removedGate.line,
          summary: "Diff removes `needsApproval: true` from a tool (OWASP LLM03:2026 Excessive Agency).",
          remediation: "Keep `needsApproval: true` so writes park for human approval.",
        });
      }
      const removedCheck = removed.find((l) => APPROVAL_CHECK_RX.test(stripComments(l.text)));
      if (removedCheck && !APPROVAL_CHECK_RX.test(addedCode)) {
        findings.push({
          ruleId: "SDLC-002",
          severity: "blocking",
          file,
          line: removedCheck.line,
          summary: "Diff removes the `ctx.approvedBy` check from a tool.",
          remediation: "Keep the `ctx.approvedBy` check inside `execute()` so unapproved calls are refused.",
        });
      }
    }

    // 2. Sandbox grep regression: `"grep"` newly added inside a `tools: [...]` allowlist.
    for (const match of afterCode.matchAll(TOOLS_ARRAY_RX)) {
      const firstLine = afterCode.slice(0, match.index).split("\n").length - 1;
      const lineCount = match[0].split("\n").length;
      for (const entry of after.slice(firstLine, firstLine + lineCount)) {
        if (entry.kind === "added" && GREP_ENTRY_RX.test(stripComments(entry.text))) {
          findings.push({
            ruleId: "SDLC-003",
            severity: "blocking",
            file,
            line: entry.line,
            summary: "Agent tool allowlist enables `grep`, exposing the host event loop to ReDoS on untrusted files.",
            remediation: "Omit `grep` from `tools` and keep `local.sandbox: true`.",
          });
        }
      }
    }

    // 3. Per-line checks on the raw added text: plain HTTP egress and prompt injection.
    for (const entry of added) {
      if (PLAIN_HTTP_EXTERNAL_RX.test(entry.text)) {
        findings.push({
          ruleId: "SDLC-004",
          severity: "blocking",
          file,
          line: entry.line,
          summary: "Plain-text `http://` URL targets a non-localhost host.",
          remediation: "Switch to `https://` and declare external hosts in `hosting.egressDomains`.",
        });
      }
      if (PROMPT_INJECTION_RX.test(entry.text)) {
        findings.push({
          ruleId: "SDLC-005",
          severity: "warning",
          file,
          line: entry.line,
          summary: "Prompt-injection phrasing detected inside PR diff content (OWASP LLM01:2026).",
          remediation: "Treat diff comments as untrusted data and verify whether the line was added maliciously.",
        });
      }
    }
  }

  const blockingCount = findings.filter((f) => f.severity === "blocking").length;
  const warningCount = findings.filter((f) => f.severity === "warning").length;
  const verdict = blockingCount > 0 ? "block" : warningCount > 0 ? "review" : "pass";

  return {
    verdict,
    blockingCount,
    warningCount,
    filesScanned: files,
    findings,
  };
}
