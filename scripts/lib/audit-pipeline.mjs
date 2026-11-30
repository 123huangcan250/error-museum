// 审计流水线：把每条 verdict 与“实际送审输入”绑定，而不是与当前题目绑定。
// 所有函数以 root（项目根）为参数，便于在临时副本上端到端回归。
//
// 关键不变量：
//  - verdict 绑定的是“送审时的题目公开投影哈希”(inputContentHash)，冻结在 verdict-bindings.json。
//  - 汇总时不得用当前题目的哈希覆盖 inputContentHash；只比较 inputContentHash 是否等于当前哈希。
//  - inputContentHash 必须同时等于：manifest.contentHash、chunk 中该 case 的 contentHash、
//    对 chunk.question 重算的哈希（防输入篡改）、当前题目哈希（防内容变更后复用旧结论）。
//  - 任一不满足、verdict 缺失/重复/跨分块，该题都不得标记已审核。
import fs from "node:fs";
import path from "node:path";
import {
  contentHash,
  FALLACY_IDS,
  deriveVerificationStatus,
  validateReportVerificationConsistency,
} from "./practice-schema.mjs";

const CHUNK_COUNT = 5;
const fallacySet = new Set(FALLACY_IDS);

const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const auditDir = (root) => path.join(root, "scripts", "audit");
const casesPath = (root) => path.join(root, "src", "data", "practice-cases.json");

export function readCases(root) {
  return readJson(casesPath(root)).cases ?? [];
}
export function readManifest(root) {
  return readJson(path.join(auditDir(root), "manifest.json"));
}
export function readChunk(root, no) {
  return readJson(path.join(auditDir(root), `blind-chunk-${no}.json`));
}
export function readVerdicts(root, no) {
  return readJson(path.join(auditDir(root), `verdict-chunk-${no}.json`));
}
export function readBindings(root) {
  const p = path.join(auditDir(root), "verdict-bindings.json");
  return fs.existsSync(p) ? readJson(p) : null;
}

// 校验送审输入完整性：manifest ↔ chunk ↔ 对 chunk.question 重算哈希 三者一致。
// 返回 { ok, byCase: Map<caseId, {chunkNo, inputContentHash, entry}>, failures: string[] }
export function validateReviewInputs(root) {
  const manifest = readManifest(root);
  const manifestItems = manifest.items ?? [];
  const failures = [];
  const byCase = new Map();
  const caseFailures = new Map();
  const failCase = (caseId, message) => {
    if (!caseFailures.has(caseId)) caseFailures.set(caseId, []);
    caseFailures.get(caseId).push(message);
    failures.push(message);
  };

  // chunk 级：同一块内 caseId 唯一
  const chunkEntries = new Map();
  for (let no = 1; no <= CHUNK_COUNT; no += 1) {
    const chunk = readChunk(root, no);
    const m = new Map();
    for (const entry of chunk.cases ?? []) {
      if (m.has(entry.caseId)) failCase(entry.caseId, `blind-chunk-${no} 内 caseId 重复：${entry.caseId}`);
      m.set(entry.caseId, entry);
    }
    chunkEntries.set(no, m);
  }

  // manifest 级：caseId 全局唯一，且 chunk 指向正确
  const seenManifest = new Map();
  for (const item of manifestItems) {
    if (seenManifest.has(item.caseId)) failCase(item.caseId, `manifest 内 caseId 重复：${item.caseId}`);
    seenManifest.set(item.caseId, item);
    const entries = chunkEntries.get(item.chunkNo);
    const entry = entries?.get(item.caseId);
    if (!entry) {
      failCase(item.caseId, `manifest 声明 ${item.caseId} 在分块 ${item.chunkNo}，但该分块缺少此 case`);
      continue;
    }
    if (entry.contentHash !== item.contentHash) {
      failCase(item.caseId, `${item.caseId}：manifest 哈希与分块哈希不一致`);
    }
    const recompute = contentHash(entry.question);
    if (recompute !== entry.contentHash) {
      failCase(item.caseId, `${item.caseId}：分块 question 重算哈希与记录哈希不一致（送审输入疑似被篡改）`);
    }
    byCase.set(item.caseId, {
      chunkNo: item.chunkNo,
      inputContentHash: item.contentHash,
      entry,
      valid: !(caseFailures.get(item.caseId)?.length),
      failures: caseFailures.get(item.caseId) ?? [],
    });
  }

  // 每个分块的每个 case 都必须出现在 manifest（无多余/越界）
  for (let no = 1; no <= CHUNK_COUNT; no += 1) {
    for (const entry of chunkEntries.get(no)?.values() ?? []) {
      if (!seenManifest.has(entry.caseId)) failCase(entry.caseId, `blind-chunk-${no} 存在 manifest 未声明的 case：${entry.caseId}`);
    }
  }
  // 最终刷新每题 valid / failures
  for (const [caseId, info] of byCase) {
    info.failures = caseFailures.get(caseId) ?? [];
    info.valid = info.failures.length === 0;
  }
  return { ok: failures.length === 0, byCase, failures, caseFailures };
}

// 校验 verdict 完整性：全局 caseId 唯一、不跨分块、无缺失。失败按题归因。
export function validateVerdicts(root, byCase) {
  const failures = [];
  const caseFailures = new Map();
  const failCase = (caseId, message) => {
    if (!caseFailures.has(caseId)) caseFailures.set(caseId, []);
    caseFailures.get(caseId).push(message);
    failures.push(message);
  };
  const found = new Map(); // caseId -> {chunkNo, verdict, valid, failures}
  for (let no = 1; no <= CHUNK_COUNT; no += 1) {
    const list = readVerdicts(root, no);
    for (const v of list) {
      const input = byCase.get(v.caseId);
      if (!input) {
        failures.push(`verdict-chunk-${no} 出现未送审的 caseId：${v.caseId}`);
        continue;
      }
      if (input.chunkNo !== no) {
        failCase(v.caseId, `${v.caseId} 的 verdict 出现在分块 ${no}，但送审分块是 ${input.chunkNo}（跨分块）`);
      }
      if (found.has(v.caseId)) {
        failCase(v.caseId, `verdict 重复：${v.caseId}（分块 ${found.get(v.caseId).chunkNo} 与 ${no}）`);
      } else {
        found.set(v.caseId, { chunkNo: no, verdict: v });
      }
      if (!Number.isInteger(v.flawedStepIndex) || v.flawedStepIndex < 1) {
        failCase(v.caseId, `${v.caseId}：verdict flawedStepIndex 非法`);
      }
      if (!fallacySet.has(v.fallacyType)) {
        failCase(v.caseId, `${v.caseId}：verdict fallacyType 不在词汇表`);
      }
    }
  }
  for (const caseId of byCase.keys()) {
    if (!found.has(caseId)) failCase(caseId, `缺少 verdict：${caseId}`);
  }
  for (const [caseId, entry] of found) {
    entry.failures = caseFailures.get(caseId) ?? [];
    entry.valid = entry.failures.length === 0;
  }
  return { ok: failures.length === 0, found, failures, caseFailures };
}

// 冻结 verdict 与送审输入的绑定，写入 verdict-bindings.json。
// 若已有绑定文件：校验每题 inputContentHash 仍等于当前 manifest（题目未变）；
// 题目变更则拒绝更新绑定（必须重新盲审），除非 forceRenew。
export function bindVerdicts(root, { forceRenew = false } = {}) {
  const input = validateReviewInputs(root);
  if (!input.ok) throw new Error(`送审输入校验失败：\n${input.failures.join("\n")}`);
  const v = validateVerdicts(root, input.byCase);
  if (!v.ok) throw new Error(`verdict 校验失败：\n${v.failures.join("\n")}`);

  const existing = readBindings(root);
  const bound = [];
  const renewalFailures = [];
  for (const [caseId, info] of input.byCase) {
    const verdict = v.found.get(caseId)?.verdict;
    const prev = existing?.bindings?.find((b) => b.caseId === caseId) ?? null;
    if (prev && !forceRenew && prev.inputContentHash !== info.inputContentHash) {
      renewalFailures.push(`${caseId}：题目内容已变更（绑定哈希 ${prev.inputContentHash.slice(0, 12)} → 当前 ${info.inputContentHash.slice(0, 12)}），必须重新盲审后才能更新绑定`);
    }
    // 旧绑定不得掩盖 verdict 修改：verdict 结论或分块一旦变化，必须重新盲审。
    if (prev && !forceRenew && (
      prev.flawedStepIndex !== verdict.flawedStepIndex ||
      prev.fallacyType !== verdict.fallacyType ||
      prev.chunkNo !== info.chunkNo
    )) {
      renewalFailures.push(`${caseId}：verdict 结论或分块与已冻结绑定不一致（疑似 verdict 被修改），必须重新盲审后才能重新绑定`);
    }
    bound.push({
      caseId,
      chunkNo: info.chunkNo,
      inputContentHash: info.inputContentHash,
      flawedStepIndex: verdict.flawedStepIndex,
      fallacyType: verdict.fallacyType,
      reason: verdict.reason ?? "",
      boundAt: new Date().toISOString(),
    });
  }
  // 已绑定但当前不再送审的 case → 也应视为需重审
  if (existing) {
    for (const b of existing.bindings ?? []) {
      if (!input.byCase.has(b.caseId)) renewalFailures.push(`${b.caseId}：原已绑定但当前送审输入中缺失`);
    }
  }
  if (renewalFailures.length && !forceRenew) {
    throw new Error(`绑定更新被拒绝（题目或送审范围已变更，需重新盲审）：\n${renewalFailures.join("\n")}`);
  }

  const out = { boundAt: new Date().toISOString(), total: bound.length, bindings: bound };
  fs.writeFileSync(path.join(auditDir(root), "verdict-bindings.json"), JSON.stringify(out, null, 2) + "\n");
  return { bound: bound.length, failures: [] };
}

// 汇总：比较当前题目与冻结绑定；不得用当前哈希覆盖 inputContentHash。
export function runAggregate(root) {
  const cases = readCases(root);
  const input = validateReviewInputs(root);
  // 即使输入整体校验失败，也逐题校验 verdict，确保失败只归因到受影响题目。
  const v = validateVerdicts(root, input.byCase);
  const bindings = readBindings(root);
  if (!bindings) throw new Error("缺少 verdict-bindings.json，请先执行 bind");

  const reviews = cases.map((c) => {
    const binding = bindings.bindings.find((b) => b.caseId === c.id) ?? null;
    const currentHash = contentHash(c);
    const reasons = [];
    let hashMatches = false;
    let verdictPresent = false;
    let verdictStepId = null;
    let stepMatch = false;
    let fallacyMatch = false;

    if (!binding) {
      reasons.push("缺少冻结绑定 verdict-bindings");
    } else {
      const info = input.byCase.get(c.id);
      const verdictEntry = v.found.get(c.id) ?? null;
      const verdict = verdictEntry?.verdict ?? null;
      verdictPresent = Boolean(verdict);

      if (!info) {
        reasons.push("当前送审输入中缺少该 case");
      } else {
        reasons.push(...(info.failures ?? []));
        if (info.inputContentHash !== binding.inputContentHash) {
          reasons.push("绑定哈希与当前送审输入哈希不一致（chunk/manifest 已被重建，需重新盲审）");
        }
      }
      if (!verdictEntry) {
        reasons.push("缺少 verdict");
      } else {
        reasons.push(...(verdictEntry.failures ?? []));
        if (verdictEntry.chunkNo !== binding.chunkNo) {
          reasons.push(`verdict 分块 ${verdictEntry.chunkNo} 与冻结绑定分块 ${binding.chunkNo} 不一致（跨分块）`);
        }
        // 旧绑定不得掩盖 verdict 修改：结论必须与冻结绑定逐字段一致。
        if (verdict && (verdict.flawedStepIndex !== binding.flawedStepIndex || verdict.fallacyType !== binding.fallacyType)) {
          reasons.push("verdict 文件内容与冻结绑定不一致（verdict 被修改，需重新盲审并重新绑定）");
        }
      }

      hashMatches = binding.inputContentHash === currentHash;
      if (!hashMatches) reasons.push("题目公开内容已变更，冻结的盲审输入哈希与当前不一致");

      const vs = c.steps.find((s) => s.index === binding.flawedStepIndex);
      verdictStepId = vs?.id ?? null;
      stepMatch = verdictStepId === c.flawedStepId;
      fallacyMatch = binding.fallacyType === c.fallacyType;
      if (verdictPresent && !stepMatch) reasons.push("盲审错误步骤与题库标注不一致（分歧）");
      if (verdictPresent && !fallacyMatch) reasons.push("盲审谬误类型与题库标注不一致（分歧）");
    }

    const uniqueReasons = [...new Set(reasons)];
    // 已审核 = 绑定存在 + 送审输入完整 + verdict 完整且与绑定一致 + 哈希匹配当前 + 结论与标注一致 + 无任何失败原因。
    const audited = Boolean(binding) && verdictPresent && hashMatches && stepMatch && fallacyMatch && uniqueReasons.length === 0;

    const originalStepIndex = c.steps.findIndex((s) => s.id === c.flawedStepId) + 1;
    return {
      caseId: c.id,
      inputContentHash: binding?.inputContentHash ?? null,
      currentContentHash: currentHash,
      hashMatches,
      original: { flawedStepId: c.flawedStepId, flawedStepIndex: originalStepIndex, fallacyType: c.fallacyType },
      blindAudit: binding && verdictPresent
        ? {
            flawedStepIndex: binding.flawedStepIndex,
            flawedStepId: verdictStepId,
            fallacyType: binding.fallacyType,
            reason: binding.reason,
            chunkNo: binding.chunkNo,
          }
        : null,
      stepMatch,
      fallacyMatch,
      bothMatch: stepMatch && fallacyMatch,
      audited,
      failureReasons: uniqueReasons,
    };
  });

  const total = reviews.length;
  const auditedCount = reviews.filter((r) => r.audited).length;
  const disagreed = reviews.filter((r) => r.blindAudit && (!r.stepMatch || !r.fallacyMatch)).length;
  const hashMismatch = reviews.filter((r) => r.blindAudit && !r.hashMatches).length;
  const missing = reviews.filter((r) => !r.blindAudit).length;

  const out = {
    generatedAt: new Date().toISOString(),
    total,
    bothMatched: auditedCount,
    auditedCount,
    rejectedCount: total - auditedCount,
    disagreements: disagreed,
    hashMismatches: hashMismatch,
    missingVerdicts: missing,
    reviews,
  };
  fs.writeFileSync(path.join(auditDir(root), "aggregation.json"), JSON.stringify(out, null, 2) + "\n");
  return out;
}

// 组装官方记录：review.contentHash 写冻结的 inputContentHash（绝不写当前哈希）。
export function runAssemble(root, chunkMeta = {}) {
  const cases = readCases(root);
  const agg = readJson(path.join(auditDir(root), "aggregation.json"));
  let audited = 0;
  let agreed = 0;
  let disagreed = 0;
  let hashMismatch = 0;
  const reviews = [];
  for (const r of agg.reviews) {
    const c = cases.find((x) => x.id === r.caseId);
    if (!c) continue;
    const hashMatches = r.hashMatches === true; // 来自汇总对冻结输入哈希的比较
    if (!hashMatches) hashMismatch += 1;
    const blind = r.blindAudit;
    // 只有汇总判定 audited 的行才可标记 matched；失败行绝不沿用冻结 verdict 作为证据。
    const isAudited = Boolean(blind) && r.audited === true && hashMatches;
    const isDisagreed = Boolean(blind) && !isAudited && (r.stepMatch === false || r.fallacyMatch === false);
    if (isAudited) {
      audited += 1;
      agreed += 1;
    }
    if (isDisagreed) disagreed += 1;
    const rowStatus = isAudited ? "matched" : isDisagreed ? "disagreed" : "unmatched";
    reviews.push({
      caseId: r.caseId,
      contentHash: r.inputContentHash, // 冻结的送审输入哈希
      currentContentHash: r.currentContentHash,
      originalAnnotation: { flawedStepId: r.original.flawedStepId, flawedStepIndex: r.original.flawedStepIndex, fallacyType: r.original.fallacyType },
      structuralCheck: { passed: true, source: "derived-from-annotation" },
      blindAudit: isAudited
        ? {
            status: "matched",
            verdict: { flawedStepIndex: blind.flawedStepIndex, flawedStepId: blind.flawedStepId, fallacyType: blind.fallacyType },
            reason: blind.reason,
            chunkNo: blind.chunkNo,
            hashMatchesCurrentContent: true,
            agreedWithAnnotation: true,
            failureReasons: [],
            adjudication: null,
          }
        : {
            status: rowStatus,
            // 失败/分歧行不把冻结 verdict 当作“已审核证据”输出，仅保留为拒绝记录。
            verdict: null,
            rejectedVerdict: blind
              ? { flawedStepIndex: blind.flawedStepIndex, flawedStepId: blind.flawedStepId, fallacyType: blind.fallacyType, chunkNo: blind.chunkNo }
              : null,
            reason: blind?.reason ?? null,
            chunkNo: blind?.chunkNo ?? null,
            hashMatchesCurrentContent: hashMatches,
            agreedWithAnnotation: false,
            failureReasons: r.failureReasons ?? [],
            adjudication: { decision: "pending", note: "未通过审核门禁；需重新盲审/绑定后再评，不得计为已审核" },
          },
    });
  }
  const rejected = reviews.filter((rv) => rv.blindAudit.status !== "matched").length;
  let status;
  if (audited === cases.length && agreed === cases.length && rejected === 0) status = "independently-audited";
  else if (rejected > 0) status = "mixed";
  else status = "structural-only";

  const record = {
    schemaVersion: "2.1",
    updatedAt: new Date().toISOString(),
    method: {
      structuralCheck: { performed: true, source: "scripts/validate-content.mjs + scripts/lib/practice-schema.mjs", note: "由题库标注派生，仅校验结构一致性；不是独立审核。" },
      blindAudit: {
        performed: audited > 0,
        reviewer: "context-isolated-subagent",
        binding: "verdict 通过 scripts/lib/audit-pipeline.mjs 与送审输入哈希（inputContentHash）冻结绑定；汇总/组装不得用当前题目哈希覆盖该值。",
        contentHashAlgorithm: "sha256(JSON.stringify(publicContentProjection(case)))，覆盖玩家提交前可见的公开字段。",
        independenceNote: "独立性由执行记录保证：5 个无共享上下文的子 Agent 只读 blind-chunk-N.json 并被禁止读取答案文件；哈希只保证题目内容版本一致性，不证明独立性。",
        chunks: Object.keys(chunkMeta).map((no) => ({ chunkNo: Number(no), agentId: chunkMeta[no].agentId, caseIds: reviews.filter((rv) => rv.blindAudit?.chunkNo === Number(no)).map((rv) => rv.caseId) })),
      },
    },
    verificationStatus: status,
    summary: { total: cases.length, structuralCheckPassed: cases.length, blindAudited: audited, blindAgreedStepAndFallacy: agreed, disagreements: disagreed, rejectedRows: rejected, adjudicated: 0, unaudited: cases.length - audited, hashMismatches: hashMismatch, evidenceMatchesCurrentContent: hashMismatch === 0 && rejected === 0 },
    fallacyVocabulary: FALLACY_IDS,
    reviews,
  };
  fs.writeFileSync(path.join(root, "scripts", "practice-verifications.json"), JSON.stringify(record, null, 2) + "\n");
  return { status, audited, agreed, disagreed, hashMismatch };
}

export { deriveVerificationStatus, validateReportVerificationConsistency };
