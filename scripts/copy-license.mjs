import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const source = path.join(root, "ASSET_LICENSES.md");
const targetDir = path.join(root, "dist");
const target = path.join(targetDir, "ASSET_LICENSES.md");

if (!fs.existsSync(source)) {
  console.error("ASSET_LICENSES.md 不存在，构建中止。");
  process.exit(1);
}
if (!fs.existsSync(targetDir)) {
  console.error("dist 不存在，构建中止。");
  process.exit(1);
}

fs.copyFileSync(source, target);
console.log("已复制 ASSET_LICENSES.md 到 dist/，静态部署保留资产来源与许可说明。");
