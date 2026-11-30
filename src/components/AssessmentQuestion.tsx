import { useEffect, useRef, useState } from "react";
import type { AssessmentItem, QuestionResult } from "../lib/assessment";
import { formatClock } from "../lib/format";
import type { FallacyDef } from "../types";
import EvidenceCard from "./EvidenceCard";
import FallacySelector from "./FallacySelector";
import RichText from "./RichText";
import StepRow from "./StepRow";

interface Props {
  item: AssessmentItem;
  fallacies: FallacyDef[];
  phaseLabel: string;
  index: number;
  total: number;
  mode: "test" | "practice";
  onAnswer: (result: QuestionResult) => void;
  onNext: () => void;
  nextLabel: string;
}

export default function AssessmentQuestion({
  item,
  fallacies,
  phaseLabel,
  index,
  total,
  mode,
  onAnswer,
  onNext,
  nextLabel,
}: Props) {
  const { caseData } = item;
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [selectedFallacyId, setSelectedFallacyId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<QuestionResult | null>(null);
  const [tab, setTab] = useState<"evidence" | "answer">("evidence");
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef<number | null>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const submittedRef = useRef(false);

  useEffect(() => {
    startedAt.current = performance.now();
  }, []);

  useEffect(() => {
    if (submitted) return;
    const timer = window.setInterval(() => {
      if (startedAt.current !== null) {
        setElapsed(performance.now() - startedAt.current);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [submitted]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (submitted) return;
      if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        submitRef.current?.click();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [submitted]);

  const flawedStepIndex = caseData.steps.findIndex((step) => step.id === caseData.flawedStepId);
  const fallacy = fallacies.find((item) => item.id === caseData.fallacyType);
  const displayElapsed = result?.durationMs ?? elapsed;

  const handleSubmit = () => {
    if (!selectedStepId || !selectedFallacyId || submittedRef.current) return;
    submittedRef.current = true;
    const start = startedAt.current ?? performance.now();
    const durationMs = Math.max(0, Math.round(performance.now() - start));
    const nextResult: QuestionResult = {
      caseId: caseData.id,
      stepId: selectedStepId,
      fallacyId: selectedFallacyId,
      locationCorrect: selectedStepId === caseData.flawedStepId,
      typeCorrect: selectedFallacyId === caseData.fallacyType,
      durationMs,
    };
    setResult(nextResult);
    setSubmitted(true);
    setElapsed(durationMs);
    if (mode === "practice") setTab("answer");
    onAnswer(nextResult);
  };

  const revealed = mode === "practice" && submitted;

  return (
    <div>
      <section className="rounded-md border border-plaque-gold-dim/40 bg-grotto-900/60 p-4 spotlight-ring sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="plaque text-[11px] tracking-[0.2em]">
            {phaseLabel} · 第 {index + 1}/{total} 题
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-grotto-300">
            <span>难度：{caseData.difficulty}</span>
            <span aria-hidden>·</span>
            <span>
              本题用时 <span className="font-mono text-parchment-200">{formatClock(displayElapsed)}</span>
            </span>
          </div>
        </div>

        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-grotto-800"
          role="progressbar"
          aria-label={`${phaseLabel}进度`}
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={index + 1}
        >
          <div
            className="h-full rounded-full bg-amber-glow-500"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span
            className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold ${
              mode === "practice"
                ? "border-amber-glow-500/60 bg-amber-glow-500/10 text-amber-glow-400"
                : "border-plaque-gold-dim/60 bg-grotto-800/60 text-plaque-gold"
            }`}
          >
            {mode === "practice" ? "练习 · 提交后即时反馈，不计分" : "测试中 · 提交后暂不显示正误"}
          </span>
          <span className="text-[11px] text-grotto-400">
            {caseData.type === "fiction" ? "虚构练习案例" : "史实展品"}
          </span>
        </div>

        <h2 className="mt-3 font-serif text-2xl leading-tight text-parchment-100 sm:text-3xl">
          {caseData.title}
        </h2>
        {caseData.subtitle && (
          <p className="mt-1 font-serif text-sm italic text-plaque-gold-dim sm:text-base">{caseData.subtitle}</p>
        )}
        <p className="mt-2 text-[14px] leading-relaxed text-grotto-300 sm:text-[15px]">
          <RichText text={caseData.background} />
        </p>
      </section>

      <div className="mb-4 mt-4 flex gap-1 rounded-md border border-grotto-700 bg-grotto-900/60 p-1 sm:hidden">
        <button
          type="button"
          onClick={() => setTab("evidence")}
          className={`flex-1 rounded-sm py-2 text-sm transition ${
            tab === "evidence" ? "bg-grotto-700 text-parchment-100" : "text-grotto-300"
          }`}
        >
          证据卡 ({caseData.evidence.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("answer")}
          className={`flex-1 rounded-sm py-2 text-sm transition ${
            tab === "answer" ? "bg-grotto-700 text-parchment-100" : "text-grotto-300"
          }`}
        >
          作答
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className={`lg:col-span-2 ${tab === "answer" ? "hidden sm:block" : ""}`}>
          <div className="mb-3 flex items-end justify-between">
            <h3 className="font-serif text-lg text-parchment-100 sm:text-xl">证据卡</h3>
            <span className="plaque text-[11px]">DOCUMENTS</span>
          </div>
          <div className="space-y-3">
            {caseData.evidence.map((evidence, evidenceIndex) => (
              <EvidenceCard key={evidence.id} item={evidence} index={evidenceIndex} />
            ))}
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-grotto-400">
            点击卡片展开。测试阶段不提供提示，请根据证据和推理链独立判断。
          </p>
        </section>

        <section className={`lg:col-span-3 ${tab === "evidence" ? "hidden sm:block" : ""}`}>
          <div className="mb-3 flex items-end justify-between">
            <h3 className="font-serif text-lg text-parchment-100 sm:text-xl">第一步 · 定位错误步骤</h3>
            <span className="plaque text-[11px]">FIND THE FLAW</span>
          </div>
          <ol className="space-y-2.5">
            {caseData.steps.map((step) => (
              <StepRow
                key={step.id}
                step={step}
                selected={selectedStepId === step.id}
                revealed={revealed}
                isCorrect={revealed ? step.id === caseData.flawedStepId : null}
                onSelect={submitted ? undefined : () => setSelectedStepId(step.id)}
              />
            ))}
          </ol>

          <div className="mt-7">
            <div className="mb-3 flex items-end justify-between">
              <h3 className="font-serif text-lg text-parchment-100 sm:text-xl">第二步 · 判断谬误类型</h3>
              <span className="plaque text-[11px]">CLASSIFY</span>
            </div>
            <FallacySelector
              fallacies={fallacies}
              selectedId={selectedFallacyId}
              onSelect={setSelectedFallacyId}
              correctId={caseData.fallacyType}
              revealed={revealed}
              locked={submitted}
            />
          </div>
        </section>
      </div>

      {submitted && mode === "practice" && result && (
        <section
          aria-live="polite"
          className="mt-6 rounded-md border border-amber-glow-500/40 bg-grotto-900/60 p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="plaque text-[11px] tracking-[0.2em]">即时反馈</div>
              <h3 className="mt-1 font-serif text-xl text-parchment-100">
                {result.locationCorrect && result.typeCorrect ? "两项判断都正确" : "对照解析再看一遍"}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`rounded-sm border px-2 py-0.5 ${
                  result.locationCorrect
                    ? "border-verdict-correct/60 bg-verdict-correct/10 text-verdict-correct"
                    : "border-verdict-wrong/60 bg-verdict-wrong/10 text-verdict-wrong"
                }`}
              >
                定位 {result.locationCorrect ? "✓" : "✗"}
              </span>
              <span
                className={`rounded-sm border px-2 py-0.5 ${
                  result.typeCorrect
                    ? "border-verdict-correct/60 bg-verdict-correct/10 text-verdict-correct"
                    : "border-verdict-wrong/60 bg-verdict-wrong/10 text-verdict-wrong"
                }`}
              >
                类型 {result.typeCorrect ? "✓" : "✗"}
              </span>
              <span className="text-grotto-300">用时 {formatClock(result.durationMs)}</span>
            </div>
          </div>

          <div className="mt-3 space-y-2 text-[14px] leading-relaxed text-parchment-200">
            <p>
              <strong className="font-serif text-plaque-gold">关键错误：</strong>
              第 {flawedStepIndex + 1} 步 ——{" "}
              <RichText text={caseData.steps[flawedStepIndex]?.text ?? "未找到标错步骤"} />
            </p>
            <p>
              <strong className="font-serif text-plaque-gold">正确类型：</strong>
              {fallacy?.label ?? caseData.fallacyType}。{fallacy?.short}
            </p>
            <p>
              <strong className="font-serif text-plaque-gold">为什么容易相信：</strong>
              <RichText text={caseData.whyConvincing} />
            </p>
            <p>
              <strong className="font-serif text-plaque-gold">如何修正：</strong>
              <RichText text={caseData.correction} />
            </p>
          </div>
          <p className="mt-3 border-t border-grotto-600/50 pt-2 text-[11px] text-grotto-400">
            练习结果不计入成绩码；它的作用是让你在正式后测前熟悉判断方式。
          </p>
        </section>
      )}

      {submitted && mode === "test" && result && (
        <div
          role="status"
          aria-live="polite"
          className="mt-6 rounded-md border border-grotto-600/70 bg-grotto-800/40 p-4"
        >
          <div className="plaque text-[11px] tracking-[0.2em]">已记录</div>
          <p className="mt-1 text-sm leading-relaxed text-parchment-200">
            第 {index + 1} 题已完成，用时 {formatClock(result.durationMs)}。为保证测评公平，正误与解析将在后测完成后统一揭晓。
          </p>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {!submitted ? (
          <>
            <button
              ref={submitRef}
              type="button"
              onClick={handleSubmit}
              disabled={!selectedStepId || !selectedFallacyId}
              className="rounded-sm border border-amber-glow-500/70 bg-amber-glow-500/20 px-5 py-2.5 text-sm font-semibold text-amber-glow-400 transition hover:bg-amber-glow-500/30 disabled:cursor-not-allowed disabled:border-grotto-600 disabled:bg-grotto-800/40 disabled:text-grotto-500"
            >
              提交本题
            </button>
            {(!selectedStepId || !selectedFallacyId) && (
              <span className="text-xs text-grotto-400">请先选择一个错误步骤和一个谬误类型</span>
            )}
            <span className="ml-auto hidden text-[12px] text-grotto-400 sm:inline">
              快捷键：Ctrl/⌘ + Enter 提交
            </span>
          </>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className="rounded-sm border border-amber-glow-500/70 bg-amber-glow-500/20 px-5 py-2.5 text-sm font-semibold text-amber-glow-400 transition hover:bg-amber-glow-500/30"
          >
            {nextLabel} →
          </button>
        )}
      </div>
    </div>
  );
}
