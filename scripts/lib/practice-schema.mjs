import { createHash } from "node:crypto";

export const DIFFICULTIES = ["简单", "中等", "较难", "困难"];
export const STEP_KINDS = ["background", "data", "assumption", "inference", "decision"];
export const EVIDENCE_TYPES = ["table", "diagram", "quote", "timeline", "image"];
export const FALLACY_IDS = [
  "sampling-bias",
  "survivorship-bias",
  "reification",
  "prosecutor",
  "multiple-testing",
  "texas-sharpshooter",
  "hasty-causal-leap",
  "base-rate-neglect",
  "ignorance",
];

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isText = (value, min = 1) => typeof value === "string" && value.trim().length >= min;
const unique = (items) => new Set(items).size === items.length;

export function validatePracticeRequest(value, fallacyIds) {
  const errors = [];
  if (!isObject(value)) return ["请求必须是对象"];
  if (!fallacyIds.has(value.fallacyType)) errors.push("谬误类型不在清单内");
  if (!isText(value.subject, 2)) errors.push("学科字段缺失或过短");
  if (!DIFFICULTIES.includes(value.difficulty)) errors.push("难度值非法");
  return errors;
}

export function validatePracticeCase(value, fallacyIds) {
  const errors = [];
  if (!isObject(value)) return ["案例必须是对象"];

  const required = [
    "id", "type", "hall", "title", "subtitle", "subject", "difficulty", "background",
    "steps", "evidence", "flawedStepId", "fallacyType", "whyConvincing",
    "whatReallyHappened", "correction", "sources", "hints",
  ];
  for (const field of required) {
    if (value[field] === undefined || value[field] === null) errors.push(`缺少字段 ${field}`);
  }
  if (!isText(value.id) || !/^fiction-[a-z0-9-]+$/.test(value.id)) errors.push("id 必须为 fiction- 前缀的安全 slug");
  if (value.type !== "fiction") errors.push("type 必须为 fiction");
  if (value.hall !== "practice-lab") errors.push("hall 必须为 practice-lab");
  if (!isText(value.title, 4)) errors.push("标题缺失或过短");
  if (!isText(value.subtitle, 4)) errors.push("副标题缺失或过短");
  if (!isText(value.subject, 2)) errors.push("学科缺失或过短");
  if (!DIFFICULTIES.includes(value.difficulty)) errors.push("难度值非法");
  if (!fallacyIds.has(value.fallacyType)) errors.push("谬误类型不在清单内");
  if (!isText(value.background, 30) || !value.background.includes("虚构")) errors.push("背景必须明确标注虚构且内容完整");
  for (const field of ["whyConvincing", "whatReallyHappened", "correction"]) {
    if (!isText(value[field], 30)) errors.push(`${field} 内容缺失或过短`);
  }
  if (!Array.isArray(value.sources) || value.sources.length !== 0) errors.push("虚构案例 sources 必须为空数组，不得伪造史实来源");
  if (!Array.isArray(value.hints) || value.hints.length < 1 || value.hints.length > 3 || value.hints.some((hint) => !isText(hint, 8))) {
    errors.push("hints 必须为 1–3 条完整提示");
  }

  const steps = Array.isArray(value.steps) ? value.steps : [];
  if (steps.length < 4 || steps.length > 7) errors.push("步骤数必须为 4–7");
  if (!unique(steps.map((step) => step?.id))) errors.push("步骤 id 重复");
  steps.forEach((step, index) => {
    if (!isObject(step)) {
      errors.push(`第 ${index + 1} 步必须是对象`);
      return;
    }
    if (!isText(step.id)) errors.push(`第 ${index + 1} 步缺少 id`);
    if (step.index !== index + 1) errors.push(`步骤 ${step.id} index 不连续`);
    if (!STEP_KINDS.includes(step.kind)) errors.push(`步骤 ${step.id} kind 非法`);
    if (!isText(step.text, 10)) errors.push(`步骤 ${step.id} 文本过短`);
    if (!Array.isArray(step.evidenceIds) || step.evidenceIds.length < 1) errors.push(`步骤 ${step.id} 缺少证据引用`);
  });
  const flawed = steps.filter((step) => step?.isFlawed === true);
  if (flawed.length !== 1) errors.push("必须恰好一个 isFlawed=true 的错误步骤");
  if (flawed[0]?.id !== value.flawedStepId) errors.push("flawedStepId 与唯一错误步骤不一致");

  const evidence = Array.isArray(value.evidence) ? value.evidence : [];
  if (evidence.length < 2) errors.push("至少需要 2 张证据卡");
  if (!unique(evidence.map((item) => item?.id))) errors.push("证据 id 重复");
  const evidenceIds = new Set(evidence.map((item) => item?.id));
  evidence.forEach((item) => {
    if (!isObject(item)) {
      errors.push("证据卡必须是对象");
      return;
    }
    if (!isText(item.id) || !isText(item.label) || !isText(item.preview)) errors.push("证据卡 id、label、preview 必须完整");
    if (!EVIDENCE_TYPES.includes(item.type)) errors.push(`证据 ${item.id} type 非法`);
    if (!Array.isArray(item.content) || item.content.length < 3 || item.content.some((line) => !isText(line))) {
      errors.push(`证据 ${item.id} content 至少需要 3 行文本`);
    }
    if (!isText(item.note, 8) || !item.note.includes("虚构")) errors.push(`证据 ${item.id} note 必须包含虚构边界说明`);
  });
  for (const step of steps) {
    for (const id of step?.evidenceIds ?? []) {
      if (!evidenceIds.has(id)) errors.push(`步骤 ${step.id} 引用了不存在的证据 ${id}`);
    }
  }
  return errors;
}

export function validateVerification(value, caseData, fallacyIds) {
  const errors = [];
  if (!isObject(value)) return ["验证结果必须是对象"];
  if (Object.keys(value).sort().join(",") !== "fallacyType,flawedStepId") errors.push("验证结果只能包含错误步骤与谬误类型");
  if (!isText(value.flawedStepId) || !caseData.steps.some((step) => step.id === value.flawedStepId)) {
    errors.push("验证结果的错误步骤不存在");
  }
  if (!fallacyIds.has(value.fallacyType)) errors.push("验证结果的谬误类型不在清单内");
  return errors;
}

export function flawedStepPositions(cases) {
  return (Array.isArray(cases) ? cases : []).map((item) => {
    const steps = Array.isArray(item?.steps) ? item.steps : [];
    const index = steps.findIndex((step) => step?.id === item?.flawedStepId);
    return index < 0 ? 0 : index + 1;
  });
}

export function validatePositionDistribution(positions, options = {}) {
  const { minPositions = 3, maxShare = 0.6, minCases = 8 } = options;
  const errors = [];
  const valid = positions.filter((value) => Number.isInteger(value) && value >= 1);
  if (valid.length < minCases) return errors;

  const counts = new Map();
  for (const position of valid) counts.set(position, (counts.get(position) ?? 0) + 1);

  if (counts.size < minPositions) {
    errors.push(`错误步骤只分布在 ${counts.size} 个位置，至少需要 ${minPositions} 个不同位置`);
  }
  const maxCount = Math.max(...counts.values());
  const share = maxCount / valid.length;
  if (share > maxShare) {
    const position = [...counts.entries()].find(([, count]) => count === maxCount)?.[0];
    errors.push(`错误步骤过度集中在第 ${position} 步（${(share * 100).toFixed(1)}%），上限 ${(maxShare * 100).toFixed(0)}%`);
  }
  return errors;
}

export function validateFlawedDistribution(cases, options = {}) {
  return validatePositionDistribution(flawedStepPositions(cases), options);
}

// 仅取玩家提交前可见的公开字段，用于计算题目内容版本哈希与盲审输入。
// 刻意排除：isFlawed、flawedStepId、fallacyType、evidenceIds、why/correction/whatReallyHappened、hints、sources。
export function publicContentProjection(caseData) {
  const steps = (Array.isArray(caseData?.steps) ? caseData.steps : [])
    .map((step) => ({ index: step?.index, kind: step?.kind, text: step?.text }))
    .sort((a, b) => Number(a.index) - Number(b.index));
  const evidence = (Array.isArray(caseData?.evidence) ? caseData.evidence : [])
    .map((ev) => ({
      id: ev?.id,
      type: ev?.type,
      label: ev?.label,
      preview: ev?.preview,
      content: [...(ev?.content ?? [])],
      note: ev?.note,
    }))
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  return {
    id: caseData?.id,
    title: caseData?.title,
    subtitle: caseData?.subtitle,
    subject: caseData?.subject,
    difficulty: caseData?.difficulty,
    background: caseData?.background,
    steps,
    evidence,
  };
}

export function contentHash(caseData) {
  return createHash("sha256")
    .update(JSON.stringify(publicContentProjection(caseData)), "utf8")
    .digest("hex");
}

// 通用 JSON 哈希：用于记录“实际送审输入”的指纹（如独立验证器的公开载荷）。
export function sha256Json(value) {
  return createHash("sha256")
    .update(JSON.stringify(value), "utf8")
    .digest("hex");
}

// 单题审核状态：L1 结构一致性（派生）+ L2 独立盲审（带内容版本哈希）。
export function auditReviewStatus(review, caseData, fallacyIds) {
  const errors = [];
  const isObj = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  if (!isObj(review)) return { errors: ["验证记录缺失"], audited: false, agreed: false, hashMatches: false };

  // L1 结构一致性：由题库标注派生，不是独立审核。
  const original = review.originalAnnotation ?? {};
  if (original.flawedStepId !== caseData.flawedStepId) errors.push("originalAnnotation.flawedStepId 与题库不一致");
  if (original.fallacyType !== caseData.fallacyType) errors.push("originalAnnotation.fallacyType 与题库不一致");

  // 版本哈希：盲审快照必须匹配当前题目内容，否则视为陈旧或伪造。
  const currentHash = contentHash(caseData);
  const hashMatches = review.contentHash === currentHash;
  if (!hashMatches) errors.push("contentHash 与当前题目内容不匹配（盲审快照陈旧或伪造）");

  // L2 独立盲审证据：只有显式 status="matched" 且自带完整一致证据才可计为已审核。
  // 绝不把 unmatched / disagreed / 带 failureReasons 的记录重新认定通过。
  let audited = false;
  let agreed = false;
  const blind = review.blindAudit;
  const recordedFailures = Array.isArray(blind?.failureReasons) ? blind.failureReasons.filter(Boolean) : [];
  if (blind && blind.status === "matched" && isObj(blind.verdict)) {
    const verdict = blind.verdict;
    if (blind.hashMatchesCurrentContent !== true) {
      errors.push("盲审记录声明 matched，但 hashMatchesCurrentContent 不为 true");
    }
    if (blind.agreedWithAnnotation !== true) {
      errors.push("盲审记录声明 matched，但 agreedWithAnnotation 不为 true");
    }
    if (recordedFailures.length) {
      errors.push(`盲审记录声明 matched，但带有失败原因：${recordedFailures.slice(0, 3).join("；")}`);
    }
    const stepExists = caseData.steps.some((step) => step.id === verdict.flawedStepId) ||
      caseData.steps.some((step) => step.index === verdict.flawedStepIndex);
    if (!stepExists) errors.push("盲审 verdict 的错误步骤不存在于题目");
    if (!fallacyIds.has(verdict.fallacyType)) errors.push("盲审 verdict 的谬误类型不在词汇表");
    const noBlockingErrors = !errors.length;
    audited = hashMatches && noBlockingErrors && stepExists && fallacyIds.has(verdict.fallacyType);
    agreed = audited && verdict.flawedStepId === caseData.flawedStepId && verdict.fallacyType === caseData.fallacyType;
  } else if (blind && blind.status !== "not-run") {
    errors.push(`盲审记录状态为 ${blind.status ?? "<缺失>"}，不得计为已审核`);
  }
  return { errors, audited, agreed, hashMatches };
}

export function deriveVerificationStatus(reviewMap, cases, fallacyIds) {
  let audited = 0;
  let agreed = 0;
  let hashMismatch = 0;
  for (const caseData of cases) {
    const status = auditReviewStatus(reviewMap.get(caseData.id), caseData, fallacyIds);
    if (status.audited) audited += 1;
    if (status.agreed) agreed += 1;
    if (!status.hashMatches) hashMismatch += 1;
  }
  const total = cases.length;
  if (hashMismatch > 0 || (audited > 0 && agreed < audited)) return "mixed";
  if (total > 0 && audited === total && agreed === total) return "independently-audited";
  if (audited > 0) return "mixed";
  return "structural-only";
}

export function validateReportVerificationConsistency(reportVerification, derivedStatus, reviewMap, cases, fallacyIds) {
  const errors = [];
  const reported = reportVerification?.status;
  if (!reported) {
    errors.push("生成报告缺少 verification.status");
    return errors;
  }
  if (reported !== derivedStatus) {
    errors.push(`生成报告 verification.status=${reported} 与实际审核状态 ${derivedStatus} 不一致，禁止误报`);
  }
  if (reported === "independently-audited") {
    let auditedCount = 0;
    let agreedCount = 0;
    for (const caseData of cases) {
      const status = auditReviewStatus(reviewMap.get(caseData.id), caseData, fallacyIds);
      if (status.audited) auditedCount += 1;
      if (status.agreed) agreedCount += 1;
    }
    const independent = reportVerification?.independentBlindAudit ?? {};
    if (auditedCount !== cases.length) {
      errors.push(`报告声称独立审核通过，但仅 ${auditedCount}/${cases.length} 题有匹配盲审证据`);
    }
    if (agreedCount !== cases.length) {
      errors.push(`报告声称独立审核通过，但仅 ${agreedCount}/${cases.length} 题盲审与标注一致`);
    }
    if (independent.evidenceMatchesCurrentContent !== true) {
      errors.push("报告声称独立审核通过，但未声明证据与当前题目内容匹配");
    }
  }
  return errors;
}

export function parseModelJson(raw) {
  if (isObject(raw)) return raw;
  if (typeof raw !== "string") throw new Error("模型响应不是 JSON 文本");
  const trimmed = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(trimmed.slice(start, end + 1));
    throw new Error("模型响应不是合法 JSON");
  }
}
