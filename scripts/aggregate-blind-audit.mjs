// 汇总盲审：比较当前题目与冻结的 verdict 绑定（inputContentHash），不得用当前哈希覆盖旧证据。
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runAggregate } from "./lib/audit-pipeline.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = runAggregate(root);
console.log(`盲审汇总：共 ${out.total} 题，已审核且一致 ${out.auditedCount} 题`);
console.log(`分歧：${out.disagreements}；哈希不匹配：${out.hashMismatches}；缺 verdict：${out.missingVerdicts}`);
for (const r of out.reviews) {
  if (!r.audited) console.log(`  未审核 ${r.caseId}：${r.failureReasons.join("；")}`);
}
if (out.auditedCount !== out.total) process.exitCode = 1;
