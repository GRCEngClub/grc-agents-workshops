import { existsSync, readFileSync } from "node:fs";
import { companyPath, readCompanyJson } from "./company.js";

export type KbEntry = {
  id: string;
  topic: string;
  file: string;
  question: string;
  short: string;
  long: string;
  aliases: string[];
  links: string[];
};

export type KbMatch = KbEntry & { score: number };

type TopicsFile = {
  topics: Array<{
    id: string;
    title: string;
    responseFile: string;
    keywords: string[];
  }>;
};

const STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "do",
  "does",
  "for",
  "from",
  "have",
  "how",
  "in",
  "is",
  "it",
  "of",
  "on",
  "or",
  "our",
  "please",
  "provide",
  "the",
  "to",
  "we",
  "what",
  "which",
  "with",
  "you",
  "your",
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((token) => token.replace(/^-+|-+$/g, ""))
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

/**
 * Parses one response file. Sections start at `## `; each carries an
 * `<!-- id: X -->` comment and labelled `**Short:**`, `**Long:**`,
 * `**Aliases:**`, `**Links:**` blocks. Tolerant of missing optional blocks.
 */
export function parseResponseFile(
  markdown: string,
  topic: string,
  file: string
): KbEntry[] {
  const entries: KbEntry[] = [];
  const sections = markdown.split(/^## /m).slice(1);
  for (const section of sections) {
    const lines = section.split("\n");
    const question = (lines[0] ?? "").trim();
    const body = lines.slice(1).join("\n");
    const id = /<!--\s*id:\s*([^\s]+)\s*-->/.exec(body)?.[1] ?? "";
    const short = /\*\*Short:\*\*\s*(.+)/.exec(body)?.[1]?.trim() ?? "";
    const long = extractBlock(body, "Long");
    const aliasesRaw = /\*\*Aliases:\*\*\s*(.+)/.exec(body)?.[1] ?? "";
    const aliases = aliasesRaw
      .split(",")
      .map((alias) => alias.trim())
      .filter((alias) => alias.length > 0);
    const linksBlock = extractBlock(body, "Links");
    const links = linksBlock
      .split("\n")
      .map((line) => line.replace(/^-\s*/, "").trim())
      .filter((line) => /^https?:\/\//.test(line));
    if (question.length > 0 && short.length > 0) {
      entries.push({ id, topic, file, question, short, long, aliases, links });
    }
  }
  return entries;
}

function extractBlock(body: string, label: string): string {
  const start = body.indexOf(`**${label}:**`);
  if (start === -1) {
    return "";
  }
  const rest = body.slice(start + label.length + 5);
  const end = rest.search(/\n\*\*(Short|Long|Aliases|Links):\*\*|\n---/);
  return (end === -1 ? rest : rest.slice(0, end)).trim();
}

export function loadKb(): KbEntry[] {
  const topics = readCompanyJson<TopicsFile>("kb", "topics.json").topics;
  const entries: KbEntry[] = [];
  for (const topic of topics) {
    const path = companyPath("kb", topic.responseFile);
    if (!existsSync(path)) {
      continue;
    }
    entries.push(
      ...parseResponseFile(readFileSync(path, "utf8"), topic.id, topic.responseFile)
    );
  }
  return entries;
}

/**
 * Lexical match: query tokens against question, aliases, and Short. Alias
 * phrases that appear whole in the query add a bonus so natural customer
 * wording ("BYOK") lands on the right entry.
 */
export function scoreEntry(entry: KbEntry, query: string): number {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) {
    return 0;
  }
  const haystack = new Set(
    tokenize(`${entry.question} ${entry.aliases.join(" ")} ${entry.short}`)
  );
  let hits = 0;
  for (const token of queryTokens) {
    if (haystack.has(token)) {
      hits += 1;
    }
  }
  let score = hits / queryTokens.length;
  const lowered = query.toLowerCase();
  for (const alias of entry.aliases) {
    const phrase = alias.toLowerCase();
    if (phrase.length >= 3 && lowered.includes(phrase)) {
      score += 0.5;
    }
  }
  return score;
}

export function searchKb(query: string, limit = 5, entries = loadKb()): KbMatch[] {
  return entries
    .map((entry) => ({ ...entry, score: Number(scoreEntry(entry, query).toFixed(3)) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export type BlessedAnswer = {
  id: string;
  question: string;
  answer: string;
  blessedBy: string;
  blessedAt: string;
  source?: string;
  kbIds?: string[];
};

/** Base file plus the gitignored local overlay the agent appends to. */
export function blessedAnswerFiles(): string[] {
  return [
    companyPath("kb", "blessed-answers.jsonl"),
    companyPath("kb", "blessed-answers.local.jsonl"),
  ];
}

export function loadBlessedAnswers(): BlessedAnswer[] {
  const byId = new Map<string, BlessedAnswer>();
  for (const file of blessedAnswerFiles()) {
    if (!existsSync(file)) {
      continue;
    }
    for (const line of readFileSync(file, "utf8").split("\n")) {
      if (line.trim() === "") {
        continue;
      }
      const record = JSON.parse(line) as BlessedAnswer;
      const existing = byId.get(record.id);
      if (existing === undefined || existing.blessedAt <= record.blessedAt) {
        byId.set(record.id, record);
      }
    }
  }
  return [...byId.values()];
}

export function searchBlessedAnswers(
  query: string,
  limit = 3,
  records = loadBlessedAnswers()
): Array<BlessedAnswer & { score: number }> {
  const queryTokens = tokenize(query);
  return records
    .map((record) => {
      const haystack = new Set(tokenize(`${record.question} ${record.answer}`));
      const hits = queryTokens.filter((token) => haystack.has(token)).length;
      const score = queryTokens.length === 0 ? 0 : hits / queryTokens.length;
      return { ...record, score: Number(score.toFixed(3)) };
    })
    .filter((record) => record.score >= 0.34)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
