// 生成独立盲审输入：仅包含玩家提交前可见的公开字段，计算每道题的内容版本哈希。
// 输出到 scripts/audit/blind-chunk-N.json，每块最多 CHUNK_SIZE 题，供无共享上下文的独立审题 Agent 处理。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { publicContentProjection, contentHash, FALLACY_IDS } from "./lib/practice-schema.mjs";
import fallacyData from "../src/data/fallacies.json" with { type: "json" };

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const practice = JSON.parse(fs.readFileSync(path.join(root, "src/data/practice-cases.json"), "utf8"));
const cases = practice.cases ?? [];
const outDir = path.join(root, "scripts", "audit");
fs.mkdirSync(outDir, { recursive: true });

const vocabulary = fallacyData.fallacies.map((f) => ({ id: f.id, label: f.label }));
const instructions = [
  "你是一名独立审题人。你只看到题目的公开内容（背景、推理步骤、证据卡），看不到答案、错误步骤标记、谬误类型或解析。",
  "对每道题，判断推理链中恰好哪一步存在关键推理错误，并从给定谬误词汇表中选择最匹配的一个谬误类型。",
  "若某一步是正确的数据/事实陈述，不要选它；只选唯一的关键错误步骤。",
  "输出严格 JSON 数组，每个元素：{ caseId, flawedStepIndex (1 起的整数), fallacyType (词汇表 id), reason (一句话) }。",
  "不要输出答案之外的解释，不要修改题目。",
].join("\n");

const CHUNK_SIZE = 8;
const manifest = [];
for (let i = 0; i < cases.length; i += CHUNK_SIZE) {
  const chunkCases = cases.slice(i, i + CHUNK_SIZE);
  const chunkNo = Math.floor(i / CHUNK_SIZE) + 1;
  const payload = {
    chunkNo,
    vocabulary,
    instructions,
    cases: chunkCases.map((c) => {
      const hash = contentHash(c);
      manifest.push({ caseId: c.id, contentHash: hash, originalFlawedStepId: c.flawedStepId, originalFallacyType: c.fallacyType, chunkNo });
      return { caseId: c.id, contentHash: hash, question: publicContentProjection(c) };
    }),
  };
  fs.writeFileSync(path.join(outDir, `blind-chunk-${chunkNo}.json`), JSON.stringify(payload, null, 2) + "\n");
}
fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify({ generatedAt: new Date().toISOString(), total: manifest.length, items: manifest }, null, 2) + "\n");
console.log(`已生成 ${Math.ceil(cases.length / CHUNK_SIZE)} 个盲审分块，共 ${cases.length} 题。`);
console.log(`词汇表：${vocabulary.map((v) => `${v.id}=${v.label}`).join("；")}`);
