// 端到端负例回归：验证整条证据链（aggregate → assemble → derive → 报告一致性）
// 在任何失败场景下都绝不会误报“审核通过”。所有场景在临时副本上运行。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runAggregate, runAssemble, readCases, bindVerdicts } from "./lib/audit-pipeline.mjs";
import {
  contentHash,
  deriveVerificationStatus,
  validateReportVerificationConsistency,
  FALLACY_IDS,
} from "./lib/practice-schema.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(HERE, "..");
const SRC_AUDIT = path.join(PROJECT_ROOT, "scripts", "audit");
const SRC_CASES = path.join(PROJECT_ROOT, "src", "data", "practice-cases.json");

const fallacySet = new Set(FALLACY_IDS);
const results = [];

function check(name, cond, detail = "") {
  results.push({ name, pass: Boolean(cond), detail });
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
}

function makeTempRoot(label) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `audit-reg-${label}-`));
  fs.mkdirSync(path.join(root, "src", "data"), { recursive: true });
  fs.mkdirSync(path.join(root, "scripts", "audit"), { recursive: true });
  fs.copyFileSync(SRC_CASES, path.join(root, "src", "data", "practice-cases.json"));
  for (const name of fs.readdirSync(SRC_AUDIT)) {
    fs.copyFileSync(path.join(SRC_AUDIT, name), path.join(root, "scripts", "audit", name));
  }
  return root;
}

const writeJson = (p, value) => fs.writeFileSync(p, JSON.stringify(value, null, 2) + "\n");

// 跑完整链条；返回聚合、官方记录、派生状态、以及“谎称已审核”时被拦截的错误数。
function runChain(root) {
  const agg = runAggregate(root);
  runAssemble(root);
  const record = JSON.parse(fs.readFileSync(path.join(root, "scripts", "practice-verifications.json"), "utf8"));
  const cases = readCases(root);
  const reviewMap = new Map(record.reviews.map((r) => [r.caseId, r]));
  const derived = deriveVerificationStatus(reviewMap, cases, fallacySet);
  const errors = validateReportVerificationConsistency(
    { status: "independently-audited", independentBlindAudit: { evidenceMatchesCurrentContent: true } },
    derived,
    reviewMap,
    cases,
    fallacySet
  );
  return { agg, record, derived, errors };
}

function assertRejectedChain(label, root, targetId) {
  const { agg, record, derived, errors } = runChain(root);
  const aggRow = agg.reviews.find((r) => r.caseId === targetId);
  const recRow = record.reviews.find((r) => r.caseId === targetId);
  check(`${label}: aggregate 判该题未审核`, aggRow && aggRow.audited === false, aggRow?.failureReasons?.join("；"));
  check(`${label}: aggregate 非全部已审核`, agg.auditedCount < agg.total, `${agg.auditedCount}/${agg.total}`);
  check(`${label}: assemble 该题不写 matched`, recRow && recRow.blindAudit.status !== "matched", recRow?.blindAudit?.status);
  check(`${label}: assemble 不把冻结 verdict 当作证据`, recRow && recRow.blindAudit.verdict === null);
  check(`${label}: assemble 记录状态非 independently-audited`, record.verificationStatus !== "independently-audited", record.verificationStatus);
  check(`${label}: derive 不重新认定通过`, derived !== "independently-audited", derived);
  check(`${label}: 报告谎称已审核被拦截`, errors.length > 0, `${errors.length} 条错误`);
  return { agg, record, derived };
}

// ── 场景 0：对照（未改动）→ 允许全部通过 ──
{
  const root = makeTempRoot("control");
  const { record, derived, errors } = runChain(root);
  check("control: 全部 matched 40/40", record.reviews.filter((r) => r.blindAudit.status === "matched").length === 40);
  check("control: derive=independently-audited", derived === "independently-audited", derived);
  check("control: 一致报告不被拦截", errors.length === 0, errors.join("|"));
  fs.rmSync(root, { recursive: true, force: true });
}

// ── 场景 1：仅修改题目公开内容 → 旧 verdict 不得贴新哈希 ──
{
  const root = makeTempRoot("content-change");
  const cases = readCases(root);
  const target = cases[3];
  target.steps[0].text += "（回归测试追加）";
  writeJson(path.join(root, "src", "data", "practice-cases.json"), { cases });
  const { agg } = assertRejectedChain("content-change", root, target.id);
  const row = agg.reviews.find((r) => r.caseId === target.id);
  check("content-change: 冻结输入哈希未被当前哈希覆盖", row.inputContentHash !== contentHash(target) && row.inputContentHash !== null);
  fs.rmSync(root, { recursive: true, force: true });
}

// ── 场景 2：篡改盲审输入（改 chunk question 文本但保留哈希）──
{
  const root = makeTempRoot("input-tamper");
  const chunkPath = path.join(root, "scripts", "audit", "blind-chunk-1.json");
  const chunk = JSON.parse(fs.readFileSync(chunkPath, "utf8"));
  chunk.cases[0].question.steps[0].text += "（篡改）";
  writeJson(chunkPath, chunk);
  const targetId = chunk.cases[0].caseId;
  const { agg } = assertRejectedChain("input-tamper", root, targetId);
  const row = agg.reviews.find((r) => r.caseId === targetId);
  check("input-tamper: 原因含输入哈希不一致", row.failureReasons.some((m) => /重算哈希|篡改/.test(m)), row.failureReasons.join("|"));
  fs.rmSync(root, { recursive: true, force: true });
}

// ── 场景 3：缺失 verdict ──
{
  const root = makeTempRoot("missing-verdict");
  const vPath = path.join(root, "scripts", "audit", "verdict-chunk-1.json");
  const list = JSON.parse(fs.readFileSync(vPath, "utf8"));
  const removed = list.shift();
  writeJson(vPath, list);
  const { agg } = assertRejectedChain("missing-verdict", root, removed.caseId);
  const row = agg.reviews.find((r) => r.caseId === removed.caseId);
  check("missing-verdict: 原因含缺少 verdict", row.failureReasons.some((m) => /缺少 verdict/.test(m)));
  fs.rmSync(root, { recursive: true, force: true });
}

// ── 场景 4：重复 verdict ──
{
  const root = makeTempRoot("duplicate-verdict");
  const vPath = path.join(root, "scripts", "audit", "verdict-chunk-1.json");
  const list = JSON.parse(fs.readFileSync(vPath, "utf8"));
  const targetId = list[0].caseId;
  const dup = JSON.parse(JSON.stringify(list[0]));
  dup.flawedStepIndex = dup.flawedStepIndex === 4 ? 2 : 4; // 重复但结论不同，双重触发
  list.push(dup);
  writeJson(vPath, list);
  const { agg } = assertRejectedChain("duplicate-verdict", root, targetId);
  const row = agg.reviews.find((r) => r.caseId === targetId);
  check("duplicate-verdict: 原因含重复", row.failureReasons.some((m) => /重复/.test(m)), row.failureReasons.join("|"));
  fs.rmSync(root, { recursive: true, force: true });
}

// ── 场景 5：跨分块 verdict ──
{
  const root = makeTempRoot("cross-chunk");
  const p1 = path.join(root, "scripts", "audit", "verdict-chunk-1.json");
  const p2 = path.join(root, "scripts", "audit", "verdict-chunk-2.json");
  const v1 = JSON.parse(fs.readFileSync(p1, "utf8"));
  const v2 = JSON.parse(fs.readFileSync(p2, "utf8"));
  const moved = v1.shift();
  v2.push(moved);
  writeJson(p1, v1);
  writeJson(p2, v2);
  const { agg } = assertRejectedChain("cross-chunk", root, moved.caseId);
  const row = agg.reviews.find((r) => r.caseId === moved.caseId);
  check("cross-chunk: 原因含跨分块", row.failureReasons.some((m) => /跨分块/.test(m)), row.failureReasons.join("|"));
  fs.rmSync(root, { recursive: true, force: true });
}

// ── 场景 6：verdict 内容被修改（旧绑定不得掩盖）──
{
  const root = makeTempRoot("verdict-modified");
  const bindings = JSON.parse(fs.readFileSync(path.join(root, "scripts", "audit", "verdict-bindings.json"), "utf8"));
  const targetId = bindings.bindings[0].caseId;
  const chunkNo = bindings.bindings[0].chunkNo;
  const vPath = path.join(root, "scripts", "audit", `verdict-chunk-${chunkNo}.json`);
  const list = JSON.parse(fs.readFileSync(vPath, "utf8"));
  const verdict = list.find((x) => x.caseId === targetId);
  const originalStep = verdict.flawedStepIndex;
  verdict.flawedStepIndex = originalStep === 4 ? 2 : 4;
  writeJson(vPath, list);

  const { agg } = assertRejectedChain("verdict-modified", root, targetId);
  const row = agg.reviews.find((r) => r.caseId === targetId);
  check("verdict-modified: 原因含绑定不一致", row.failureReasons.some((m) => /冻结绑定不一致/.test(m)), row.failureReasons.join("|"));

  // 旧绑定不得被重新绑定脚本静默覆盖
  let bindThrew = false;
  try {
    bindVerdicts(root, { forceRenew: false });
  } catch {
    bindThrew = true;
  }
  check("verdict-modified: 重新绑定被拒绝", bindThrew);
  fs.rmSync(root, { recursive: true, force: true });
}

// ── 汇总 ──
const failed = results.filter((r) => !r.pass);
console.log(`\n回归结果：${results.length - failed.length}/${results.length} 通过`);
if (failed.length) {
  for (const f of failed) console.log(`  FAIL: ${f.name} — ${f.detail}`);
  process.exit(1);
}
