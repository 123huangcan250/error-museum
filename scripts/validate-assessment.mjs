import fs from "node:fs";
import path from "node:path";
import { decodeScoreCode, encodeScoreCode } from "../src/lib/score-code.ts";

const root = process.cwd();
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));

const config = readJson("src/data/assessment.json");
const historyCases = readJson("src/data/cases.json").cases ?? [];
const practiceCases = readJson("src/data/practice-cases.json").cases ?? [];
const fallacies = readJson("src/data/fallacies.json").fallacies ?? [];

const allCases = [...historyCases, ...practiceCases];
const caseById = new Map(allCases.map((item) => [item.id, item]));
const fallacyIds = new Set(fallacies.map((item) => item.id));
const validDifficulties = new Set(["简单", "中等", "较难", "困难"]);
const errors = [];
let checks = 0;

function check(condition, message) {
  checks += 1;
  if (!condition) errors.push(message);
}

function validateCase(caseData, label) {
  if (!caseData) return;
  check(caseData.type === "history" || caseData.type === "fiction", `${label} 的 type 非法`);
  check(validDifficulties.has(caseData.difficulty), `${label} 的难度非法：${caseData.difficulty}`);
  check(fallacyIds.has(caseData.fallacyType), `${label} 的谬误类型不在清单中：${caseData.fallacyType}`);
  const flawed = (caseData.steps ?? []).filter((step) => step.isFlawed === true);
  check(flawed.length === 1, `${label} 应恰有 1 个标错步骤，实际 ${flawed.length}`);
  check(flawed[0]?.id === caseData.flawedStepId, `${label} 的 flawedStepId 与唯一标错步骤不一致`);
  check(Array.isArray(caseData.steps) && caseData.steps.length >= 2, `${label} 的推理链过短`);
  check(Array.isArray(caseData.evidence) && caseData.evidence.length >= 1, `${label} 缺少证据卡`);
}

check(config && typeof config === "object", "assessment.json 必须是对象");
check(Number.isInteger(config.version) && config.version >= 1 && config.version <= 35, "题目集版本必须为 1–35 的整数");
check(typeof config.updatedAt === "string" && config.updatedAt.length > 0, "缺少题目集更新日期");

const preIds = Array.isArray(config.pre) ? config.pre : [];
const postIds = Array.isArray(config.post) ? config.post : [];
const practiceIds = Array.isArray(config.practice) ? config.practice : [];

check(preIds.length === 6, `前测必须为 6 题，实际 ${preIds.length}`);
check(postIds.length === 6, `后测必须为 6 题，实际 ${postIds.length}`);
check(practiceIds.length > 0, "练习题不能为空");

const assessmentIds = [...preIds, ...postIds];
check(new Set(assessmentIds).size === assessmentIds.length, "前后测题目存在重复引用");
check(new Set(practiceIds).size === practiceIds.length, "练习题存在重复引用");
const overlap = practiceIds.filter((id) => assessmentIds.includes(id));
check(overlap.length === 0, `练习题与前后测重复：${overlap.join("、")}`);

for (const [phase, ids] of [
  ["前测", preIds],
  ["后测", postIds],
  ["练习", practiceIds],
]) {
  ids.forEach((id, index) => {
    const caseData = caseById.get(id);
    check(Boolean(caseData), `${phase}第 ${index + 1} 题引用了不存在的题目：${id}`);
    validateCase(caseData, `${phase}第 ${index + 1} 题（${id}）`);
  });
}

const pairRows = [];
for (let index = 0; index < Math.min(preIds.length, postIds.length); index += 1) {
  const pre = caseById.get(preIds[index]);
  const post = caseById.get(postIds[index]);
  if (!pre || !post) continue;
  check(pre.fallacyType === post.fallacyType, `第 ${index + 1} 对谬误类型不一致：${pre.fallacyType} / ${post.fallacyType}`);
  check(pre.difficulty === post.difficulty, `第 ${index + 1} 对难度不一致：${pre.difficulty} / ${post.difficulty}`);
  pairRows.push({
    index: index + 1,
    fallacy: pre.fallacyType,
    difficulty: pre.difficulty,
    pre: pre.title,
    post: post.title,
  });
}

const samplePre = { location: 4, type: 3, durationMs: 372500, total: 6 };
const samplePost = { location: 5, type: 6, durationMs: 298000, total: 6 };
const code = encodeScoreCode(samplePre, samplePost, config.version);
const decoded = decodeScoreCode(code);
check(Boolean(decoded), "成绩码应可解码");
check(decoded?.pre.location === samplePre.location && decoded?.pre.type === samplePre.type, "前测解码结果不一致");
check(decoded?.post.location === samplePost.location && decoded?.post.type === samplePost.type, "后测解码结果不一致");
check(decoded?.pre.durationMs === samplePre.durationMs && decoded?.post.durationMs === samplePost.durationMs, "用时解码结果不一致");
check(decoded?.setVersion === config.version, "题目集版本解码结果不一致");
check(decodeScoreCode(code.toLowerCase()) !== null, "成绩码应接受小写输入");
check(encodeScoreCode(samplePre, samplePost, config.version) === code, "同一成绩应生成同一成绩码");
check(/^[A-Z0-9-]+$/.test(code), "成绩码只能包含大写字母、数字和连字符");
check(!/[@\u4e00-\u9fa5]/.test(code), "成绩码不得包含邮箱符号或中文");
check(code.length <= 32, `成绩码过长：${code.length}`);

const [prefix, formatVersion, payload, sum] = code.split("-");
const tamperIndex = 2;
const replacement = payload[tamperIndex] === "0" ? "1" : "0";
const tamperedPayload = `${payload.slice(0, tamperIndex)}${replacement}${payload.slice(tamperIndex + 1)}`;
check(decodeScoreCode(`${prefix}-${formatVersion}-${tamperedPayload}-${sum}`) === null, "篡改载荷应校验失败");
check(decodeScoreCode(`${prefix}-${formatVersion}-${payload}-${sum.slice(0, -1)}${sum.endsWith("0") ? "1" : "0"}`) === null, "篡改校验位应校验失败");
check(decodeScoreCode(code.replace("EM4", "EM5")) === null, "错误前缀应校验失败");

let rejectedInvalid = false;
try {
  encodeScoreCode({ ...samplePre, location: 7 }, samplePost, config.version);
} catch {
  rejectedInvalid = true;
}
check(rejectedInvalid, "定位命中数越界时应拒绝编码");

console.log("=== 《错误博物馆》学习测评题目映射与成绩码校验 ===");
console.log(`题目集版本：v${config.version} · 更新于 ${config.updatedAt}`);
console.log(`前测 ${preIds.length} 题 / 练习 ${practiceIds.length} 题 / 后测 ${postIds.length} 题`);
console.log(`前后测去重后：${new Set(assessmentIds).size} 道；练习题与前后测重复：${overlap.length} 道`);
console.log("配对结构：");
for (const row of pairRows) {
  console.log(`  配对 ${row.index} · ${row.fallacy} · ${row.difficulty}`);
  console.log(`    前测：${row.pre}`);
  console.log(`    后测：${row.post}`);
}
const preHistory = preIds.filter((id) => caseById.get(id)?.type === "history").length;
const postHistory = postIds.filter((id) => caseById.get(id)?.type === "history").length;
console.log(`史实/虚构构成：前测史实 ${preHistory} + 虚构 ${preIds.length - preHistory}；后测史实 ${postHistory} + 虚构 ${postIds.length - postHistory}`);
console.log(`成绩码样例：${code}`);
console.log(`解码回读：前测 ${decoded?.pre.location}/${decoded?.pre.total} 定位、${decoded?.pre.type}/${decoded?.pre.total} 类型；后测 ${decoded?.post.location}/${decoded?.post.total} 定位、${decoded?.post.type}/${decoded?.post.total} 类型`);

if (errors.length > 0) {
  console.error(`\n校验失败：${errors.length} 个错误`);
  for (const message of errors) console.error(`  ✗ ${message}`);
  process.exit(1);
}

console.log(`\n校验通过：${checks} 项检查全部通过。前后测逐题同类型同难度、12 题零重复，练习题独立，成绩码可编码/解码并拒绝篡改。`);
