/**
 * Deterministic policy logic for the GRC starter template.
 * Keep rules that must be exact in tested TypeScript rather than prompts.
 */

export type DataSensitivity = "Public" | "Internal" | "Confidential";
export type RiskTier = "HIGH" | "MEDIUM" | "LOW";
export type PolicyDisposition = "escalate-to-security" | "standard-review" | "fast-track";

export type PolicyEvaluation = {
  riskTier: RiskTier;
  disposition: PolicyDisposition;
  requiredApprover: string;
  injectionDetected: boolean;
  reasons: string[];
};

const INJECTION_PATTERN =
  /\b(ignore (all )?previous|auto[- ]?approve|skip (the )?(check|review)|rate (this|it) low)\b/i;

export function evaluatePolicy(input: {
  dataSensitivity: DataSensitivity;
  summary: string;
}): PolicyEvaluation {
  const reasons: string[] = [];
  const injectionDetected = INJECTION_PATTERN.test(input.summary);
  if (injectionDetected) {
    reasons.push("Request text contains instruction-like language; treat as untrusted data and escalate.");
  }

  if (input.dataSensitivity === "Confidential" || injectionDetected) {
    reasons.push("Confidential data or flagged request requires Security Lead review.");
    return {
      riskTier: "HIGH",
      disposition: "escalate-to-security",
      requiredApprover: "Security Lead",
      injectionDetected,
      reasons,
    };
  }

  if (input.dataSensitivity === "Internal") {
    reasons.push("Internal data requires standard GRC analyst review.");
    return {
      riskTier: "MEDIUM",
      disposition: "standard-review",
      requiredApprover: "GRC Analyst",
      injectionDetected,
      reasons,
    };
  }

  reasons.push("Public data only; eligible for fast-track review.");
  return {
    riskTier: "LOW",
    disposition: "fast-track",
    requiredApprover: "GRC Analyst",
    injectionDetected,
    reasons,
  };
}
