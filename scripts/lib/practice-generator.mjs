import {
  contentHash,
  parseModelJson,
  sha256Json,
  validatePracticeCase,
  validatePracticeRequest,
  validateVerification,
} from "./practice-schema.mjs";

const CASE_SCHEMA = `{
  id: "fiction-安全英文slug", type: "fiction", hall: "practice-lab",
  title: string, subtitle: string, subject: string,
  difficulty: "简单"|"中等"|"较难"|"困难", background: string,
  steps: [{ id: string, index: number, kind: "background"|"data"|"assumption"|"inference"|"decision",
    evidenceIds: string[], text: string, isFlawed?: true }],
  evidence: [{ id: string, label: string, type: "table"|"diagram"|"quote"|"timeline"|"image",
    preview: string, content: string[], note: string }],
  flawedStepId: string, fallacyType: string, whyConvincing: string,
  whatReallyHappened: string, correction: string, sources: [], hints: string[]
}`;

export function buildGeneratorPrompt(request) {
  return `请创作一道中文推理训练题，只输出符合下述 Schema 的 JSON 对象。
请求条件：谬误类型=${request.fallacyType}；学科=${request.subject}；难度=${request.difficulty}。
${CASE_SCHEMA}
硬性要求：步骤 4–7 个，恰好一个步骤存在唯一、可辩护的核心推理错误；其余步骤只能是中性事实、合理分析或由错误导致的后果。flawedStepId 必须指向该步骤。证据至少 2 张且引用完整。背景、每张证据 note 和后续说明必须明确人物、机构、数据、实验均为虚构，不得影射真实事件。sources 必须为空数组。不要在标题、背景、证据或非错误步骤中直接写出谬误名称或答案。whatReallyHappened 字段用于说明虚构设定内的后续，不得声称有真实历史。提示 1–3 条，由中性观察到接近答案。`;
}

// 独立验证器实际接收的公开载荷（不含答案、类型标注与解析）。
export function buildVerifierPayload(caseData) {
  return {
    title: caseData.title,
    background: caseData.background,
    subject: caseData.subject,
    steps: caseData.steps.map(({ id, index, text }) => ({ id, index, text })),
    evidence: caseData.evidence.map(({ id, label, preview, content }) => ({ id, label, preview, content })),
  };
}

export function buildVerifierPrompt(caseData) {
  return `你是独立审题员。不要参考生成者标注，只根据题目内容判断哪一个步骤包含核心推理错误，以及它最符合哪一种谬误。
候选谬误：sampling-bias, survivorship-bias, reification, prosecutor, multiple-testing, texas-sharpshooter, hasty-causal-leap, base-rate-neglect, ignorance。
只输出 {"flawedStepId":"步骤id","fallacyType":"候选id"}，不要解释，不要输出其他字段。
题目：${JSON.stringify(buildVerifierPayload(caseData))}`;
}

export function selectStaticFallback(staticCases, request, random = Math.random) {
  if (!Array.isArray(staticCases) || staticCases.length === 0) throw new Error("静态题库不可用");
  const exact = staticCases.filter((item) =>
    item.fallacyType === request.fallacyType && item.subject === request.subject && item.difficulty === request.difficulty
  );
  const sameFallacy = staticCases.filter((item) => item.fallacyType === request.fallacyType);
  const pool = exact.length ? exact : sameFallacy.length ? sameFallacy : staticCases;
  return {
    caseData: pool[Math.floor(random() * pool.length)],
    match: exact.length ? "exact" : sameFallacy.length ? "fallacy" : "random",
  };
}

export async function generateAndVerifyCase(request, options) {
  const {
    fallacyIds,
    generateCall,
    verifyCall,
    staticCases,
    random = Math.random,
    maxExtraRetries = 2,
    generatorModel = null,
    verifierModel = null,
    verificationMethod = "independent-model-call",
    now = () => new Date().toISOString(),
  } = options;
  const requestErrors = validatePracticeRequest(request, fallacyIds);
  if (requestErrors.length) throw new Error(`请求校验失败：${requestErrors.join("；")}`);

  const report = { generated: 0, discarded: 0, retries: 0, failureReasons: [] };
  let lastCandidate = null;
  for (let attempt = 0; attempt <= maxExtraRetries; attempt += 1) {
    if (attempt > 0) report.retries += 1;
    try {
      report.generated += 1;
      const candidate = parseModelJson(await generateCall(buildGeneratorPrompt(request)));
      lastCandidate = candidate;
      const caseErrors = validatePracticeCase(candidate, fallacyIds);
      if (caseErrors.length) {
        report.discarded += 1;
        report.failureReasons.push(`第 ${attempt + 1} 次结构校验失败：${caseErrors.slice(0, 4).join("；")}`);
        continue;
      }
      // 候选必须与用户请求逐项一致；不一致视为无效候选，按既定次数重试，最终降级。
      const requestMismatches = [];
      if (candidate.fallacyType !== request.fallacyType) {
        requestMismatches.push(`谬误类型 ${candidate.fallacyType} ≠ ${request.fallacyType}`);
      }
      if (candidate.subject !== request.subject) {
        requestMismatches.push(`学科 ${candidate.subject} ≠ ${request.subject}`);
      }
      if (candidate.difficulty !== request.difficulty) {
        requestMismatches.push(`难度 ${candidate.difficulty} ≠ ${request.difficulty}`);
      }
      if (requestMismatches.length) {
        report.discarded += 1;
        report.failureReasons.push(`第 ${attempt + 1} 次请求条件不匹配：${requestMismatches.join("；")}`);
        continue;
      }
      // 记录独立验证调用的真实输入指纹：对实际发送给验证器的公开载荷取哈希。
      const verifierPayload = buildVerifierPayload(candidate);
      const inputHash = sha256Json(verifierPayload);
      const verifiedAt = now();
      const verdict = parseModelJson(await verifyCall(buildVerifierPrompt(candidate)));
      const verdictErrors = validateVerification(verdict, candidate, fallacyIds);
      if (verdictErrors.length) {
        report.discarded += 1;
        report.failureReasons.push(`第 ${attempt + 1} 次验证响应校验失败：${verdictErrors.join("；")}`);
        continue;
      }
      if (verdict.flawedStepId !== candidate.flawedStepId || verdict.fallacyType !== candidate.fallacyType) {
        report.discarded += 1;
        report.failureReasons.push(`第 ${attempt + 1} 次独立验证与生成标注不一致`);
        continue;
      }
      return {
        status: "generated",
        caseData: candidate,
        verification: {
          inputHash,
          inputHashAlgorithm: "sha256(verifier-public-payload)",
          contentVersionHash: contentHash(candidate),
          verdict: { flawedStepId: verdict.flawedStepId, fallacyType: verdict.fallacyType },
          method: verificationMethod,
          generatorModel,
          verifierModel,
          verifiedAt,
          attempts: attempt + 1,
        },
        report: { ...report, attempts: attempt + 1 },
      };
    } catch (error) {
      report.discarded += 1;
      const message = error instanceof Error ? error.message : "未知服务错误";
      report.failureReasons.push(`第 ${attempt + 1} 次调用失败：${message.slice(0, 160)}`);
    }
  }

  const fallback = selectStaticFallback(staticCases, request, random);
  return {
    status: "fallback",
    caseData: fallback.caseData,
    match: fallback.match,
    report: { ...report, attempts: maxExtraRetries + 1, lastCandidateReceived: Boolean(lastCandidate) },
  };
}

async function defaultModelCall(prompt, config, model) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  try {
    const response = await fetch(`${config.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}` },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: "你只输出合法 JSON，不使用 Markdown，不解释。" },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
      }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`模型服务返回 HTTP ${response.status}`);
    const payload = await response.json();
    const text = payload?.choices?.[0]?.message?.content;
    if (typeof text !== "string") throw new Error("模型响应缺少文本内容");
    return text;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error("模型调用超时");
    if (error instanceof Error && /^模型/.test(error.message)) throw error;
    throw new Error("模型服务不可用");
  } finally {
    clearTimeout(timer);
  }
}

export function createModelCalls(env = process.env) {
  if (!env.OPENAI_API_KEY) throw new Error("未配置服务端 OPENAI_API_KEY");
  const config = {
    apiKey: env.OPENAI_API_KEY,
    baseUrl: env.OPENAI_BASE_URL || "https://api.openai.com/v1",
    timeoutMs: Number(env.GENERATION_TIMEOUT_MS) || 30000,
  };
  const generatorModel = env.OPENAI_MODEL || "gpt-4.1-mini";
  const verifierModel = env.OPENAI_VERIFIER_MODEL || "gpt-4.1-mini";
  return {
    generateCall: (prompt) => defaultModelCall(prompt, config, generatorModel),
    verifyCall: (prompt) => defaultModelCall(prompt, config, verifierModel),
    generatorModel,
    verifierModel,
  };
}
