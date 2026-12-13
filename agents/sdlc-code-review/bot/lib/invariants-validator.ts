import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export type InvariantLintError = {
  file: string;
  message: string;
};

type Block = { kind: "invariant" | "invariant.exception"; fields: Record<string, string> };
type ParseProblem = { line: number; message: string };

const VALID_SEVERITIES = new Set(["low", "medium", "high"]);
const VALID_MODES = new Set(["shadow", "enforce"]);
const KEBAB_RX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE_RX = /^\d{4}-\d{2}-\d{2}$/;
const HEADER_RX = /^\[\[(invariant|invariant\.exception)\]\]$/;
const QUOTED_RX = /^(?:"((?:[^"\\]|\\.)*)"|'([^']*)')\s*(?:#.*)?$/;
const ARRAY_RX = /^(\[[\s\S]*\])\s*(?:#.*)?$/;
const EMPTY_ARRAY_RX = /^\[\s*\]$/;

/** True for a calendar date that exists, so 2027-13-45 and 2027-02-30 are rejected. */
function isRealIsoDate(value: string): boolean {
  if (!ISO_DATE_RX.test(value)) {
    return false;
  }
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

/**
 * Strict parser for [[invariant]] and inline [[invariant.exception]] tables.
 * Anything it cannot read is reported as a problem, never skipped: a typo in
 * a rule file must fail the check, not quietly remove the rule.
 */
export function parseInvariantToml(text: string): { blocks: Block[]; problems: ParseProblem[] } {
  const blocks: Block[] = [];
  const problems: ParseProblem[] = [];
  const lines = text.split(/\r?\n/);
  let current: Block | null = null;
  // Set after an unknown header: its keys are ignored, and the header itself is the reported problem.
  let inUnknownTable = false;

  for (let i = 0; i < lines.length; i += 1) {
    const lineNo = i + 1;
    const trimmed = lines[i]!.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    if (trimmed.startsWith("[")) {
      const header = HEADER_RX.exec(trimmed);
      if (header) {
        current = { kind: header[1] as Block["kind"], fields: {} };
        blocks.push(current);
        inUnknownTable = false;
      } else {
        problems.push({ line: lineNo, message: `Unknown table header ${trimmed}` });
        current = null;
        inUnknownTable = true;
      }
      continue;
    }
    const kv = /^([a-z_]+)\s*=\s*(.+)$/.exec(trimmed);
    if (!kv) {
      problems.push({ line: lineNo, message: `Not a key = value line: ${trimmed.slice(0, 60)}` });
      continue;
    }
    const key = kv[1]!;
    const rest = kv[2]!;
    let value: string | undefined;

    if (rest.startsWith("'''") || rest.startsWith('"""')) {
      // Multi-line string: read until the closing delimiter.
      const delim = rest.slice(0, 3);
      const chunks: string[] = [];
      let remainder = rest.slice(3);
      let closed = remainder.includes(delim);
      while (!closed && i + 1 < lines.length) {
        chunks.push(remainder);
        i += 1;
        remainder = lines[i]!;
        closed = remainder.includes(delim);
      }
      if (closed) {
        chunks.push(remainder.slice(0, remainder.indexOf(delim)));
        value = chunks.join("\n").trim();
      } else {
        problems.push({ line: lineNo, message: `${key} has a multi-line string that never closes.` });
      }
    } else if (rest.startsWith("[")) {
      // Array, on one line or several. Stop at the next key or header so a missing "]" is caught here.
      let raw = rest;
      while (!ARRAY_RX.test(raw) && i + 1 < lines.length && !/^\[\[|^[a-z_]+\s*=/.test(lines[i + 1]!.trim())) {
        i += 1;
        raw += ` ${lines[i]!.trim()}`;
      }
      const array = ARRAY_RX.exec(raw);
      if (array) {
        value = array[1];
      } else {
        problems.push({ line: lineNo, message: `${key} has an array that never closes.` });
      }
    } else {
      const quoted = QUOTED_RX.exec(rest);
      if (quoted) {
        value = (quoted[1] ?? quoted[2] ?? "").trim();
      } else {
        problems.push({ line: lineNo, message: `${key} must be a quoted string.` });
      }
    }

    if (inUnknownTable) {
      continue;
    }
    if (!current) {
      problems.push({ line: lineNo, message: `${key} appears before any [[invariant]] table.` });
    } else if (key in current.fields) {
      problems.push({ line: lineNo, message: `${key} is set twice in one table.` });
    } else if (value !== undefined) {
      current.fields[key] = value;
    }
  }
  return { blocks, problems };
}

/** The tables alone, for callers that do not need the problem list. */
export function parseSimpleTomlBlocks(text: string): Block[] {
  return parseInvariantToml(text).blocks;
}

/**
 * Validates TOML invariant files and inline [[invariant.exception]] blocks;
 * fails closed on typos, unreadable lines, missing rules or expired waivers.
 * `asOfIso` defaults to today (UTC) so a forgotten argument cannot keep an
 * expired waiver alive.
 */
export function validateInvariantDir(dir: string, asOfIso = new Date().toISOString().slice(0, 10)): {
  invariants: string[];
  exceptions: string[];
  errors: InvariantLintError[];
} {
  const errors: InvariantLintError[] = [];
  const invariantIds = new Set<string>();
  const exceptionIds = new Set<string>();

  const walk = (base: string, relPrefix = ""): string[] => {
    const out: string[] = [];
    for (const name of readdirSync(base)) {
      const full = join(base, name);
      const rel = relPrefix ? `${relPrefix}/${name}` : name;
      if (statSync(full).isDirectory()) {
        out.push(...walk(full, rel));
      } else if (name.endsWith(".toml")) {
        out.push(rel);
      }
    }
    return out.sort();
  };

  const files = walk(dir);
  if (files.length === 0) {
    errors.push({ file: ".", message: "No invariant files found." });
  }

  for (const rel of files) {
    const text = readFileSync(join(dir, rel), "utf8");
    const { blocks, problems } = parseInvariantToml(text);
    for (const problem of problems) {
      errors.push({ file: rel, message: `Line ${problem.line}: ${problem.message}` });
    }
    if (blocks.length === 0) {
      errors.push({ file: rel, message: "No [[invariant]] tables found." });
      continue;
    }
    let activeInvariantId: string | undefined;
    for (const block of blocks) {
      const f = block.fields;
      if (block.kind === "invariant") {
        activeInvariantId = f.id;
        if (!f.id || !KEBAB_RX.test(f.id)) {
          errors.push({ file: rel, message: `Invalid or missing kebab-case invariant id: ${f.id ?? "(empty)"}` });
        } else if (invariantIds.has(f.id)) {
          errors.push({ file: rel, message: `Duplicate invariant id: ${f.id}` });
        } else {
          invariantIds.add(f.id);
        }
        if (!f.severity || !VALID_SEVERITIES.has(f.severity)) {
          errors.push({ file: rel, message: `Invalid severity for ${f.id ?? rel}: ${f.severity ?? "(missing)"}` });
        }
        if (f.mode && !VALID_MODES.has(f.mode)) {
          errors.push({ file: rel, message: `Invalid mode for ${f.id ?? rel}: ${f.mode}` });
        }
        if (!f.applies_to || !f.applies_to.startsWith("[") || EMPTY_ARRAY_RX.test(f.applies_to)) {
          errors.push({ file: rel, message: `Invariant ${f.id ?? rel} must declare a non-empty applies_to array.` });
        }
        if (!f.body || f.body.length < 20) {
          errors.push({ file: rel, message: `Invariant ${f.id ?? rel} requires a clear body.` });
        }
      } else {
        if (!activeInvariantId) {
          errors.push({ file: rel, message: `Inline [[invariant.exception]] ${f.id ?? "(unnamed)"} must follow an [[invariant]] table.` });
        }
        if (!f.id || !KEBAB_RX.test(f.id)) {
          errors.push({ file: rel, message: `Invalid or missing exception id: ${f.id ?? "(empty)"}` });
        } else if (exceptionIds.has(f.id)) {
          errors.push({ file: rel, message: `Duplicate exception id: ${f.id}` });
        } else {
          exceptionIds.add(f.id);
        }
        if (!f.paths || !f.paths.startsWith("[") || EMPTY_ARRAY_RX.test(f.paths)) {
          errors.push({ file: rel, message: `Exception ${f.id ?? rel} must scope exact file paths.` });
        }
        if (!f.expires || !isRealIsoDate(f.expires)) {
          errors.push({ file: rel, message: `Exception ${f.id ?? rel} must set expires as a real YYYY-MM-DD date.` });
        } else if (f.expires < asOfIso) {
          errors.push({ file: rel, message: `Exception ${f.id ?? rel} expired on ${f.expires} (as of ${asOfIso}).` });
        }
        if (!f.reason || f.reason.length < 10) {
          errors.push({ file: rel, message: `Exception ${f.id ?? rel} requires a clear reason.` });
        }
      }
    }
  }

  return {
    invariants: [...invariantIds].sort(),
    exceptions: [...exceptionIds].sort(),
    errors,
  };
}
