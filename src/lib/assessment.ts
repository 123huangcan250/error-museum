import assessmentConfig from "../data/assessment.json";
import historyData from "../data/cases.json";
import fallacyData from "../data/fallacies.json";
import practiceData from "../data/practice-cases.json";
import type { Case, FallacyDef } from "../types";
import type { PhaseMetrics } from "./score-code";

export type AssessmentPhase = "pre" | "practice" | "post";

export interface AssessmentItem {
  caseData: Case;
  phase: AssessmentPhase;
  pairIndex: number | null;
}

export interface QuestionResult {
  caseId: string;
  stepId: string | null;
  fallacyId: string | null;
  locationCorrect: boolean;
  typeCorrect: boolean;
  durationMs: number;
}

export interface AssessmentPlan {
  version: number;
  updatedAt: string;
  pre: AssessmentItem[];
  post: AssessmentItem[];
  practice: AssessmentItem[];
  fallacies: FallacyDef[];
  errors: string[];
}

interface AssessmentConfig {
  version: number;
  updatedAt: string;
  pre: string[];
  post: string[];
  practice: string[];
}

const EXPECTED_PER_PHASE = 6;
const validDifficulties = new Set<Case["difficulty"]>(["简单", "中等", "较难", "困难"]);
const config = assessmentConfig as AssessmentConfig;
const fallacies = fallacyData.fallacies as FallacyDef[];
const fallacyIds = new Set(fallacies.map((item) => item.id));
const allCases = [...(historyData.cases as Case[]), ...(practiceData.cases as Case[])];
const caseById = new Map(allCases.map((item) => [item.id, item]));

function buildPlan(): AssessmentPlan {
  const errors: string[] = [];
  const preIds = Array.isArray(config.pre) ? config.pre : [];
  const postIds = Array.isArray(config.post) ? config.post : [];
  const practiceIds = Array.isArray(config.practice) ? config.practice : [];

  if (!Number.isInteger(config.version) || config.version < 1 || config.version > 35) {
    errors.push("题目集版本必须为 1–35 的整数");
  }
  if (typeof config.updatedAt !== "string" || config.updatedAt.length === 0) {
    errors.push("缺少题目集更新日期");
  }
  if (preIds.length !== EXPECTED_PER_PHASE || postIds.length !== EXPECTED_PER_PHASE) {
    errors.push(`前后测必须各 ${EXPECTED_PER_PHASE} 题，实际前测 ${preIds.length}、后测 ${postIds.length}`);
  }
  if (practiceIds.length === 0) {
    errors.push("练习题不能为空");
  }

  const assessmentIds = [...preIds, ...postIds];
  if (new Set(assessmentIds).size !== assessmentIds.length) {
    errors.push("前后测题目存在重复引用");
  }
  if (new Set(practiceIds).size !== practiceIds.length) {
    errors.push("练习题存在重复引用");
  }
  const overlap = practiceIds.filter((id) => assessmentIds.includes(id));
  if (overlap.length > 0) {
    errors.push(`练习题与前后测重复：${overlap.join("、")}`);
  }

  const validateCase = (caseData: Case, label: string) => {
    const flawedSteps = caseData.steps.filter((step) => step.isFlawed === true);
    if (flawedSteps.length !== 1) {
      errors.push(`${label} 应恰有 1 个标错步骤，实际 ${flawedSteps.length}`);
    }
    if (flawedSteps[0]?.id !== caseData.flawedStepId) {
      errors.push(`${label} 的 flawedStepId 与唯一标错步骤不一致`);
    }
    if (!fallacyIds.has(caseData.fallacyType)) {
      errors.push(`${label} 的谬误类型不在清单中：${caseData.fallacyType}`);
    }
    if (!validDifficulties.has(caseData.difficulty)) {
      errors.push(`${label} 的难度值非法：${caseData.difficulty}`);
    }
    if (!Array.isArray(caseData.steps) || caseData.steps.length < 2) {
      errors.push(`${label} 的推理链过短`);
    }
    if (!Array.isArray(caseData.evidence) || caseData.evidence.length < 1) {
      errors.push(`${label} 缺少证据卡`);
    }
  };

  const resolve = (id: string, label: string): Case | undefined => {
    const caseData = caseById.get(id);
    if (!caseData) {
      errors.push(`${label} 引用了不存在的题目：${id}`);
      return undefined;
    }
    validateCase(caseData, `${label}（${id}）`);
    return caseData;
  };

  const buildItems = (ids: string[], phase: AssessmentPhase, withPairs: boolean): AssessmentItem[] =>
    ids
      .map((id, index) => {
        const caseData = resolve(id, `${phase} 第 ${index + 1} 题`);
        return caseData ? { caseData, phase, pairIndex: withPairs ? index : null } : null;
      })
      .filter((item): item is AssessmentItem => item !== null);

  const pre = buildItems(preIds, "pre", true);
  const post = buildItems(postIds, "post", true);
  const practice = buildItems(practiceIds, "practice", false);

  for (let index = 0; index < Math.min(pre.length, post.length); index += 1) {
    const preCase = pre[index].caseData;
    const postCase = post[index].caseData;
    if (preCase.fallacyType !== postCase.fallacyType) {
      errors.push(`第 ${index + 1} 对谬误类型不一致：${preCase.fallacyType} / ${postCase.fallacyType}`);
    }
    if (preCase.difficulty !== postCase.difficulty) {
      errors.push(`第 ${index + 1} 对难度不一致：${preCase.difficulty} / ${postCase.difficulty}`);
    }
  }

  return {
    version: config.version,
    updatedAt: config.updatedAt,
    pre,
    post,
    practice,
    fallacies,
    errors,
  };
}

export const assessmentPlan = buildPlan();

export function summarizeResults(results: QuestionResult[]): PhaseMetrics {
  return {
    total: results.length,
    location: results.filter((result) => result.locationCorrect).length,
    type: results.filter((result) => result.typeCorrect).length,
    durationMs: results.reduce((sum, result) => sum + result.durationMs, 0),
  };
}

export function stepNumber(caseData: Case, stepId: string | null): number | null {
  if (!stepId) return null;
  const index = caseData.steps.findIndex((step) => step.id === stepId);
  return index >= 0 ? index + 1 : null;
}

export function fallacyLabel(fallacyId: string | null): string {
  if (!fallacyId) return "未选择";
  return fallacies.find((item) => item.id === fallacyId)?.label ?? fallacyId;
}
