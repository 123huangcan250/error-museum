import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fallacyData from "../src/data/fallacies.json" with { type: "json" };
import { practiceBlueprints, buildPracticeCase } from "./practice-blueprints.mjs";
import { generateAndVerifyCase, createModelCalls } from "./lib/practice-generator.mjs";
import {
  validatePracticeCase,
  validateFlawedDistribution,
  flawedStepPositions,
  auditReviewStatus,
  deriveVerificationStatus,
  contentHash,
} from "./lib/practice-schema.mjs";

const scriptRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const arg = (name) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};
const hasFlag = (name) => args.includes(name);

const workspace = path.resolve(arg("--workspace") || scriptRoot);
const target = Number(arg("--count")) || 40;
const draftOutput = arg("--draft-output");
const reviewPath = arg("--offline-review");
const outputPath = path.resolve(workspace, arg("--output") || "src/data/practice-cases.json");
const reportPath = path.resolve(workspace, arg("--report") || "src/data/practice-generation-report.json");
const recordPath = path.resolve(workspace, arg("--record") || "scripts/practice-verifications.json");
const draftDir = path.resolve(workspace, arg("--draft-dir") || "scripts/drafts");
const simulate = hasFlag("--simulate");
const commit = hasFlag("--commit");
const simulateFail = arg("--simulate-fail") || process.env.SIMULATE_FAIL || "";
const fallacyIds = new Set(fallacyData.fallacies.map((item) => item.id));
const localCases = practiceBlueprints.map(buildPracticeCase);

if (draftOutput) {
  const destination = path.resolve(draftOutput);
  fs.writeFileSync(destination, JSON.stringify({ version: "1.0", cases: localCases }, null, 2) + "\n");
  console.log(`已写出 ${localCases.length} 条待独立验证草稿：${destination}`);
  console.log("草稿未通过独立验证，不能作为静态题库发布。");
  process.exit(0);
}

if (simulate && commit) {
  console.error("拒绝执行：模拟生成/模拟验证结果不得作为真实在线审核证据，不得覆盖正式题库。请去掉 --commit，产物只会写入草稿目录。");
  process.exit(1);
}

// 原子写入：先全部写临时文件，再逐个替换；任一步失败则回滚，正式产物不受影响。
function atomicWriteMany(entries) {
  const writes = entries.map((entry) => {
    fs.mkdirSync(path.dirname(entry.path), { recursive: true });
    const tmp = `${entry.path}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    fs.writeFileSync(tmp, entry.content);
    return { ...entry, tmp, backup: null, renamed: false };
  });
  try {
    // 仅模拟模式可注入写入失败，用于验证回滚；真实提交不受影响。
    if (simulate && process.env.GENERATION_TEST_FORCE_WRITE_FAILURE === "1") {
      throw new Error("模拟写入失败（测试注入）");
    }
    for (const item of writes) {
      if (fs.existsSync(item.path)) {
        item.backup = `${item.path}.bak-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
        fs.copyFileSync(item.path, item.backup);
      }
      fs.renameSync(item.tmp, item.path);
      item.renamed = true;
    }
    for (const item of writes) {
      if (item.backup) fs.rmSync(item.backup, { force: true });
    }
  } catch (error) {
    for (const item of writes) {
      try {
        if (item.renamed && item.backup) fs.copyFileSync(item.backup, item.path);
        else if (item.renamed && !item.backup) fs.rmSync(item.path, { force: true });
      } catch {
        /* 回滚尽力而为 */
      }
      try {
        fs.rmSync(item.tmp, { force: true });
      } catch {
        /* 清理尽力而为 */
      }
      try {
        if (item.backup) fs.rmSync(item.backup, { force: true });
      } catch {
        /* 清理尽力而为 */
      }
    }
    throw error;
  }
}

const totals = { generated: 0, accepted: 0, discarded: 0, retries: 0, failureReasons: [] };
const accepted = [];
const acceptedIds = new Set();
const acceptedTitles = new Set();
const accept = (caseData) => {
  if (acceptedIds.has(caseData.id) || acceptedTitles.has(caseData.title)) {
    totals.discarded += 1;
    totals.failureReasons.push(`${caseData.id}：重复 id 或标题`);
    return;
  }
  accepted.push(caseData);
  acceptedIds.add(caseData.id);
  acceptedTitles.add(caseData.title);
  totals.accepted += 1;
};

// 模拟生成器/验证器：只用于测试安全流程，绝不代表真实在线审核。
function buildSimulatedCase(baseCase, failMode) {
  const clone = JSON.parse(JSON.stringify(baseCase));
  clone.id = `${baseCase.id}-sim`;
  clone.title = `${baseCase.title}（模拟）`;
  if (failMode === "distribution") {
    for (const step of clone.steps) delete step.isFlawed;
    const targetStep = clone.steps[2];
    targetStep.isFlawed = true;
    clone.flawedStepId = targetStep.id;
  }
  return clone;
}

function createSimulatedCalls({ baseCase, index, failMode }) {
  const caseData = buildSimulatedCase(baseCase, failMode);
  // 仅让首题产生请求条件不匹配，用于验证“丢弃→重试→降级”及不写盘。
  if (index === 0 && failMode === "mismatch-subject") caseData.subject = "不匹配学科";
  if (index === 0 && failMode === "mismatch-fallacy") {
    caseData.fallacyType = caseData.fallacyType === "ignorance" ? "sampling-bias" : "ignorance";
  }
  if (index === 0 && failMode === "mismatch-difficulty") {
    caseData.difficulty = caseData.difficulty === "困难" ? "简单" : "困难";
  }
  return {
    generatorModel: "simulated-generator",
    verifierModel: "simulated-verifier",
    generateCall: async () => {
      if (failMode === "generate") throw new Error("模拟生成服务失败");
      return JSON.stringify(caseData);
    },
    verifyCall: async () => {
      if (failMode === "verify") throw new Error("模拟验证服务失败");
      if (failMode === "verify-one" && index === 0) {
        const wrong = caseData.steps.find((step) => step.id !== caseData.flawedStepId);
        return JSON.stringify({ flawedStepId: wrong.id, fallacyType: caseData.fallacyType });
      }
      return JSON.stringify({ flawedStepId: caseData.flawedStepId, fallacyType: caseData.fallacyType });
    },
  };
}

function buildOnlineRecord(cases, evidenceById) {
  const reviews = cases.map((caseData) => {
    const evidence = evidenceById.get(caseData.id) ?? null;
    const stepIndex = caseData.steps.findIndex((step) => step.id === caseData.flawedStepId) + 1;
    const currentVersionHash = contentHash(caseData);
    const versionMatches = Boolean(evidence) && evidence.contentVersionHash === currentVersionHash;
    const matched = Boolean(evidence) &&
      versionMatches &&
      evidence.verdict.flawedStepId === caseData.flawedStepId &&
      evidence.verdict.fallacyType === caseData.fallacyType;
    return {
      caseId: caseData.id,
      contentHash: currentVersionHash,
      originalAnnotation: {
        flawedStepId: caseData.flawedStepId,
        flawedStepIndex: stepIndex,
        fallacyType: caseData.fallacyType,
      },
      structuralCheck: { passed: true, source: "derived-from-annotation" },
      blindAudit: {
        // 模拟结果标记为 simulated，绝不写成 matched 审核证据。
        status: matched ? (simulate ? "simulated" : "matched") : "disagreed",
        verdict: evidence?.verdict ?? null,
        reason: "",
        chunkNo: null,
        hashMatchesCurrentContent: matched,
        agreedWithAnnotation: matched,
        failureReasons: matched ? [] : ["独立验证结论与生成标注不一致，或缺少可复现的送审证据"],
        adjudication: matched ? null : { decision: "pending", note: "需重新生成或人工裁定" },
      },
      evidence: evidence
        ? {
            inputHash: evidence.inputHash,
            inputHashAlgorithm: evidence.inputHashAlgorithm,
            method: evidence.method,
            generatorModel: evidence.generatorModel,
            verifierModel: evidence.verifierModel,
            verifiedAt: evidence.verifiedAt,
            attempts: evidence.attempts,
          }
        : null,
    };
  });
  const reviewMap = new Map(reviews.map((review) => [review.caseId, review]));
  const derived = deriveVerificationStatus(reviewMap, cases, fallacyIds);
  return {
    schemaVersion: "2.2",
    updatedAt: new Date().toISOString(),
    provenance: {
      simulated: simulate,
      source: "scripts/generate-practice.mjs",
      note: simulate
        ? "模拟生成与模拟验证，仅用于安全流程测试；不得作为真实在线审核证据。"
        : "在线生成与独立验证调用的证据记录。",
    },
    method: {
      structuralCheck: {
        performed: true,
        source: "derived-from-annotation",
        note: "由题库标注派生，仅校验结构一致性，不是独立审核。",
      },
      onlineVerification: {
        performed: reviews.length > 0,
        method: simulate ? "simulated-verifier" : "independent-model-call",
        reviewer: simulate ? "simulated-verifier（非真实审核）" : "independent-verifier-model",
        inputHashAlgorithm: "sha256(verifier-public-payload)",
        note: simulate
          ? "模拟验证结果，仅用于流程测试，不得作为真实在线审核证据。"
          : "每条题目由独立验证调用审题，记录送审输入哈希、verdict、模型、方法与时间。",
      },
    },
    verificationStatus: simulate ? "simulated-draft" : derived,
    summary: {
      total: cases.length,
      structuralCheckPassed: cases.length,
      verified: reviews.filter((review) => review.evidence).length,
      agreed: reviews.filter((review) => review.blindAudit.agreedWithAnnotation).length,
      hashMismatches: reviews.filter((review) => review.evidence && !review.blindAudit.hashMatchesCurrentContent).length,
      simulated: simulate,
    },
    reviews,
  };
}

let offlineSnapshot = null;
let reviewMap = new Map();
let onlineRecord = null;
let onlineEvidence = new Map();
let onlineModels = null;
let derivedStatus = "structural-only";
let onlineDraftMode = false;

if (reviewPath) {
  offlineSnapshot = JSON.parse(fs.readFileSync(path.resolve(reviewPath), "utf8"));
  reviewMap = new Map((offlineSnapshot.reviews ?? []).map((item) => [item.caseId, item]));
  for (const candidate of localCases.slice(0, target)) {
    totals.generated += 1;
    const structureErrors = validatePracticeCase(candidate, fallacyIds);
    if (structureErrors.length) {
      totals.discarded += 1;
      totals.failureReasons.push(`${candidate.id}：结构失败：${structureErrors.slice(0, 3).join("；")}`);
      continue;
    }
    const audit = auditReviewStatus(reviewMap.get(candidate.id), candidate, fallacyIds);
    if (audit.errors.length) {
      totals.discarded += 1;
      totals.failureReasons.push(`${candidate.id}：审核失败：${audit.errors.slice(0, 3).join("；")}`);
      continue;
    }
    if (!audit.audited || !audit.agreed) {
      totals.discarded += 1;
      totals.failureReasons.push(`${candidate.id}：缺少与当前内容匹配且一致的独立验证证据（audited=${audit.audited}, agreed=${audit.agreed}）`);
      continue;
    }
    accept(candidate);
  }
} else {
  let existingCases = [];
  if (fs.existsSync(outputPath)) {
    existingCases = JSON.parse(fs.readFileSync(outputPath, "utf8")).cases ?? [];
  }
  let liveCalls = null;
  if (!simulate) {
    try {
      liveCalls = createModelCalls();
      onlineModels = { generator: liveCalls.generatorModel, verifier: liveCalls.verifierModel };
    } catch (error) {
      console.error(`在线生成不可用：${error.message}。未写入任何文件，正式题库/报告/记录均未受影响。`);
      process.exit(1);
    }
  } else {
    onlineModels = { generator: "simulated-generator", verifier: "simulated-verifier" };
  }
  for (let index = 0; index < practiceBlueprints.slice(0, target).length; index += 1) {
    const blueprint = practiceBlueprints[index];
    const request = {
      fallacyType: blueprint.fallacyType,
      subject: blueprint.subject,
      difficulty: blueprint.difficulty,
    };
    const calls = simulate
      ? createSimulatedCalls({ baseCase: localCases[index], index, failMode: simulateFail })
      : liveCalls;
    const result = await generateAndVerifyCase(request, {
      ...calls,
      fallacyIds,
      staticCases: existingCases.length ? existingCases : localCases,
      generatorModel: calls.generatorModel ?? null,
      verifierModel: calls.verifierModel ?? null,
      verificationMethod: simulate ? "simulated-verifier" : "independent-model-call",
    });
    totals.generated += result.report.generated;
    totals.discarded += result.report.discarded;
    totals.retries += result.report.retries;
    totals.failureReasons.push(...result.report.failureReasons.map((reason) => `${blueprint.id}：${reason}`));
    if (result.status === "generated" && result.verification) {
      onlineEvidence.set(result.caseData.id, result.verification);
      accept(result.caseData);
    } else {
      totals.failureReasons.push(`${blueprint.id}：在线生成未通过，降级项不计入新生成题库`);
    }
  }
}

if (accepted.length < target) {
  console.error(`仅 ${accepted.length}/${target} 条通过结构与独立验证，未写出任何题库/报告/验证记录。`);
  console.error(JSON.stringify(totals, null, 2));
  process.exit(1);
}

const acceptedCases = accepted.slice(0, target);
const distributionErrors = validateFlawedDistribution(acceptedCases);
if (distributionErrors.length) {
  console.error(`题库错误步骤位置分布不合格：${distributionErrors.join("；")}。未写出任何文件。`);
  console.error(JSON.stringify(totals, null, 2));
  process.exit(1);
}

let auditedCount = 0;
let agreedCount = 0;
if (reviewPath) {
  for (const caseData of acceptedCases) {
    const audit = auditReviewStatus(reviewMap.get(caseData.id), caseData, fallacyIds);
    if (audit.audited) auditedCount += 1;
    if (audit.agreed) agreedCount += 1;
  }
  derivedStatus = deriveVerificationStatus(reviewMap, acceptedCases, fallacyIds);
} else {
  onlineRecord = buildOnlineRecord(acceptedCases, onlineEvidence);
  const onlineReviewMap = new Map(onlineRecord.reviews.map((review) => [review.caseId, review]));
  for (const caseData of acceptedCases) {
    const audit = auditReviewStatus(onlineReviewMap.get(caseData.id), caseData, fallacyIds);
    if (audit.audited) auditedCount += 1;
    if (audit.agreed) agreedCount += 1;
  }
  derivedStatus = onlineRecord.verificationStatus === "simulated-draft"
    ? "simulated-draft"
    : deriveVerificationStatus(onlineReviewMap, acceptedCases, fallacyIds);
}

const reportStatus = simulate ? "simulated-draft" : derivedStatus;
totals.verification = {
  status: reportStatus,
  provenance: {
    simulated: simulate,
    mode: reviewPath ? "offline-review" : commit ? "official" : "draft",
  },
  structuralCheck: {
    performed: true,
    passed: acceptedCases.length,
    source: "derived-from-annotation",
    note: "由题库标注派生，仅校验结构一致性，不是独立审核。",
  },
  independentBlindAudit: !simulate && reviewPath
    ? {
        performed: auditedCount > 0,
        auditedCount,
        agreedCount,
        disagreementCount: auditedCount - agreedCount,
        unauditedCount: acceptedCases.length - auditedCount,
        evidenceMatchesCurrentContent: agreedCount === acceptedCases.length,
        method: offlineSnapshot?.method?.blindAudit?.reviewer ?? "unknown",
        record: reviewPath,
      }
    : !simulate && !reviewPath && derivedStatus === "independently-audited"
      ? {
          performed: true,
          auditedCount,
          agreedCount,
          disagreementCount: 0,
          unauditedCount: acceptedCases.length - auditedCount,
          evidenceMatchesCurrentContent: true,
          method: "independent-model-call",
          record: path.relative(workspace, recordPath),
          models: onlineModels,
        }
      : null,
  simulatedDraft: simulate
    ? {
        performed: true,
        verifiedCount: acceptedCases.length,
        note: "模拟生成与模拟验证，仅用于安全流程测试；不得作为真实在线审核证据，也不得覆盖正式题库/报告/记录。",
      }
    : null,
};

const payload = {
  version: "1.0",
  updatedAt: new Date().toISOString().slice(0, 10),
  disclaimer: "本题库全部为虚构练习案例。人物、机构、数据与实验均为虚构，不属于史实展品。",
  cases: acceptedCases,
};

const notes = [
  "只有同时通过结构一致性检查、且存在与当前题目内容哈希匹配并结论一致的独立验证证据的条目，才被写入题库。",
  "结构一致性检查由脚本按题库标注派生，不是独立审核；报告审核状态必须与验证记录一致，不得误报。",
  "错误步骤必须分布在多个位置，写盘前执行题库级位置分布校验，避免全部集中在同一步。",
  "脚本与报告不记录 API key、模型原始异常堆栈或请求密钥。",
];
if (simulate) {
  notes.push("本次为模拟生成与模拟验证（provenance.simulated=true），仅写入 *.draft.json 草稿，绝不作为真实在线审核证据，也不覆盖正式题库/报告/验证记录。");
} else if (!reviewPath && commit) {
  notes.push("本次为在线生成提交：每条题目由独立验证调用审题，送审输入哈希与 verdict 记录于 scripts/practice-verifications.json。");
} else if (!reviewPath) {
  notes.push("本次在线生成默认只写草稿（未加 --commit），正式题库/报告/验证记录均未被覆盖。");
}

const report = {
  version: "1.0",
  createdAt: new Date().toISOString(),
  requested: target,
  retained: payload.cases.length,
  ...totals,
  diversity: {
    uniqueTitles: new Set(payload.cases.map((item) => item.title)).size,
    uniqueBackgrounds: new Set(payload.cases.map((item) => item.background)).size,
    uniqueFlawedSteps: new Set(payload.cases.map((item) => item.steps.find((step) => step.isFlawed)?.text)).size,
    fallacyTypes: new Set(payload.cases.map((item) => item.fallacyType)).size,
    subjects: new Set(payload.cases.map((item) => item.subject)).size,
    flawedStepPositions: flawedStepPositions(payload.cases).reduce((acc, position) => {
      acc[position] = (acc[position] ?? 0) + 1;
      return acc;
    }, {}),
  },
  notes,
};

let bankPath = outputPath;
let finalReportPath = reportPath;
let finalRecordPath = recordPath;
if (!reviewPath && !commit) {
  onlineDraftMode = true;
  bankPath = path.join(draftDir, "practice-cases.draft.json");
  finalReportPath = path.join(draftDir, "practice-generation-report.draft.json");
  finalRecordPath = path.join(draftDir, "practice-verifications.draft.json");
  payload.provenance = {
    simulated: simulate,
    mode: "draft",
    note: simulate
      ? "模拟草稿，仅用于流程测试，不得作为题库或审核证据发布。"
      : "在线生成草稿，未经 --commit 提交，不得作为正式题库发布。",
  };
}

const writes = [
  { path: bankPath, content: JSON.stringify(payload, null, 2) + "\n" },
  { path: finalReportPath, content: JSON.stringify(report, null, 2) + "\n" },
];
if (onlineRecord) {
  writes.push({ path: finalRecordPath, content: JSON.stringify(onlineRecord, null, 2) + "\n" });
}

try {
  atomicWriteMany(writes);
} catch (error) {
  console.error(`写入失败，已回滚，正式产物未受影响：${error.message}`);
  process.exit(1);
}

if (onlineDraftMode) {
  console.log(`已写出 ${payload.cases.length} 条草稿（${simulate ? "模拟验证" : "在线生成"}），未覆盖正式产物。`);
  console.log(`草稿题库：${bankPath}`);
  console.log(`草稿报告：${finalReportPath}`);
  if (onlineRecord) console.log(`草稿验证记录：${finalRecordPath}`);
  if (simulate) console.log("注意：模拟结果不得作为真实在线审核证据，正式题库/报告/记录保持不变。");
} else {
  console.log(`已保留 ${payload.cases.length} 条通过双重检查的案例。`);
  console.log(`生成 ${totals.generated}，丢弃 ${totals.discarded}，额外重试 ${totals.retries}。`);
  console.log(`题库：${bankPath}`);
  console.log(`报告：${finalReportPath}`);
  if (onlineRecord) console.log(`验证记录：${finalRecordPath}`);
}
