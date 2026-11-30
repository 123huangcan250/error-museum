// 在线批量生成安全流程回归：全部在临时目录运行，绝不触碰正式题库/报告/验证记录。
// 覆盖：成功、失败、部分失败、题库级分布失败、模拟禁止提交、无密钥保护、报告一致性。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  contentHash,
  deriveVerificationStatus,
  auditReviewStatus,
  FALLACY_IDS,
} from "./lib/practice-schema.mjs";
import { generateAndVerifyCase } from "./lib/practice-generator.mjs";
import { practiceBlueprints, buildPracticeCase } from "./practice-blueprints.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(HERE, "..");
const SCRIPT = path.join(HERE, "generate-practice.mjs");
const REAL_BANK = path.join(PROJECT_ROOT, "src", "data", "practice-cases.json");
const REAL_REPORT = path.join(PROJECT_ROOT, "src", "data", "practice-generation-report.json");
const REAL_RECORD = path.join(PROJECT_ROOT, "scripts", "practice-verifications.json");

const results = [];
const fail = [];
const check = (name, cond, detail = "") => {
  results.push({ name, pass: Boolean(cond), detail });
  if (!cond) fail.push(`${name}${detail ? " — " + detail : ""}`);
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
};

const fileHash = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");

function makeWorkspace(label) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), `online-gen-${label}-`));
  fs.mkdirSync(path.join(ws, "src", "data"), { recursive: true });
  fs.mkdirSync(path.join(ws, "scripts"), { recursive: true });
  fs.copyFileSync(REAL_BANK, path.join(ws, "src", "data", "practice-cases.json"));
  fs.copyFileSync(REAL_REPORT, path.join(ws, "src", "data", "practice-generation-report.json"));
  fs.copyFileSync(REAL_RECORD, path.join(ws, "scripts", "practice-verifications.json"));
  return ws;
}

const officialHashes = (ws) => ({
  bank: fileHash(path.join(ws, "src", "data", "practice-cases.json")),
  report: fileHash(path.join(ws, "src", "data", "practice-generation-report.json")),
  record: fileHash(path.join(ws, "scripts", "practice-verifications.json")),
});

function run(ws, extraArgs, envOverride = {}) {
  return spawnSync(process.execPath, [SCRIPT, "--workspace", ws, ...extraArgs], {
    cwd: PROJECT_ROOT,
    encoding: "utf8",
    env: { ...process.env, OPENAI_API_KEY: "", ...envOverride },
  });
}

const draftPaths = (ws) => ({
  bank: path.join(ws, "scripts", "drafts", "practice-cases.draft.json"),
  report: path.join(ws, "scripts", "drafts", "practice-generation-report.draft.json"),
  record: path.join(ws, "scripts", "drafts", "practice-verifications.draft.json"),
});

function assertNoDraftBank(ws, label) {
  const p = draftPaths(ws).bank;
  check(`${label}: 未写出草稿题库`, !fs.existsSync(p), p);
}

// ── 场景 1：模拟成功 → 只写草稿，正式产物不变，产物彼此一致 ──
{
  const ws = makeWorkspace("success");
  const before = officialHashes(ws);
  const res = run(ws, ["--simulate", "--count", "40"]);
  check("success: 退出码 0", res.status === 0, res.stderr?.slice(-300));
  const after = officialHashes(ws);
  check("success: 正式题库未变", before.bank === after.bank);
  check("success: 正式报告未变", before.report === after.report);
  check("success: 正式验证记录未变", before.record === after.record);

  const paths = draftPaths(ws);
  check("success: 草稿题库存在", fs.existsSync(paths.bank));
  check("success: 草稿报告存在", fs.existsSync(paths.report));
  check("success: 草稿记录存在", fs.existsSync(paths.record));

  if (fs.existsSync(paths.bank) && fs.existsSync(paths.record) && fs.existsSync(paths.report)) {
    const bank = JSON.parse(fs.readFileSync(paths.bank, "utf8"));
    const report = JSON.parse(fs.readFileSync(paths.report, "utf8"));
    const record = JSON.parse(fs.readFileSync(paths.record, "utf8"));
    const caseById = new Map(bank.cases.map((c) => [c.id, c]));

    check("success: 草稿 40 题", bank.cases.length === 40, String(bank.cases.length));
    check("success: 草稿标记为 draft", bank.provenance?.mode === "draft");
    check("success: 草稿标记 simulated", bank.provenance?.simulated === true);
    check("success: 记录标记 simulated", record.provenance?.simulated === true);
    check("success: 记录状态为 simulated-draft", record.verificationStatus === "simulated-draft", record.verificationStatus);
    check("success: 报告状态为 simulated-draft", report.verification?.status === "simulated-draft", report.verification?.status);

    // 关联产物一致：题数、哈希、verdict
    check("success: 题数一致", report.retained === 40 && record.reviews.length === 40 && caseById.size === 40);
    let hashOk = true;
    let verdictOk = true;
    let evidenceOk = true;
    for (const review of record.reviews) {
      const caseData = caseById.get(review.caseId);
      if (!caseData) { hashOk = false; continue; }
      if (review.contentHash !== contentHash(caseData)) hashOk = false;
      if (review.blindAudit.verdict.flawedStepId !== caseData.flawedStepId) verdictOk = false;
      if (review.blindAudit.verdict.fallacyType !== caseData.fallacyType) verdictOk = false;
      const ev = review.evidence;
      if (!ev || !/^[a-f0-9]{64}$/.test(ev.inputHash) || ev.inputHashAlgorithm !== "sha256(verifier-public-payload)") evidenceOk = false;
      if (!ev || ev.method !== "simulated-verifier" || !Number.isFinite(Date.parse(ev.verifiedAt))) evidenceOk = false;
      if (!ev || ev.generatorModel !== "simulated-generator" || ev.verifierModel !== "simulated-verifier") evidenceOk = false;
    }
    check("success: 每题 contentHash 与草稿题一致", hashOk);
    check("success: 每题 verdict 与标注一致", verdictOk);
    check("success: 每题保留输入哈希/方法/时间/模型", evidenceOk);

    // 模拟结果绝不能被当成已审核
    const reviewMap = new Map(record.reviews.map((r) => [r.caseId, r]));
    const derived = deriveVerificationStatus(reviewMap, bank.cases, new Set(FALLACY_IDS));
    check("success: 模拟记录派生状态不是 independently-audited", derived !== "independently-audited", derived);
    const oneAudit = auditReviewStatus(record.reviews[0], bank.cases[0], new Set(FALLACY_IDS));
    check("success: 单题模拟记录不被判已审核", oneAudit.audited === false);
    check("success: 报告声明 simulatedDraft", report.verification?.simulatedDraft?.verifiedCount === 40);
    check("success: 报告计数与记录一致", report.verification.simulatedDraft.verifiedCount === record.summary.verified);

    // 不泄露密钥
    const raw = `${fs.readFileSync(paths.bank, "utf8")}${fs.readFileSync(paths.report, "utf8")}${fs.readFileSync(paths.record, "utf8")}`;
    check("success: 产物不含密钥样式", !/sk-[A-Za-z0-9]|api[_-]?key/i.test(raw));

    // 无临时/备份残留
    const leftovers = fs.readdirSync(path.dirname(paths.bank)).filter((n) => /\.(tmp|bak)-/.test(n));
    check("success: 无临时/备份残留", leftovers.length === 0, leftovers.join(","));

    // 原有正式记录与正式题库仍互相一致（未被破坏成失配）
    const officialBank = JSON.parse(fs.readFileSync(path.join(ws, "src", "data", "practice-cases.json"), "utf8"));
    const officialRecord = JSON.parse(fs.readFileSync(path.join(ws, "scripts", "practice-verifications.json"), "utf8"));
    const officialMap = new Map(officialRecord.reviews.map((r) => [r.caseId, r]));
    const officialAudited = officialBank.cases.filter((c) => auditReviewStatus(officialMap.get(c.id), c, new Set(FALLACY_IDS)).audited).length;
    check("success: 原有正式证据链仍一致 40/40", officialAudited === 40, `${officialAudited}/40`);
  }
  fs.rmSync(ws, { recursive: true, force: true });
}

// ── 场景 2：生成全失败 → 不写任何产物，正式产物不变 ──
{
  const ws = makeWorkspace("fail-generate");
  const before = officialHashes(ws);
  const res = run(ws, ["--simulate", "--count", "40", "--simulate-fail", "generate"]);
  check("fail-generate: 退出码非 0", res.status !== 0, String(res.status));
  check("fail-generate: 提示未写出", /未写出/.test(`${res.stdout}${res.stderr}`));
  assertNoDraftBank(ws, "fail-generate");
  const after = officialHashes(ws);
  check("fail-generate: 三项正式产物均未变", before.bank === after.bank && before.report === after.report && before.record === after.record);
  fs.rmSync(ws, { recursive: true, force: true });
}

// ── 场景 3：部分失败（首题验证不一致）→ 39/40，不写任何产物 ──
{
  const ws = makeWorkspace("fail-partial");
  const before = officialHashes(ws);
  const res = run(ws, ["--simulate", "--count", "40", "--simulate-fail", "verify-one"]);
  check("fail-partial: 退出码非 0", res.status !== 0, String(res.status));
  check("fail-partial: 提示仅 39/40", /39\/40/.test(`${res.stdout}${res.stderr}`), `${res.stdout}${res.stderr}`.split("\n")[0]);
  assertNoDraftBank(ws, "fail-partial");
  const after = officialHashes(ws);
  check("fail-partial: 三项正式产物均未变", before.bank === after.bank && before.report === after.report && before.record === after.record);
  fs.rmSync(ws, { recursive: true, force: true });
}

// ── 场景 4：题库级分布失败 → 不写任何产物 ──
{
  const ws = makeWorkspace("fail-distribution");
  const before = officialHashes(ws);
  const res = run(ws, ["--simulate", "--count", "40", "--simulate-fail", "distribution"]);
  check("fail-distribution: 退出码非 0", res.status !== 0, String(res.status));
  check("fail-distribution: 提示分布不合格", /分布不合格/.test(`${res.stdout}${res.stderr}`));
  assertNoDraftBank(ws, "fail-distribution");
  const after = officialHashes(ws);
  check("fail-distribution: 三项正式产物均未变", before.bank === after.bank && before.report === after.report && before.record === after.record);
  fs.rmSync(ws, { recursive: true, force: true });
}

// ── 场景 5：模拟模式禁止提交正式产物 ──
{
  const ws = makeWorkspace("simulate-commit");
  const before = officialHashes(ws);
  const res = run(ws, ["--simulate", "--count", "40", "--commit"]);
  check("simulate-commit: 退出码非 0", res.status !== 0, String(res.status));
  check("simulate-commit: 明确拒绝", /拒绝执行|不得覆盖/.test(`${res.stdout}${res.stderr}`));
  assertNoDraftBank(ws, "simulate-commit");
  const after = officialHashes(ws);
  check("simulate-commit: 三项正式产物均未变", before.bank === after.bank && before.report === after.report && before.record === after.record);
  fs.rmSync(ws, { recursive: true, force: true });
}

// ── 场景 6：真实在线模式无密钥 → 安全失败，不覆盖正式产物 ──
{
  const ws = makeWorkspace("no-key");
  const before = officialHashes(ws);
  const res = run(ws, ["--count", "40", "--commit"]);
  check("no-key: 退出码非 0", res.status !== 0, String(res.status));
  check("no-key: 提示在线生成不可用", /在线生成不可用|OPENAI_API_KEY/.test(`${res.stdout}${res.stderr}`));
  const after = officialHashes(ws);
  check("no-key: 三项正式产物均未变", before.bank === after.bank && before.report === after.report && before.record === after.record);
  fs.rmSync(ws, { recursive: true, force: true });
}

// ── 场景 7：写入阶段失败 → 原子回滚，正式产物不变，无临时残留 ──
{
  const ws = makeWorkspace("write-fail");
  const before = officialHashes(ws);
  const res = run(ws, ["--simulate", "--count", "40"], { GENERATION_TEST_FORCE_WRITE_FAILURE: "1" });
  check("write-fail: 退出码非 0", res.status !== 0, String(res.status));
  check("write-fail: 提示已回滚", /回滚/.test(`${res.stdout}${res.stderr}`));
  assertNoDraftBank(ws, "write-fail");
  const after = officialHashes(ws);
  check("write-fail: 三项正式产物均未变", before.bank === after.bank && before.report === after.report && before.record === after.record);
  const draftDirPath = path.join(ws, "scripts", "drafts");
  const leftovers = fs.existsSync(draftDirPath) ? fs.readdirSync(draftDirPath).filter((n) => /\.(tmp|bak)-/.test(n)) : [];
  check("write-fail: 无临时/备份残留", leftovers.length === 0, leftovers.join(","));
  fs.rmSync(ws, { recursive: true, force: true });
}

// ── 场景 8：候选与请求条件不一致 → 丢弃、按既定次数重试、降级，且不消耗验证调用 ──
{
  const candidate = buildPracticeCase(practiceBlueprints[0]);
  const request = {
    fallacyType: candidate.fallacyType,
    subject: candidate.subject,
    difficulty: candidate.difficulty,
  };
  const fallacyIds = new Set(FALLACY_IDS);
  const variants = [
    ["fallacyType", FALLACY_IDS.find((id) => id !== candidate.fallacyType)],
    ["subject", `${candidate.subject}（不匹配）`],
    ["difficulty", candidate.difficulty === "困难" ? "简单" : "困难"],
  ];
  for (const [field, value] of variants) {
    const mutated = JSON.parse(JSON.stringify(candidate));
    mutated[field] = value;
    let verifyCalls = 0;
    const result = await generateAndVerifyCase(request, {
      fallacyIds,
      generateCall: async () => JSON.stringify(mutated),
      verifyCall: async () => {
        verifyCalls += 1;
        return JSON.stringify({ flawedStepId: candidate.flawedStepId, fallacyType: candidate.fallacyType });
      },
      staticCases: [candidate],
    });
    check(`mismatch-${field}: 降级而非接收`, result.status === "fallback", result.status);
    check(`mismatch-${field}: 未调用独立验证`, verifyCalls === 0, String(verifyCalls));
    check(`mismatch-${field}: 已按既定次数重试`, result.report.generated === 3 && result.report.retries === 2, JSON.stringify(result.report));
    check(`mismatch-${field}: 标注请求条件不匹配`, result.report.failureReasons.some((reason) => reason.includes("请求条件不匹配")));
  }
  // 对照：三项完全一致才接收，并保留验证输入哈希
  let verifyCalls = 0;
  const accepted = await generateAndVerifyCase(request, {
    fallacyIds,
    generateCall: async () => JSON.stringify(candidate),
    verifyCall: async () => {
      verifyCalls += 1;
      return JSON.stringify({ flawedStepId: candidate.flawedStepId, fallacyType: candidate.fallacyType });
    },
    staticCases: [candidate],
  });
  check("mismatch-control: 完全匹配被接收", accepted.status === "generated", accepted.status);
  check("mismatch-control: 仅调用一次独立验证", verifyCalls === 1, String(verifyCalls));
  check("mismatch-control: 保留验证输入哈希", /^[a-f0-9]{64}$/.test(accepted.verification?.inputHash ?? ""));
}

// ── 场景 9：CLI 模拟首题学科不匹配 → 39/40，不写任何产物 ──
{
  const ws = makeWorkspace("mismatch-subject");
  const before = officialHashes(ws);
  const res = run(ws, ["--simulate", "--count", "40", "--simulate-fail", "mismatch-subject"]);
  const output = `${res.stdout}${res.stderr}`;
  check("mismatch-subject: 退出码非 0", res.status !== 0, String(res.status));
  check("mismatch-subject: 仅 39/40 通过", /39\/40/.test(output), output.split("\n")[0]);
  check("mismatch-subject: 原因含请求条件不匹配", /请求条件不匹配/.test(output));
  assertNoDraftBank(ws, "mismatch-subject");
  const after = officialHashes(ws);
  check("mismatch-subject: 三项正式产物均未变", before.bank === after.bank && before.report === after.report && before.record === after.record);
  fs.rmSync(ws, { recursive: true, force: true });
}

// ── 汇总 ──
console.log(`\n在线生成回归：${results.length - fail.length}/${results.length} 通过`);
if (fail.length) {
  for (const item of fail) console.log(`  FAIL: ${item}`);
  process.exit(1);
}
