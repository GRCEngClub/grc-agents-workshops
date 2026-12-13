import { readCompanyJson } from "./company.js";

export type LinkPolicy = {
  allowPrefixes: string[];
  denyPatterns: string[];
  reviewPatterns: string[];
};

type CanonicalLinksFile = {
  policy: LinkPolicy;
  recommended: Array<{ url: string; useFor: string }>;
};

export function loadLinkPolicy(): CanonicalLinksFile {
  return readCompanyJson<CanonicalLinksFile>("kb", "canonical-links.json");
}

/** Schemes in any case, and bare www. hosts, which mail clients and chat apps turn into links too. */
const URL_PATTERN = /(?:https?:\/\/|www\.)[^\s<>()\]"']+/gi;
const TRAILING_PUNCTUATION = ".,;:!?";

export function extractUrls(text: string): string[] {
  const found = text.match(URL_PATTERN) ?? [];
  return [...new Set(found.map(trimTrailingPunctuation))];
}

/** A loop, not /[.,;:!?]+$/, which backtracks quadratically on a long run of dots. */
function trimTrailingPunctuation(url: string): string {
  let end = url.length;
  while (end > 0 && TRAILING_PUNCTUATION.includes(url[end - 1]!)) {
    end -= 1;
  }
  return url.slice(0, end);
}

export type LinkVerdict = "allowed" | "denied" | "review" | "unknown";

function parseLink(url: string): URL | undefined {
  const absolute = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  return URL.canParse(absolute) ? new URL(absolute) : undefined;
}

/**
 * Same scheme and host as the prefix, no user or password, and a path at or
 * under the prefix's path. A plain string prefix would also accept
 * https://trust.brindlow.example.attacker.test and
 * https://trust.brindlow.example@attacker.test.
 */
function underPrefix(link: URL, prefix: string): boolean {
  const allowed = parseLink(prefix);
  if (allowed === undefined || link.username !== "" || link.password !== "") {
    return false;
  }
  if (link.protocol !== allowed.protocol || link.host !== allowed.host) {
    return false;
  }
  const base = allowed.pathname.endsWith("/") ? allowed.pathname : `${allowed.pathname}/`;
  return link.pathname === allowed.pathname || link.pathname.startsWith(base);
}

/**
 * Deny patterns win, then review patterns, then the first-party allow
 * list. Anything else is "unknown": not banned, but not vetted for
 * customer text either. Patterns match the normalized URL in lower case,
 * since hosts are case-insensitive.
 */
export function classifyUrl(url: string, policy: LinkPolicy): LinkVerdict {
  const link = parseLink(url);
  const comparable = (link?.href ?? url).toLowerCase();
  const matches = (pattern: string) => comparable.includes(pattern.toLowerCase());
  if (policy.denyPatterns.some(matches)) {
    return "denied";
  }
  if (policy.reviewPatterns.some(matches)) {
    return "review";
  }
  if (link !== undefined && policy.allowPrefixes.some((prefix) => underPrefix(link, prefix))) {
    return "allowed";
  }
  return "unknown";
}

export function checkLinks(
  text: string,
  policy: LinkPolicy
): Record<LinkVerdict, string[]> {
  const result: Record<LinkVerdict, string[]> = {
    allowed: [],
    denied: [],
    review: [],
    unknown: [],
  };
  for (const url of extractUrls(text)) {
    result[classifyUrl(url, policy)].push(url);
  }
  return result;
}
