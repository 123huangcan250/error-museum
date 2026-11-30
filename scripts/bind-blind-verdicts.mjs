// 冻结 verdict 与送审输入的绑定（inputContentHash + 分块 + 唯一 caseId）。
// 已有绑定时，若题目公开内容已变更则拒绝更新，必须重新盲审。
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bindVerdicts } from "./lib/audit-pipeline.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const forceRenew = process.argv.includes("--force-renew");
const r = bindVerdicts(root, { forceRenew });
console.log(`已冻结绑定：${r.bound} 条 verdict → inputContentHash`);
