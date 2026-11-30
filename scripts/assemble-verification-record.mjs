// 组装官方验证记录。review.contentHash 写冻结的送审输入哈希（inputContentHash），不写当前哈希。
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runAssemble } from "./lib/audit-pipeline.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chunkMeta = {
  1: { agentId: "a5acbe2b-8f85-452c-a163-8143b21bebf0" },
  2: { agentId: "e09e5b76-636a-4658-83a9-a3049432c828" },
  3: { agentId: "a0039232-b251-4a83-8675-d05d9366a93a" },
  4: { agentId: "91d9d833-a593-491c-9fa6-f3c4bef37b34" },
  5: { agentId: "76a26420-ceb8-45ea-bb3a-974132810a78" },
};
const r = runAssemble(root, chunkMeta);
console.log(`已写出验证记录：status=${r.status}，盲审 ${r.audited} 题，一致 ${r.agreed}，分歧 ${r.disagreed}，哈希不匹配 ${r.hashMismatch}`);
