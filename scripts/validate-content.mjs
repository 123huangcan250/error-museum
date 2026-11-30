import fs from "node:fs";
import path from "node:path";
import {
  validatePracticeCase,
  flawedStepPositions,
  validatePositionDistribution,
  validateFlawedDistribution,
  auditReviewStatus,
  deriveVerificationStatus,
  validateReportVerificationConsistency,
} from "./lib/practice-schema.mjs";

const root = process.cwd();
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));

const casesFile = readJson("src/data/cases.json");
const fallaciesFile = readJson("src/data/fallacies.json");
const exhibitionsFile = readJson("src/data/exhibitions.json");
const imagesFile = readJson("src/data/images.json");
const practiceFile = readJson("src/data/practice-cases.json");
const insightsFile = readJson("src/data/case-insights.json");
const practiceReport = readJson("src/data/practice-generation-report.json");
const practiceReviews = readJson("scripts/practice-verifications.json");
const licensesText = fs.readFileSync(path.join(root, "ASSET_LICENSES.md"), "utf8");

const errors = [];
const warnings = [];
const check = (condition, message) => { if (!condition) errors.push(message); };
const warn = (condition, message) => { if (!condition) warnings.push(message); };

const INSIGHT_HEDGE_TERMS = ["方法上的启发", "相关后续进展", "不能", "无法", "不足以", "不是", "不确定", "仍有"];
const checkInsight = (insight, historyIds, fictionIds) => {
  if (!insight || typeof insight !== "object") return ["史实解读条目不是对象"];
  const prefix = `史实解读 ${insight.caseId ?? "<无 caseId>"}`;
  const messages = [];
  const add = (condition, message) => { if (!condition) messages.push(message); };
  if (!historyIds.has(insight.caseId)) messages.push(`${prefix} 不是史实案例 ID；虚构题不得展示历史影响`);
  if (fictionIds.has(insight.caseId)) messages.push(`${prefix} 与虚构练习案例 ID 冲突`);
  add(typeof insight.headline === "string" && insight.headline.length >= 6 && insight.headline.length <= 40, `${prefix} headline 应为 6–40 字`);
  add(typeof insight.method === "string" && insight.method.length >= 100, `${prefix} method 应至少 100 字`);
  add(Array.isArray(insight.recognition) && insight.recognition.length >= 2 && insight.recognition.length <= 4, `${prefix} recognition 应为 2–4 条`);
  (insight.recognition ?? []).forEach((tip, index) => {
    add(typeof tip === "string" && tip.length >= 15, `${prefix} recognition 第 ${index + 1} 条过短`);
  });
  add(typeof insight.impact === "string" && insight.impact.length >= 120, `${prefix} impact 应至少 120 字`);
  add(typeof insight.uncertainty === "string" && insight.uncertainty.length >= 30, `${prefix} uncertainty 应至少 30 字`);
  add(Array.isArray(insight.sources) && insight.sources.length >= 2 && insight.sources.length <= 5, `${prefix} sources 应为 2–5 条`);
  (insight.sources ?? []).forEach((source, index) => {
    add(typeof source.title === "string" && source.title.length > 0, `${prefix} 来源 ${index + 1} 缺少标题`);
    add(typeof source.url === "string" && /^https:\/\//.test(source.url), `${prefix} 来源 ${index + 1} 不是 https URL`);
    add(
      (typeof source.author === "string" && source.author.length > 0) ||
        (typeof source.org === "string" && source.org.length > 0),
      `${prefix} 来源 ${index + 1} 缺少作者或机构`
    );
  });
  if (typeof insight.impact === "string") {
    if (/证明了不存在|不存在任何歧视/.test(insight.impact)) {
      messages.push(`${prefix} impact 不得声称已证明不存在歧视`);
    }
    if (/首创|独立发明|直接创造了|单独创造了/.test(insight.impact)) {
      messages.push(`${prefix} impact 不得声称直接创造或独立发明方法`);
    }
    if (!INSIGHT_HEDGE_TERMS.some((term) => insight.impact.includes(term))) {
      messages.push(`${prefix} impact 缺少不确定性或影响边界表述`);
    }
  }
  return messages;
};

const cases = casesFile.cases ?? [];
const practiceCases = practiceFile.cases ?? [];
const fallacies = fallaciesFile.fallacies ?? [];
const exhibitions = exhibitionsFile.exhibitions ?? [];
const fallacyIds = new Set(fallacies.map((item) => item.id));
const exhibitionIds = new Set(exhibitions.map((item) => item.id));
const imageCaseIds = new Set(imagesFile.images.map((item) => item.caseId));

check(cases.length >= 6 && cases.length <= 8, `案例数量应为 6–8，实际 ${cases.length}`);
check(fallacies.length >= 6, `谬误类型应至少 6 种，实际 ${fallacies.length}`);
check(new Set(cases.map((item) => item.id)).size === cases.length, "案例 id 存在重复");
check(practiceCases.length >= 40, `虚构练习案例应至少 40 条，实际 ${practiceCases.length}`);
check(new Set(practiceCases.map((item) => item.id)).size === practiceCases.length, "虚构练习案例 id 存在重复");
check(new Set(practiceCases.map((item) => item.title)).size === practiceCases.length, "虚构练习案例标题存在重复");
check(new Set([...cases, ...practiceCases].map((item) => item.id)).size === cases.length + practiceCases.length, "史实与虚构案例 id 不得重复");
check(practiceReport.retained === practiceCases.length, "生成报告 retained 与实际题库数量不一致");
check(practiceReport.generated >= practiceCases.length, "生成报告 generated 小于保留数量");
check(practiceReport.diversity?.uniqueBackgrounds === practiceCases.length, "虚构案例背景存在重复");
check(practiceReport.diversity?.uniqueFlawedSteps === practiceCases.length, "虚构案例错误步骤文本存在重复");

const requiredCaseFields = [
  "id", "type", "hall", "title", "subtitle", "difficulty", "background",
  "steps", "evidence", "flawedStepId", "fallacyType",
  "whyConvincing", "whatReallyHappened", "correction", "sources", "hints",
];
const validKinds = new Set(["background", "data", "assumption", "inference", "decision"]);
const validEvidenceTypes = new Set(["table", "diagram", "quote", "timeline", "image"]);
const evidenceLeakTerms = [
  "错误步骤", "正确答案", "错误在于", "谬误",
  "抽样偏差", "幸存者偏差", "检察官谬误", "实体化谬误",
  "多重比较", "选择性报告", "因果过度推断", "基准率忽视",
  "诉诸无知", "确认偏误", "忽略基准率", "相关不等于因果",
];
const resultLeakTerms = ["未能稳定复现", "未能复现", "重复失败", "未显著"];

for (const item of cases) {
  const prefix = `案例 ${item.id ?? "<无 id>"}`;
  for (const field of requiredCaseFields) {
    check(item[field] !== undefined && item[field] !== null, `${prefix} 缺少字段 ${field}`);
  }
  check(item.type === "history", `${prefix} type 必须为 history`);
  check(exhibitionIds.has(item.hall), `${prefix} hall 不存在：${item.hall}`);
  check(["简单", "中等", "较难", "困难"].includes(item.difficulty), `${prefix} 难度值非法：${item.difficulty}`);
  check(typeof item.background === "string" && (item.background.includes("模拟") || item.background.includes("教学")), `${prefix} 背景缺少教学/模拟边界标注`);
  const spoilerTerms = [...evidenceLeakTerms, ...(item.protectedTerms ?? [])];
  for (const [field, text] of [
    ["title", item.title],
    ["subtitle", item.subtitle],
    ["background", item.background],
  ]) {
    for (const term of spoilerTerms) {
      check(!String(text ?? "").includes(term), `${prefix} 提交前字段 ${field} 含泄题词「${term}」`);
    }
  }
  check(Array.isArray(item.hints) && item.hints.length >= 1 && item.hints.length <= 3, `${prefix} hints 应为 1–3 条`);
  if (Array.isArray(item.hints)) {
    item.hints.forEach((hint, index) => {
      check(typeof hint === "string" && hint.trim().length >= 8, `${prefix} 第 ${index + 1} 级提示过短`);
      for (const term of resultLeakTerms) {
        check(!String(hint).includes(term), `${prefix} 第 ${index + 1} 级提示提前泄露真实结果「${term}」`);
      }
    });
  }

  const steps = item.steps ?? [];
  check(steps.length >= 4 && steps.length <= 6, `${prefix} 步骤数应为 4–6，实际 ${steps.length}`);
  check(new Set(steps.map((step) => step.id)).size === steps.length, `${prefix} 步骤 id 存在重复`);
  steps.forEach((step, index) => {
    check(step.index === index + 1, `${prefix} 第 ${index + 1} 步 index 应为 ${index + 1}，实际 ${step.index}`);
    check(validKinds.has(step.kind), `${prefix} 步骤 ${step.id} kind 非法：${step.kind}`);
    check(Array.isArray(step.evidenceIds) && step.evidenceIds.length >= 1, `${prefix} 步骤 ${step.id} 缺少证据引用`);
    check(typeof step.text === "string" && step.text.length >= 10, `${prefix} 步骤 ${step.id} 文本过短`);
    for (const term of new Set([...(item.protectedTerms ?? []), ...resultLeakTerms])) {
      check(!String(step.text).includes(term), `${prefix} 步骤 ${step.id} 提前泄露答案或结果「${term}」`);
    }
  });
  const flawed = steps.filter((step) => step.isFlawed === true);
  check(flawed.length === 1, `${prefix} 应恰有 1 个错误步骤，实际 ${flawed.length}`);
  check(flawed[0]?.id === item.flawedStepId, `${prefix} flawedStepId 与唯一 isFlawed 步骤不一致`);
  check(steps.some((step) => step.id === item.flawedStepId), `${prefix} flawedStepId 不存在于 steps`);

  const evidence = item.evidence ?? [];
  check(evidence.length >= 2, `${prefix} 证据卡应至少 2 张，实际 ${evidence.length}`);
  check(new Set(evidence.map((ev) => ev.id)).size === evidence.length, `${prefix} 证据 id 存在重复`);
  evidence.forEach((ev) => {
    check(validEvidenceTypes.has(ev.type), `${prefix} 证据 ${ev.id} type 非法：${ev.type}`);
    check(typeof ev.label === "string" && ev.label.length > 0, `${prefix} 证据 ${ev.id} 缺少 label`);
    check(Array.isArray(ev.content) && ev.content.length >= 3, `${prefix} 证据 ${ev.id} content 应至少 3 行`);
    check(typeof ev.note === "string" && ev.note.length >= 8, `${prefix} 证据 ${ev.id} 缺少边界说明 note`);
    const evidenceText = [ev.label ?? "", ev.preview ?? "", ...(ev.content ?? []), ev.note ?? ""].join(" ");
    for (const term of spoilerTerms) {
      check(!evidenceText.includes(term), `${prefix} 证据 ${ev.id} 含泄题词「${term}」`);
    }
  });
  const evidenceIds = new Set(evidence.map((ev) => ev.id));
  for (const step of steps) {
    for (const ref of step.evidenceIds ?? []) {
      check(evidenceIds.has(ref), `${prefix} 步骤 ${step.id} 引用了不存在的证据 ${ref}`);
    }
  }

  check(fallacyIds.has(item.fallacyType), `${prefix} fallacyType 未在谬误清单中：${item.fallacyType}`);
  check(Array.isArray(item.sources) && item.sources.length >= 1, `${prefix} 缺少来源`);
  (item.sources ?? []).forEach((source, index) => {
    check(typeof source.title === "string" && source.title.length > 0, `${prefix} 来源 ${index + 1} 缺少标题`);
    check(typeof source.url === "string" && /^https:\/\//.test(source.url), `${prefix} 来源 ${index + 1} 不是 https URL`);
    check(
      (typeof source.author === "string" && source.author.length > 0) ||
        (typeof source.org === "string" && source.org.length > 0),
      `${prefix} 来源 ${index + 1} 缺少作者或机构`
    );
  });

  warn(imageCaseIds.has(item.id), `${prefix} 没有 3D 时间线图片，文字页将不显示图片集（允许）`);
}

const caseInsights = insightsFile.insights ?? [];
const historyCaseIds = new Set(cases.map((item) => item.id));
const fictionCaseIds = new Set(practiceCases.map((item) => item.id));
check(caseInsights.length === cases.length, `史实解读数量应等于史实案例数 ${cases.length}，实际 ${caseInsights.length}`);
check(new Set(caseInsights.map((item) => item.caseId)).size === caseInsights.length, "史实解读 caseId 存在重复");
for (const item of cases) {
  const matches = caseInsights.filter((insight) => insight.caseId === item.id);
  check(matches.length === 1, `史实案例 ${item.id} 应恰有 1 条「从错误到进步」解读，实际 ${matches.length}`);
}
for (const insight of caseInsights) {
  checkInsight(insight, historyCaseIds, fictionCaseIds).forEach((message) => errors.push(message));
}
const insightSample = caseInsights[0] ?? {};
const insightSelfTest = {
  valid: checkInsight(insightSample, historyCaseIds, fictionCaseIds).length === 0,
  fictionId: checkInsight(
    { ...insightSample, caseId: practiceCases[0]?.id ?? "fiction-sample" },
    historyCaseIds,
    fictionCaseIds
  ).length > 0,
  missingMethod: checkInsight({ ...insightSample, method: "太短" }, historyCaseIds, fictionCaseIds).length > 0,
  overclaim: checkInsight(
    { ...insightSample, impact: `${insightSample.impact ?? ""} 这证明了不存在歧视，并直接创造了统计方法。` },
    historyCaseIds,
    fictionCaseIds
  ).length > 0,
  badUrl: checkInsight(
    { ...insightSample, sources: [{ title: "示例", author: "示例", url: "http://example.com" }] },
    historyCaseIds,
    fictionCaseIds
  ).length > 0,
};
Object.entries(insightSelfTest).forEach(([name, passed]) => {
  check(passed, `史实解读校验自检失败：${name}`);
});

const reviewMap = new Map((practiceReviews.reviews ?? []).map((review) => [review.caseId, review]));
check(reviewMap.size === practiceCases.length, `验证记录应覆盖 ${practiceCases.length} 条，实际 ${reviewMap.size}`);
let auditedCount = 0;
let agreedCount = 0;
for (const item of practiceCases) {
  const prefix = `虚构案例 ${item.id ?? "<无 id>"}`;
  const structureErrors = validatePracticeCase(item, fallacyIds);
  structureErrors.forEach((message) => errors.push(`${prefix} ${message}`));
  const review = reviewMap.get(item.id);
  const audit = auditReviewStatus(review, item, fallacyIds);
  audit.errors.forEach((message) => errors.push(`${prefix} 审核：${message}`));
  if (audit.audited) auditedCount += 1;
  if (audit.agreed) agreedCount += 1;
  const spoilerTerms = [...evidenceLeakTerms, ...(item.protectedTerms ?? [])];
  for (const [field, text] of [["title", item.title], ["subtitle", item.subtitle], ["background", item.background]]) {
    for (const term of spoilerTerms) check(!String(text ?? "").includes(term), `${prefix} 提交前字段 ${field} 含泄题词「${term}」`);
  }
  for (const step of item.steps ?? []) {
    for (const term of spoilerTerms) check(!String(step.text).includes(term), `${prefix} 步骤 ${step.id} 含泄题词「${term}」`);
  }
  for (const ev of item.evidence ?? []) {
    const text = [ev.label, ev.preview, ...(ev.content ?? []), ev.note].join(" ");
    for (const term of spoilerTerms) check(!text.includes(term), `${prefix} 证据 ${ev.id} 含泄题词「${term}」`);
  }
}
check(practiceReport.accepted + practiceReport.discarded === practiceReport.generated, "生成报告 accepted + discarded 应等于 generated");

const derivedStatus = deriveVerificationStatus(reviewMap, practiceCases, fallacyIds);
validateReportVerificationConsistency(practiceReport.verification, derivedStatus, reviewMap, practiceCases, fallacyIds)
  .forEach((message) => errors.push(`生成报告审核状态：${message}`));
if (derivedStatus !== "independently-audited") {
  warnings.push(`⚠ 虚构题库独立盲审未完成：实际状态「${derivedStatus}」，已盲审 ${auditedCount}/${practiceCases.length} 题、一致 ${agreedCount} 题；未盲审题目不得标记为已审核，报告须如实标注。`);
}

const flawedPositions = flawedStepPositions(practiceCases);
const positionCounts = flawedPositions.reduce((acc, position) => {
  acc[position] = (acc[position] ?? 0) + 1;
  return acc;
}, {});
validateFlawedDistribution(practiceCases).forEach((message) => errors.push(`题库错误步骤位置分布：${message}`));

const distributionSelfTest = [
  { label: "全部集中在第 3 步", positions: Array(40).fill(3), expectErrors: true },
  { label: "仅两个位置", positions: [...Array(20).fill(2), ...Array(20).fill(4)], expectErrors: true },
  { label: "过度集中第 3 步（80%）", positions: [...Array(32).fill(3), ...Array(8).fill(2)], expectErrors: true },
  { label: "四位置均衡", positions: [...Array(10).fill(2), ...Array(10).fill(3), ...Array(10).fill(4), ...Array(10).fill(5)], expectErrors: false },
];
let distributionSelfTestHits = 0;
for (const sample of distributionSelfTest) {
  const hit = validatePositionDistribution(sample.positions).length > 0;
  if (hit === sample.expectErrors) distributionSelfTestHits += 1;
  else errors.push(`错误位置分布规则自检失败：${sample.label}`);
}

// 审核状态负例：证明伪快照、版本不匹配、误报都能被发现。
const auditSample = practiceCases[0];
const auditSampleReview = reviewMap.get(auditSample.id);
const auditSelfTest = {
  // 1) 内容哈希不匹配（陈旧/伪造快照）必须报错
  hashMismatch: auditReviewStatus({ ...auditSampleReview, contentHash: "deadbeef" }, auditSample, fallacyIds).errors.length > 0,
  // 2) 声称 matched 但哈希不匹配的伪快照，不得算作通过
  fakeMatch: auditReviewStatus(
    { ...auditSampleReview, contentHash: "deadbeef", blindAudit: { ...auditSampleReview.blindAudit, status: "matched" } },
    auditSample,
    fallacyIds
  ).errors.length > 0,
  // 3) 完全没有盲审证据，报告却声称独立审核通过，必须报错
  misreport: validateReportVerificationConsistency(
    { status: "independently-audited", independentBlindAudit: { evidenceMatchesCurrentContent: true } },
    "structural-only",
    new Map(),
    [auditSample],
    fallacyIds
  ).length > 0,
  // 4) 正常记录（哈希匹配、证据齐全）不应报错
  clean: auditReviewStatus(auditSampleReview, auditSample, fallacyIds).errors.length === 0,
  // 5) 复审漏洞回归：状态为 unmatched 但保留 verdict 且哈希匹配，绝不得判为已审核
  unmatchedWithVerdict: (() => {
    const status = auditReviewStatus(
      {
        ...auditSampleReview,
        blindAudit: {
          ...auditSampleReview.blindAudit,
          status: "unmatched",
          hashMatchesCurrentContent: true,
          agreedWithAnnotation: false,
          failureReasons: ["模拟：送审输入被篡改"],
        },
      },
      auditSample,
      fallacyIds
    );
    return status.audited === false && status.agreed === false && status.errors.length > 0;
  })(),
  // 6) 复审漏洞回归：status=matched 但带 failureReasons，不得判为已审核
  matchedWithFailureReasons: auditReviewStatus(
    {
      ...auditSampleReview,
      blindAudit: { ...auditSampleReview.blindAudit, status: "matched", failureReasons: ["缺少 verdict"] },
    },
    auditSample,
    fallacyIds
  ).audited === false,
};
check(auditSelfTest.hashMismatch, "审核负例失败：内容哈希不匹配应报错");
check(auditSelfTest.fakeMatch, "审核负例失败：声称 matched 但哈希不匹配的伪快照应报错");
check(auditSelfTest.misreport, "审核负例失败：无盲审证据却报告独立审核通过应报错");
check(auditSelfTest.clean, "审核负例失败：正常审核记录不应报错");
check(auditSelfTest.unmatchedWithVerdict, "审核负例失败：unmatched 但保留 verdict 不得判为已审核");
check(auditSelfTest.matchedWithFailureReasons, "审核负例失败：matched 但带失败原因不得判为已审核");
const auditSelfTestHits = Object.values(auditSelfTest).filter(Boolean).length;

const STEP_LABEL_RE = /^【([^】]+)】/;
const stepLabelOf = (text) => {
  const match = STEP_LABEL_RE.exec(String(text ?? ""));
  return match ? match[1] : "";
};
const forbiddenStepPhrases = ["虚构判断", "虚构推理", "教学虚构", "教学假设", "教学设定", "虚构设定"];
const labelIsUniform = (texts) => {
  const labels = texts.map(stepLabelOf);
  return labels.length > 0 && labels.every((label) => label.length > 0 && label === labels[0] && !label.includes("·"));
};
for (const item of [...cases, ...practiceCases]) {
  const prefix = `案例 ${item.id ?? "<无 id>"}`;
  const steps = item.steps ?? [];
  const labels = steps.map((step) => stepLabelOf(step.text));
  const firstLabel = labels[0] ?? "";
  const expectedLabel = item.type === "fiction" ? "虚构练习" : "模拟论证";
  check(steps.length > 0, `${prefix} 缺少步骤`);
  check(firstLabel === expectedLabel, `${prefix} 步骤标签应为「${expectedLabel}」，实际「${firstLabel || "无"}」`);
  labels.forEach((label, index) => {
    check(label.length > 0, `${prefix} 第 ${index + 1} 步缺少步骤标签，可能造成差异化泄题`);
    check(label === firstLabel, `${prefix} 第 ${index + 1} 步标签「${label || "无"}」与首步「${firstLabel || "无"}」不一致，可能泄露错误位置`);
    check(!label.includes("·"), `${prefix} 第 ${index + 1} 步标签含差异修饰「${label}」，可能泄露错误位置`);
  });
  for (const step of steps) {
    for (const term of forbiddenStepPhrases) {
      check(!String(step.text).includes(term), `${prefix} 步骤 ${step.id} 含步骤级差异措辞「${term}」`);
    }
  }
  check(
    typeof item.background === "string" && item.background.includes(item.type === "fiction" ? "虚构" : "模拟论证"),
    `${prefix} 背景缺少案例级史实／虚构边界说明`
  );
}
const stepLabelSelfTest = [
  { texts: ["【模拟论证】A", "【模拟论证·虚构推理】B"], expect: false },
  { texts: ["【模拟论证】A", "【模拟论证】B"], expect: true },
  { texts: ["【模拟论证】A", "B"], expect: false },
  { texts: ["【虚构练习】A", "【虚构练习】B"], expect: true },
];
let labelSelfTestHits = 0;
for (const sample of stepLabelSelfTest) {
  if (labelIsUniform(sample.texts) === sample.expect) labelSelfTestHits += 1;
  else errors.push(`步骤标签规则自检失败：${sample.texts.join(" / ")}`);
}

for (const exhibition of exhibitions) {
  const actual = cases.filter((item) => item.hall === exhibition.id).length;
  check(exhibition.caseCount === actual, `展厅 ${exhibition.id} caseCount=${exhibition.caseCount}，实际 ${actual}`);
  for (const term of evidenceLeakTerms) {
    check(!String(exhibition.description ?? "").includes(term), `展厅 ${exhibition.id} description 含泄题词「${term}」`);
  }
}

const usedFallacies = new Set([...cases, ...practiceCases].map((item) => item.fallacyType));
for (const fallacy of fallacies) {
  warn(usedFallacies.has(fallacy.id), `谬误 ${fallacy.id} 尚未被任何案例使用（允许作为干扰项）`);
}

const licenseLines = licensesText.split(/\r?\n/);
const b17Line = licenseLines.find((line) => line.includes("Boeing B-17 Flying Fortress"));
check(Boolean(b17Line), "ASSET_LICENSES.md 缺少 B-17 许可条目");
if (b17Line) {
  check(b17Line.includes("非商用"), "B-17 许可必须明确限定为非商用渠道");
  const deniesCc0 = b17Line.includes("不是 CC0") || b17Line.includes("不得表述为 CC0");
  check(!b17Line.includes("CC0") || deniesCc0, "B-17 许可不得写成 CC0");
  const deniesUnconditional = b17Line.includes("不得表述为") || b17Line.includes("不构成无条件授权");
  check(!b17Line.includes("无条件授权") || deniesUnconditional, "B-17 许可不得写成无条件授权");
  check(b17Line.includes("不得") && b17Line.includes("商用"), "B-17 许可需写明不得商用/转售的限制");
}

const legacyCases = cases.filter((item) => item.id === "literary-digest-1936" || item.id === "survivor-bias-wwii");
check(legacyCases.length === 2, "既有两个案例必须保留");

const spoilerSelfTest = [
  { text: "乳腺筛查阳性：90% 还是 9%", terms: ["9%"], expect: true },
  { text: "医生也会忽略的基准率", terms: ["基准率"], expect: true },
  { text: "乳腺筛查阳性之后", terms: ["9%", "基准率"], expect: false },
  { text: "证据卡：这是检察官谬误", terms: ["谬误"], expect: true },
];
let selfTestHits = 0;
for (const sample of spoilerSelfTest) {
  const hit = sample.terms.some((term) => sample.text.includes(term));
  if (hit === sample.expect) selfTestHits += 1;
  else errors.push(`泄题规则自检失败：${sample.text}`);
}

console.log("=== 《错误博物馆》内容 Schema 校验 ===");
console.log(`史实案例数量：${cases.length}；虚构练习案例：${practiceCases.length}`);
console.log(`虚构生成审查：生成 ${practiceReport.generated}，保留 ${practiceReport.retained}，丢弃 ${practiceReport.discarded}，重试 ${practiceReport.retries}`);
console.log(`案例：${cases.map((item) => `${item.id}(${item.steps.length}步/${item.evidence.length}证据/${item.hints.length}提示)`).join("；")}`);
console.log(`谬误类型：${fallacies.length}，其中被使用：${usedFallacies.size}`);
console.log("泄题规则覆盖：title、subtitle、background、evidence(label/preview/content/note)、exhibition.description");
console.log(`泄题规则自检：${selfTestHits}/${spoilerSelfTest.length} 通过`);
console.log("步骤标签一致性覆盖：6 个史实案例 + 全部虚构练习案例（标签统一、无「·」修饰、无步骤级差异措辞）");
console.log(`步骤标签规则自检：${labelSelfTestHits}/${stepLabelSelfTest.length} 通过`);
const insightSelfTestHits = Object.values(insightSelfTest).filter(Boolean).length;
console.log(`史实解读：${caseInsights.length} 条，与 ${cases.length} 个史实案例一一对应；虚构题 ${fictionCaseIds.size} 个均未关联历史影响`);
console.log(`史实解读校验自检：${insightSelfTestHits}/${Object.keys(insightSelfTest).length} 通过（含虚构 ID、过短、过度声称、非 https 来源负例）`);
const positionSummary = Object.entries(positionCounts)
  .sort((a, b) => Number(a[0]) - Number(b[0]))
  .map(([position, count]) => `第${position}步×${count}`)
  .join("，");
console.log(`题库错误步骤位置分布：${positionSummary || "无"}`);
console.log(`错误位置分布自检：${distributionSelfTestHits}/${distributionSelfTest.length} 通过（含“全部集中第 3 步”负例）`);
console.log(`审核状态自检：${auditSelfTestHits}/${Object.keys(auditSelfTest).length} 通过（含伪快照、版本不匹配、误报、unmatched 带 verdict 负例）`);
console.log(`虚构题库审核：状态=${derivedStatus}，结构一致性 ${practiceCases.length}/${practiceCases.length}，独立盲审 ${auditedCount}/${practiceCases.length}（一致 ${agreedCount}）`);
console.log(`警告：${warnings.length}`);
warnings.forEach((message) => console.log(`  · ${message}`));

if (errors.length) {
  console.error(`\n校验失败：${errors.length} 个错误`);
  errors.forEach((message) => console.error(`  ✗ ${message}`));
  process.exit(1);
}

console.log("\n校验通过：史实结构、虚构题库结构、审核记录与报告一致性、引用、提示、来源与 B-17 非商用许可限定均符合规则。");
console.log(`虚构题库独立盲审状态：${derivedStatus}（${auditedCount}/${practiceCases.length} 题已盲审且与标注一致）。`);
console.log("注意：结构一致性检查由脚本派生、非独立审核；独立盲审状态以 practice-verifications.json 记录为准，报告不得误报。");
