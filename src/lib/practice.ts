import practiceData from "../data/practice-cases.json";
import type { Case } from "../types";

export interface PracticeRequest {
  fallacyType: string;
  subject: string;
  difficulty: Case["difficulty"];
}

export interface PracticeSelection {
  caseData: Case;
  source: "generated" | "fallback";
  match?: "exact" | "fallacy" | "random";
}

const GENERATED_PREFIX = "error-museum:generated-case:";
const validDifficulties = new Set(["简单", "中等", "较难", "困难"]);
const validFallacies = new Set([
  "sampling-bias", "survivorship-bias", "reification", "prosecutor",
  "multiple-testing", "texas-sharpshooter", "hasty-causal-leap", "base-rate-neglect", "ignorance",
]);

export function isPracticeCase(value: unknown): value is Case {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<Case>;
  if (item.type !== "fiction" || item.hall !== "practice-lab") return false;
  if (!item.id || !item.title || !item.subject || !item.background?.includes("虚构")) return false;
  if (!validDifficulties.has(item.difficulty ?? "") || !validFallacies.has(item.fallacyType ?? "")) return false;
  if (!Array.isArray(item.steps) || item.steps.length < 4 || item.steps.length > 7) return false;
  if (!Array.isArray(item.evidence) || item.evidence.length < 2 || !Array.isArray(item.hints)) return false;
  if (!Array.isArray(item.sources) || item.sources.length !== 0) return false;
  const flawed = item.steps.filter((step) => step.isFlawed === true);
  if (flawed.length !== 1 || flawed[0].id !== item.flawedStepId) return false;
  const evidenceIds = new Set(item.evidence.map((evidence) => evidence.id));
  return item.steps.every((step, index) =>
    step.index === index + 1 && step.text.length >= 10 && step.evidenceIds.length > 0 &&
    step.evidenceIds.every((id) => evidenceIds.has(id))
  );
}

export function staticPracticeCases(): Case[] {
  return practiceData.cases.filter(isPracticeCase) as Case[];
}

export function matchPracticeRequest(caseData: Case, request: PracticeRequest): "exact" | "fallacy" | "random" {
  if (
    caseData.fallacyType === request.fallacyType &&
    caseData.subject === request.subject &&
    caseData.difficulty === request.difficulty
  ) {
    return "exact";
  }
  if (caseData.fallacyType === request.fallacyType) return "fallacy";
  return "random";
}

function randomFallback(request: PracticeRequest): PracticeSelection {
  const cases = staticPracticeCases();
  if (!cases.length) throw new Error("静态题库不可用");
  const exact = cases.filter((item) =>
    item.fallacyType === request.fallacyType && item.subject === request.subject && item.difficulty === request.difficulty
  );
  const sameFallacy = cases.filter((item) => item.fallacyType === request.fallacyType);
  const pool = exact.length ? exact : sameFallacy.length ? sameFallacy : cases;
  return {
    caseData: pool[Math.floor(Math.random() * pool.length)],
    source: "fallback",
    match: exact.length ? "exact" : sameFallacy.length ? "fallacy" : "random",
  };
}

export async function requestPracticeCase(request: PracticeRequest): Promise<PracticeSelection> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch("/api/practice/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal: controller.signal,
    });
    if (!response.ok) return randomFallback(request);
    const payload: unknown = await response.json();
    const candidate = payload && typeof payload === "object" && "case" in payload
      ? (payload as { case: unknown }).case
      : undefined;
    if (!isPracticeCase(candidate)) return randomFallback(request);
    saveGeneratedCase(candidate);
    // 只有三项条件确实一致才标为“完全匹配”，否则如实标注偏差。
    return { caseData: candidate, source: "generated", match: matchPracticeRequest(candidate, request) };
  } catch {
    return randomFallback(request);
  } finally {
    window.clearTimeout(timer);
  }
}

export function saveGeneratedCase(caseData: Case) {
  try {
    sessionStorage.setItem(`${GENERATED_PREFIX}${caseData.id}`, JSON.stringify(caseData));
  } catch {
    // 无存储权限时仍可使用静态题库。
  }
}

export function getGeneratedCase(id: string): Case | undefined {
  try {
    const raw = sessionStorage.getItem(`${GENERATED_PREFIX}${id}`);
    if (!raw) return undefined;
    const parsed: unknown = JSON.parse(raw);
    return isPracticeCase(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}
