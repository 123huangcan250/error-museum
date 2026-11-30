import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import cases from "../data/cases.json";
import fallacyDefs from "../data/fallacies.json";
import exhibitions from "../data/exhibitions.json";
import type { Case, FallacyDef } from "../types";
import EvidenceCard from "../components/EvidenceCard";
import StepRow from "../components/StepRow";
import FallacySelector from "../components/FallacySelector";
import HistoricalTimeline from "../components/HistoricalImage";
import ProgressFromError from "../components/ProgressFromError";
import RichText from "../components/RichText";
import { getGeneratedCase, staticPracticeCases } from "../lib/practice";

const STORAGE_KEY = "error-museum:results";

const MAX_SCORE = 100;
const STEP_PENALTY = 25;
const FALLACY_PENALTY = 25;
const HINT_PENALTY = 10;
const MAX_HINTS = 3;

type StoredResult = { step: boolean; fallacy: boolean; durationMs: number; hintsUsed?: number; score?: number };

function rankFor(score: number): string {
  if (score >= 90) return "首席侦探";
  if (score >= 75) return "高级侦探";
  if (score >= 60) return "正式侦探";
  if (score >= 40) return "见习侦探";
  return "档案助理";
}

function scoreOf(result: StoredResult): number {
  if (typeof result.score === "number") return result.score;
  return Math.max(
    0,
    MAX_SCORE - (result.step ? 0 : STEP_PENALTY) - (result.fallacy ? 0 : FALLACY_PENALTY)
  );
}

function loadResults(): Record<string, StoredResult> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveResults(r: Record<string, StoredResult>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(r));
  } catch {
    /* ignore */
  }
}

function formatMs(ms: number): string {
  const s = Math.round(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}分${r}秒` : `${s}秒`;
}

export default function CasePage() {
  const { caseId } = useParams<{ caseId: string }>();
  const caseData = useMemo(
    () => (cases.cases.find((c) => c.id === caseId) ??
      staticPracticeCases().find((c) => c.id === caseId) ??
      (caseId ? getGeneratedCase(caseId) : undefined)) as Case | undefined,
    [caseId]
  );
  const isFiction = caseData?.type === "fiction";

  const fallacies: FallacyDef[] = fallacyDefs.fallacies;
  const exhibition = caseData ? exhibitions.exhibitions.find((h) => h.id === caseData.hall) : undefined;

  // Game state
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [selectedFallacyId, setSelectedFallacyId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [hintLevel, setHintLevel] = useState(0);
  const [startTime, setStartTime] = useState<number>(() => Date.now());
  const [elapsed, setElapsed] = useState<number>(0);
  const [tab, setTab] = useState<"evidence" | "reasoning">("evidence");

  // Reset when case changes
  useEffect(() => {
    setSelectedStepId(null);
    setSelectedFallacyId(null);
    setSubmitted(false);
    setRevealed(false);
    setHintLevel(0);
    setStartTime(Date.now());
    setElapsed(0);
    setTab("evidence");
  }, [caseId]);

  // Timer
  useEffect(() => {
    if (submitted) return;
    const id = setInterval(() => setElapsed(Date.now() - startTime), 500);
    return () => clearInterval(id);
  }, [startTime, submitted]);

  // Keyboard shortcuts
  const submitBtnRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (revealed) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        submitBtnRef.current?.click();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [revealed]);

  if (!caseData) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-10">
        <p className="text-grotto-300">展品未找到。</p>
        <Link to="/" className="text-amber-glow-400 no-underline">← 返回首页</Link>
      </main>
    );
  }

  const stepCorrect = selectedStepId === caseData.flawedStepId;
  const fallacyCorrect = selectedFallacyId === caseData.fallacyType;
  const totalMs = Date.now() - startTime;
  const hintPenalty = hintLevel * HINT_PENALTY;
  const score = Math.max(
    0,
    MAX_SCORE - (stepCorrect ? 0 : STEP_PENALTY) - (fallacyCorrect ? 0 : FALLACY_PENALTY) - hintPenalty
  );

  const handleSubmit = () => {
    if (!selectedStepId || !selectedFallacyId) return;
    setSubmitted(true);
    setElapsed(totalMs);
    // Persist result
    const results = loadResults();
    results[caseData.id] = {
      step: stepCorrect,
      fallacy: fallacyCorrect,
      durationMs: totalMs,
      hintsUsed: hintLevel,
      score,
    };
    saveResults(results);
  };

  const handleReveal = () => setRevealed(true);
  const handleReset = () => {
    setSelectedStepId(null);
    setSelectedFallacyId(null);
    setSubmitted(false);
    setRevealed(false);
    setHintLevel(0);
    setStartTime(Date.now());
    setElapsed(0);
  };

  const hallSlug = exhibition?.slug ?? "";
  const caseCollection: Case[] = isFiction ? staticPracticeCases() : cases.cases as Case[];
  const caseIndex = caseCollection.findIndex((c) => c.id === caseData.id);
  const nextCase = caseIndex >= 0 ? caseCollection[caseIndex + 1] : undefined;

  return (
    <main className="mx-auto w-full max-w-5xl px-3 py-6 sm:px-6 sm:py-10">
      {/* Breadcrumb */}
      <div className="mb-5 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-grotto-400">
        <Link to="/" className="no-underline hover:text-amber-glow-400">3D 博物馆</Link>
        <span>/</span>
        <Link to={isFiction ? "/practice" : `/hall/${hallSlug}`} className="no-underline hover:text-amber-glow-400">
          {isFiction ? "虚构练习室" : exhibition?.title ?? "展厅"}
        </Link>
        <span>/</span>
        <span className="text-plaque-gold">{isFiction ? "Practice" : "Exhibit"}</span>
      </div>

      <div className="mb-4">
        <Link
          to={isFiction ? "/practice" : "/"}
          className="inline-flex items-center gap-2 rounded-sm border border-grotto-600 bg-grotto-800/50 px-3 py-1.5 text-xs text-parchment-200 no-underline transition hover:border-amber-glow-500/60 hover:text-amber-glow-400"
        >
          ← {isFiction ? "返回虚构练习室" : "返回博物馆"}
        </Link>
      </div>

      {/* Plaque */}
      <section className="mb-6 rounded-md border border-plaque-gold-dim/40 bg-grotto-900/60 p-5 spotlight-ring sm:p-6">
        {isFiction && (
          <div className="mb-3 rounded-sm border border-amber-glow-500/60 bg-amber-glow-500/15 px-3 py-2 text-sm font-semibold text-amber-glow-400">
            虚构练习案例 · 本题人物、机构、数据与实验均为虚构，不是史实或真实事件
          </div>
        )}
        <div className="plaque text-[11px] tracking-[0.24em]">
          {isFiction ? "FICTIONAL PRACTICE" : `EXHIBIT NO. ${String(caseIndex + 1).padStart(2, "0")}`} · {isFiction ? `${caseData.subject} · ` : ""}{caseData.difficulty} · {formatMs(elapsed)}
        </div>
        <h1 className="mt-1 font-serif text-3xl leading-tight text-parchment-100 sm:text-4xl">
          {caseData.title}
        </h1>
        {caseData.subtitle && (
          <p className="mt-1 font-serif text-base italic text-plaque-gold-dim sm:text-lg">
            {caseData.subtitle}
          </p>
        )}
        <p className="mt-3 text-[14px] leading-relaxed text-grotto-300 sm:text-[15px]">
          <RichText text={caseData.background} />
        </p>
      </section>

      {!isFiction && <HistoricalTimeline key={caseData.id} caseId={caseData.id} />}

      {/* Mobile tab switcher */}
      <div className="mb-4 flex gap-1 rounded-md border border-grotto-700 bg-grotto-900/60 p-1 sm:hidden">
        <button
          onClick={() => setTab("evidence")}
          className={`flex-1 rounded-sm py-2 text-sm transition ${tab === "evidence" ? "bg-grotto-700 text-parchment-100" : "text-grotto-300"}`}
        >
          证据卡 ({caseData.evidence.length})
        </button>
        <button
          onClick={() => setTab("reasoning")}
          className={`flex-1 rounded-sm py-2 text-sm transition ${tab === "reasoning" ? "bg-grotto-700 text-parchment-100" : "text-grotto-300"}`}
        >
          推理链 ({caseData.steps.length})
        </button>
      </div>

      {/* Two columns on desktop */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Evidence column */}
        <section className={`lg:col-span-2 ${tab === "reasoning" ? "hidden sm:block" : ""}`}>
          <div className="mb-3 flex items-end justify-between">
            <h2 className="font-serif text-lg text-parchment-100 sm:text-xl">证据卡</h2>
            <span className="plaque text-[11px]">DOCUMENTS ON DISPLAY</span>
          </div>
          <div className="space-y-3">
            {caseData.evidence.map((ev, i) => (
              <EvidenceCard key={ev.id} item={ev} index={i} />
            ))}
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-grotto-400">
            {isFiction
              ? "虚构练习案例：证据中的人物、机构、数据与实验均为虚构。点击卡片展开，完整解析在提交后揭晓。"
              : "点击每张卡片可展开查看内容。证据卡包含历史背景与明确标注的教学设定；完整推理解析在提交判断后揭晓。"}
          </p>
        </section>

        {/* Reasoning column */}
        <section className={`lg:col-span-3 ${tab === "evidence" ? "hidden sm:block" : ""}`}>
          <div className="mb-3 flex items-end justify-between">
            <h2 className="font-serif text-lg text-parchment-100 sm:text-xl">推理链</h2>
            <span className="plaque text-[11px]">IDENTIFY THE FLAW</span>
          </div>
          <ol className="space-y-2.5">
            {caseData.steps.map((s) => (
              <StepRow
                key={s.id}
                step={s}
                selected={selectedStepId === s.id}
                revealed={revealed}
                isCorrect={revealed ? s.id === caseData.flawedStepId : null}
                onSelect={revealed ? undefined : () => setSelectedStepId(s.id)}
              />
            ))}
          </ol>

          {/* Fallacy */}
          <div className="mt-8">
            <div className="mb-3 flex items-end justify-between">
              <h2 className="font-serif text-lg text-parchment-100 sm:text-xl">它属于哪类谬误？</h2>
              <span className="plaque text-[11px]">CLASSIFY THE FALLACY</span>
            </div>
            <FallacySelector
              fallacies={fallacies}
              selectedId={selectedFallacyId}
              onSelect={setSelectedFallacyId}
              correctId={caseData.fallacyType}
              revealed={revealed}
            />
          </div>

          {/* Hints */}
          <div className="mt-8 rounded-md border border-plaque-gold-dim/35 bg-grotto-900/50 p-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="plaque text-[11px] tracking-[0.18em]">HINTS · 最多三级</div>
                <p className="mt-1 text-[12px] text-grotto-300">
                  每级提示扣 {HINT_PENALTY} 分。已使用 {hintLevel}/{MAX_HINTS} 级。
                </p>
              </div>
              {!submitted && hintLevel < MAX_HINTS && (
                <button
                  type="button"
                  onClick={() => setHintLevel((level) => Math.min(MAX_HINTS, level + 1))}
                  className="rounded-sm border border-grotto-600 bg-grotto-800/60 px-3 py-1.5 text-xs text-parchment-200 transition hover:border-amber-glow-500/60 hover:text-amber-glow-400"
                >
                  获取第 {hintLevel + 1} 级提示（-{HINT_PENALTY} 分）
                </button>
              )}
              {!submitted && hintLevel >= MAX_HINTS && (
                <span className="text-xs text-grotto-400">提示已全部使用</span>
              )}
            </div>
            {hintLevel > 0 && (
              <ol className="mt-3 space-y-2">
                {caseData.hints.slice(0, hintLevel).map((hint, index) => (
                  <li key={index} className="flex gap-2 text-[13px] leading-relaxed text-parchment-200">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-plaque-gold-dim/60 font-mono text-[10px] text-plaque-gold">
                      {index + 1}
                    </span>
                    <span>{hint}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Action buttons */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {!submitted && (
              <>
                <button
                  ref={submitBtnRef}
                  onClick={handleSubmit}
                  disabled={!selectedStepId || !selectedFallacyId}
                  className="rounded-sm border border-amber-glow-500/70 bg-amber-glow-500/20 px-5 py-2.5 text-sm font-semibold text-amber-glow-400 transition hover:bg-amber-glow-500/30 disabled:cursor-not-allowed disabled:border-grotto-600 disabled:bg-grotto-800/40 disabled:text-grotto-500"
                >
                  提交判断 ↵
                </button>
                {(!selectedStepId || !selectedFallacyId) && (
                  <span className="text-xs text-grotto-400">
                    请先选择一个错误步骤和一个谬误类型
                  </span>
                )}
                <span className="ml-auto hidden text-[12px] text-grotto-400 sm:inline">
                  快捷键：Ctrl/⌘ + Enter 提交
                </span>
              </>
            )}

            {submitted && !revealed && (
              <button
                onClick={handleReveal}
                className="rounded-sm border border-parchment-300/50 bg-parchment-100/10 px-5 py-2.5 text-sm font-semibold text-parchment-200 transition hover:bg-parchment-100/20"
              >
                揭晓完整答案 →
              </button>
            )}
          </div>

          {/* Submitted, awaiting reveal */}
          {submitted && !revealed && (
            <div className="mt-6 rounded-md border border-grotto-600/60 bg-grotto-800/40 p-4">
              <div className="plaque mb-2 text-[11px] tracking-[0.18em]">已提交</div>
              <p className="text-sm leading-relaxed text-parchment-200">
                已记录你的判断，使用提示 {hintLevel}/{MAX_HINTS} 级。点击「揭晓完整答案」查看正误、得分与解析。
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Revealed analysis */}
      {revealed && (
        <section className="mt-10 space-y-6 border-t border-grotto-700/60 pt-8">
          {isFiction && (
            <div className="rounded-md border border-amber-glow-500/60 bg-amber-glow-500/15 p-4 text-sm font-semibold text-amber-glow-400">
              虚构练习案例 · 以下解析只解释虚构推理链，不包含真实历史事件或真实研究结论。
            </div>
          )}
          <h2 className="font-serif text-2xl text-parchment-100 sm:text-3xl">揭晓 · 深度解析</h2>

          {/* Scoreboard */}
          <div className="scroll-card p-5">
            <div className="plaque mb-3 text-[11px] tracking-[0.2em]">结算卡</div>
            <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-5">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-grotto-600">定位错误</div>
                <div className={`mt-1 text-lg font-bold ${stepCorrect ? "text-verdict-correct" : "text-verdict-wrong"}`}>
                  {stepCorrect ? "对" : "错"}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-grotto-600">谬误类型</div>
                <div className={`mt-1 text-lg font-bold ${fallacyCorrect ? "text-verdict-correct" : "text-verdict-wrong"}`}>
                  {fallacyCorrect ? "对" : "错"}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-grotto-600">提示</div>
                <div className="mt-1 font-mono text-lg text-grotto-900">
                  {hintLevel}/{MAX_HINTS}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-grotto-600">得分</div>
                <div className="mt-1 font-mono text-lg text-grotto-900">{score}</div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-grotto-600">用时</div>
                <div className="mt-1 font-mono text-lg text-grotto-900">
                  {formatMs(totalMs)}
                </div>
              </div>
            </div>
            <p className="mt-4 border-t border-grotto-500/30 pt-3 text-center font-serif text-lg text-plaque-gold">
              侦探段位：{rankFor(score)}
            </p>
          </div>

          {/* Verdict explanation */}
          <article className="rounded-md border border-grotto-600/60 bg-grotto-800/40 p-5">
            <div className="plaque text-[11px] tracking-[0.2em]">❶ 为什么这是错误</div>
            <p className="mt-2 leading-relaxed text-parchment-100">
              <strong className="font-serif text-plaque-gold">
                关键错误位于第 {caseData.steps.findIndex((s) => s.id === caseData.flawedStepId) + 1} 步。
              </strong>{" "}
              对应的谬误类型：
              <strong className="font-serif text-plaque-gold">
                {" "}{fallacies.find((f) => f.id === caseData.fallacyType)?.label}
              </strong>
              。
            </p>
            <p className="mt-3 text-[14px] leading-relaxed text-parchment-200">
              <RichText text={caseData.whyConvincing} />
            </p>
          </article>

          <article className="rounded-md border border-grotto-600/60 bg-grotto-800/40 p-5">
            <div className="plaque text-[11px] tracking-[0.2em]">{isFiction ? "❷ 虚构设定的后续" : "❷ 真实历史"}</div>
            <p className="mt-2 text-[14px] leading-relaxed text-parchment-200">
              <RichText text={caseData.whatReallyHappened} />
            </p>
          </article>

          <article className="rounded-md border border-grotto-600/60 bg-grotto-800/40 p-5">
            <div className="plaque text-[11px] tracking-[0.2em]">{isFiction ? "❸ 如何修正推理" : "❸ 后来如何纠正"}</div>
            <p className="mt-2 text-[14px] leading-relaxed text-parchment-200">
              <RichText text={caseData.correction} />
            </p>
          </article>

          {!isFiction && <ProgressFromError caseId={caseData.id} />}

          {/* Sources or fictional boundary */}
          {isFiction ? (
            <article className="rounded-md border border-amber-glow-500/40 bg-grotto-900/40 p-5">
              <div className="plaque text-[11px] tracking-[0.2em]">虚构声明 · FICTION NOTICE</div>
              <p className="mt-3 text-[14px] leading-relaxed text-parchment-200">
                这是虚构练习案例，不是史实展品。题内人物、机构、数据与实验均为教学虚构，因此没有外部史实来源，也不应被引用为真实事件。
              </p>
            </article>
          ) : (
            <article className="rounded-md border border-grotto-600/60 bg-grotto-900/40 p-5">
              <div className="plaque text-[11px] tracking-[0.2em]">来源 · SOURCES</div>
              <ul className="mt-3 space-y-2 text-[13px]">
                {caseData.sources.map((s, i) => (
                  <li key={i} className="leading-relaxed">
                    <span className="mr-2 font-mono text-plaque-gold-dim">[{i + 1}]</span>
                    <span className="font-serif text-parchment-200">{s.title}</span>
                    {s.author && <span className="text-grotto-400"> — {s.author}</span>}
                    {s.org && <span className="text-grotto-500"> · {s.org}</span>}
                    <div className="mt-0.5">
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-all text-xs text-amber-glow-400 hover:underline"
                      >
                        {s.url}
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            </article>
          )}

          {/* Global progress */}
          <article className="rounded-md border border-plaque-gold-dim/30 bg-grotto-900/30 p-5">
            <div className="plaque text-[11px] tracking-[0.2em]">本次会话 · 总计</div>
            <GlobalResults currentCaseId={caseData.id} />
          </article>

          {/* Navigation */}
          <div className="flex flex-wrap items-center gap-3 border-t border-grotto-700/60 pt-5">
            <button
              onClick={handleReset}
              className="rounded-sm border border-grotto-600 bg-grotto-800/50 px-4 py-2 text-sm text-parchment-200 transition hover:border-amber-glow-500/60 hover:text-amber-glow-400"
            >
              ↺ 重新游玩本题
            </button>
            <Link
              to={isFiction ? "/practice" : `/hall/${hallSlug}`}
              className="rounded-sm border border-grotto-600 bg-grotto-800/50 px-4 py-2 text-sm text-parchment-200 no-underline transition hover:border-amber-glow-500/60 hover:text-amber-glow-400"
            >
              ← {isFiction ? "返回练习室" : "返回展厅"}
            </Link>
            <Link
              to="/"
              className="rounded-sm border border-grotto-600 bg-grotto-800/50 px-4 py-2 text-sm text-parchment-200 no-underline transition hover:border-amber-glow-500/60 hover:text-amber-glow-400"
            >
              ← 返回博物馆
            </Link>
            {nextCase && (
              <Link
                to={`/case/${nextCase.id}`}
                className="ml-auto rounded-sm border border-amber-glow-500/70 bg-amber-glow-500/20 px-5 py-2 text-sm font-semibold text-amber-glow-400 no-underline transition hover:bg-amber-glow-500/30"
              >
                下一题：{nextCase.title.split("：")[0]} →
              </Link>
            )}
          </div>
        </section>
      )}
    </main>
  );
}

function GlobalResults({ currentCaseId }: { currentCaseId: string }) {
  const [results, setResults] = useState<Record<string, StoredResult>>({});
  useEffect(() => setResults(loadResults()), [currentCaseId]);

  const keys = Object.keys(results);
  if (keys.length === 0) {
    return <p className="mt-2 text-sm text-grotto-400">尚未记录任何题目。</p>;
  }

  const stepHits = keys.filter((k) => results[k].step).length;
  const fallacyHits = keys.filter((k) => results[k].fallacy).length;
  const totalMs = keys.reduce((a, k) => a + results[k].durationMs, 0);
  const totalScore = keys.reduce((a, k) => a + scoreOf(results[k]), 0);
  const averageScore = Math.round(totalScore / keys.length);
  const totalCases = cases.cases.length + staticPracticeCases().length;

  return (
    <div className="mt-3">
      <div className="grid gap-3 text-sm sm:grid-cols-4">
        <div className="rounded-sm border border-grotto-600 bg-grotto-800/40 p-3 text-center">
          <div className="text-[11px] uppercase tracking-wider text-grotto-400">已记录</div>
          <div className="mt-1 font-mono text-xl text-parchment-100">
            {keys.length}/{totalCases}
          </div>
        </div>
        <div className="rounded-sm border border-grotto-600 bg-grotto-800/40 p-3 text-center">
          <div className="text-[11px] uppercase tracking-wider text-grotto-400">定位准确率</div>
          <div className="mt-1 font-mono text-xl text-parchment-100">
            {stepHits}/{keys.length}{" "}
            <span className="text-sm text-plaque-gold">
              ({Math.round((stepHits / keys.length) * 100)}%)
            </span>
          </div>
        </div>
        <div className="rounded-sm border border-grotto-600 bg-grotto-800/40 p-3 text-center">
          <div className="text-[11px] uppercase tracking-wider text-grotto-400">类型准确率</div>
          <div className="mt-1 font-mono text-xl text-parchment-100">
            {fallacyHits}/{keys.length}{" "}
            <span className="text-sm text-plaque-gold">
              ({Math.round((fallacyHits / keys.length) * 100)}%)
            </span>
          </div>
        </div>
        <div className="rounded-sm border border-grotto-600 bg-grotto-800/40 p-3 text-center">
          <div className="text-[11px] uppercase tracking-wider text-grotto-400">平均得分</div>
          <div className="mt-1 font-mono text-xl text-parchment-100">{averageScore}</div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-plaque-gold-dim/35 bg-grotto-800/40 px-3 py-2">
        <span className="text-[11px] uppercase tracking-wider text-grotto-400">侦探段位</span>
        <span className="font-serif text-lg text-plaque-gold">{rankFor(averageScore)}</span>
        <span className="text-[11px] text-grotto-400">累计用时 {formatMs(totalMs)}</span>
      </div>
    </div>
  );
}
