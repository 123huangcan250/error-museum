import { lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import AssessmentQuestion from "../components/AssessmentQuestion";
import { assessmentPlan, summarizeResults, type QuestionResult } from "../lib/assessment";
import {
  clearProjectData,
  loadAssessmentRecords,
  saveAssessmentRecord,
  type StoredAssessmentRecord,
} from "../lib/assessment-storage";
import { formatDuration, formatPercent } from "../lib/format";
import { encodeScoreCode } from "../lib/score-code";

const AssessmentReport = lazy(() => import("../components/AssessmentReport"));

type Stage = "intro" | "pre" | "pre-done" | "practice" | "practice-done" | "post" | "report";

const PHASE_LABEL: Record<"pre" | "practice" | "post", string> = {
  pre: "前测",
  practice: "练习",
  post: "后测",
};

function StepCard({ number, title, description }: { number: string; title: string; description: string }) {
  return (
    <div className="rounded-md border border-grotto-600/70 bg-grotto-800/35 p-4">
      <div className="font-mono text-[11px] tracking-[0.2em] text-plaque-gold">{number}</div>
      <div className="mt-1 font-serif text-lg text-parchment-100">{title}</div>
      <p className="mt-1 text-[13px] leading-relaxed text-grotto-300">{description}</p>
    </div>
  );
}

function BridgePanel({
  eyebrow,
  title,
  description,
  stats,
  actionLabel,
  onAction,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  stats: Array<{ label: string; value: string }>;
  actionLabel: string;
  onAction: () => void;
  children?: ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-3 py-8 sm:px-6 sm:py-12">
      <section className="rounded-md border border-plaque-gold-dim/40 bg-grotto-900/60 p-5 spotlight-ring sm:p-8">
        <div className="plaque text-[11px] tracking-[0.2em]">{eyebrow}</div>
        <h1 className="mt-2 font-serif text-3xl text-parchment-100 sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-parchment-300 sm:text-[15px]">{description}</p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-sm border border-grotto-600/70 bg-grotto-800/40 p-3 text-center">
              <div className="text-[11px] uppercase tracking-wider text-grotto-400">{stat.label}</div>
              <div className="mt-1 font-mono text-lg text-parchment-100">{stat.value}</div>
            </div>
          ))}
        </div>

        {children && <div className="mt-4 text-[13px] leading-relaxed text-grotto-300">{children}</div>}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onAction}
            className="rounded-sm border border-amber-glow-500/70 bg-amber-glow-500/20 px-5 py-2.5 text-sm font-semibold text-amber-glow-400 transition hover:bg-amber-glow-500/30"
          >
            {actionLabel} →
          </button>
          <Link
            to="/"
            className="rounded-sm border border-grotto-600 bg-grotto-800/50 px-4 py-2 text-sm text-parchment-200 no-underline transition hover:border-amber-glow-500/60 hover:text-amber-glow-400"
          >
            返回博物馆
          </Link>
        </div>
      </section>
    </main>
  );
}

function ReportFallback() {
  return (
    <div className="flex min-h-[50svh] items-center justify-center">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-glow-500/30 border-t-amber-glow-400" />
        <div className="plaque text-[11px] tracking-[0.22em] text-parchment-200/70">
          正在生成成绩报告…
        </div>
      </div>
    </div>
  );
}

export default function Assessment() {
  const plan = assessmentPlan;
  const [stage, setStage] = useState<Stage>("intro");
  const [index, setIndex] = useState(0);
  const [preResults, setPreResults] = useState<QuestionResult[]>([]);
  const [practiceResults, setPracticeResults] = useState<QuestionResult[]>([]);
  const [postResults, setPostResults] = useState<QuestionResult[]>([]);
  const [code, setCode] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [completedAt, setCompletedAt] = useState<string | null>(null);
  const [latest, setLatest] = useState<StoredAssessmentRecord | null>(
    () => loadAssessmentRecords()[0] ?? null,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const finishingRef = useRef(false);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [stage, index]);

  const hasErrors = plan.errors.length > 0;

  const resetFlow = (nextStage: Stage) => {
    finishingRef.current = false;
    setPreResults([]);
    setPracticeResults([]);
    setPostResults([]);
    setIndex(0);
    setCode(null);
    setCodeError(null);
    setSaved(false);
    setCompletedAt(null);
    setNotice(null);
    setStage(nextStage);
  };

  const handleClear = () => {
    const confirmed = window.confirm(
      "将删除本浏览器中《错误博物馆》保存的全部本地数据，包括展品作答记录、练习缓存和测评成绩。不会影响其他网站。确定继续吗？",
    );
    if (!confirmed) return;
    clearProjectData();
    resetFlow("intro");
    setLatest(null);
    setNotice("已清除《错误博物馆》保存在本机的数据。");
  };

  const handlePreAnswer = (result: QuestionResult) => {
    setPreResults((current) => [...current, result]);
  };

  const handlePreNext = () => {
    if (index + 1 < plan.pre.length) setIndex(index + 1);
    else setStage("pre-done");
  };

  const handlePracticeAnswer = (result: QuestionResult) => {
    setPracticeResults((current) => [...current, result]);
  };

  const handlePracticeNext = () => {
    if (index + 1 < plan.practice.length) setIndex(index + 1);
    else setStage("practice-done");
  };

  const handlePostAnswer = (result: QuestionResult) => {
    setPostResults((current) => [...current, result]);
  };

  const finishAssessment = () => {
    const preMetrics = summarizeResults(preResults);
    const postMetrics = summarizeResults(postResults);
    const now = new Date().toISOString();
    setCompletedAt(now);
    try {
      const nextCode = encodeScoreCode(preMetrics, postMetrics, plan.version);
      const record: StoredAssessmentRecord = {
        version: 1,
        completedAt: now,
        setVersion: plan.version,
        pre: preMetrics,
        post: postMetrics,
        code: nextCode,
      };
      const ok = saveAssessmentRecord(record);
      setCode(nextCode);
      setCodeError(null);
      setSaved(ok);
      if (ok) setLatest(record);
    } catch (error) {
      setCode(null);
      setCodeError(error instanceof Error ? error.message : "成绩码生成失败");
      setSaved(false);
    }
    setStage("report");
  };

  const handlePostNext = () => {
    if (index + 1 < plan.post.length) {
      setIndex(index + 1);
      return;
    }
    if (postResults.length !== plan.post.length) {
      resetFlow("intro");
      setNotice("后测记录不完整，请重新开始测评。");
      return;
    }
    if (finishingRef.current) return;
    finishingRef.current = true;
    finishAssessment();
  };

  if (stage === "intro") {
    return (
      <main className="mx-auto w-full max-w-5xl px-3 py-6 sm:px-6 sm:py-10">
        <Link to="/" className="plaque mb-5 inline-block text-[11px] no-underline hover:text-amber-glow-400">
          ← RETURN TO MUSEUM
        </Link>

        <section className="relative overflow-hidden rounded-md border border-plaque-gold-dim/40 bg-grotto-900/60 p-5 spotlight-ring sm:p-8">
          <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-amber-glow-500/5 blur-3xl" aria-hidden />
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-sm border border-amber-glow-500/70 bg-amber-glow-500/15 px-2.5 py-1 text-xs font-semibold tracking-wide text-amber-glow-400">
              学习测评
            </span>
            <span className="plaque text-[11px] tracking-[0.22em]">PRE · PRACTICE · POST</span>
          </div>
          <h1 className="mt-3 font-serif text-3xl text-parchment-100 sm:text-5xl">错误推理学习测评</h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-parchment-300 sm:text-[15px]">
            先做 6 题前测，再用 3 题即时反馈练习熟悉判断方式，最后完成后测 6 题。前后测逐题配对，比较定位准确率、类型准确率与用时。
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <StepCard number="01" title="前测 · 6 题" description="不显示正误；记录每题定位、类型判断与用时。" />
            <StepCard number="02" title="练习 · 3 题" description="提交后立即显示答案与解析，不计入成绩码。" />
            <StepCard number="03" title="后测 · 6 题" description="与前测同类型同难度配对，题目不重复。" />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => resetFlow("pre")}
              disabled={hasErrors}
              className="rounded-sm border border-amber-glow-500/70 bg-amber-glow-500/20 px-5 py-2.5 text-sm font-semibold text-amber-glow-400 transition hover:bg-amber-glow-500/30 disabled:cursor-not-allowed disabled:border-grotto-600 disabled:bg-grotto-800/40 disabled:text-grotto-500"
            >
              开始前测 →
            </button>
            <Link
              to="/practice"
              className="rounded-sm border border-grotto-600 bg-grotto-800/50 px-4 py-2 text-sm text-parchment-200 no-underline transition hover:border-amber-glow-500/60 hover:text-amber-glow-400"
            >
              先去虚构练习室
            </Link>
            {latest && (
              <span className="text-[11px] text-grotto-400">
                本机已有最近一次完成记录，可在下方查看。
              </span>
            )}
          </div>

          {notice && (
            <p role="status" aria-live="polite" className="mt-4 rounded-sm border border-amber-glow-500/40 bg-amber-glow-500/10 px-3 py-2 text-xs text-parchment-200">
              {notice}
            </p>
          )}
        </section>

        {hasErrors ? (
          <section className="mt-4 rounded-md border border-verdict-wrong/50 bg-verdict-wrong/10 p-4">
            <div className="plaque text-[11px] tracking-[0.2em] text-verdict-wrong">前后测配对校验失败</div>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-verdict-wrong">
              {plan.errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-parchment-300">为避免前后测题目配对错误，测评入口已停用。</p>
          </section>
        ) : (
          <section className="mt-4 rounded-md border border-verdict-correct/30 bg-verdict-correct/5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="plaque text-[11px] tracking-[0.2em] text-verdict-correct">前后测配对校验通过</div>
              <span className="text-[11px] text-verdict-correct">{plan.pre.length} 对 · 前后测 {plan.pre.length + plan.post.length} 题零重复</span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-parchment-200">
              前后测按「同谬误类型 + 同难度」逐题配对；练习题与前后测不重复，练习的定位与类型判断不计入成绩码。
            </p>
          </section>
        )}

        <section className="mt-8" aria-labelledby="scoring-title">
          <div className="mb-3">
            <div className="plaque text-[11px] tracking-[0.2em]">HOW IT IS RECORDED</div>
            <h2 id="scoring-title" className="mt-1 font-serif text-2xl text-parchment-100">记录什么</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-grotto-600/70 bg-grotto-800/35 p-4">
              <div className="font-serif text-lg text-parchment-100">定位准确率</div>
              <p className="mt-1 text-[13px] leading-relaxed text-grotto-300">
                选对推理链中错误步骤的题数，分别按前测与后测的 6 题计算。
              </p>
            </div>
            <div className="rounded-md border border-grotto-600/70 bg-grotto-800/35 p-4">
              <div className="font-serif text-lg text-parchment-100">类型准确率</div>
              <p className="mt-1 text-[13px] leading-relaxed text-grotto-300">
                选对谬误类型的题数，同样按前测与后测分别计算。
              </p>
            </div>
            <div className="rounded-md border border-grotto-600/70 bg-grotto-800/35 p-4">
              <div className="font-serif text-lg text-parchment-100">用时</div>
              <p className="mt-1 text-[13px] leading-relaxed text-grotto-300">
                每题从出现到提交的时长；阶段用时为 6 题用时之和。练习用时单独显示，不计入成绩码。
              </p>
            </div>
          </div>
        </section>

        <section className="mt-4 rounded-md border border-grotto-600/70 bg-grotto-800/35 p-4">
          <div className="plaque text-[11px] tracking-[0.2em]">成绩码 · 本地存储</div>
          <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-parchment-200">
            <li>完成后生成可复制的成绩码，只包含前后测的定位/类型命中数、用时与校验信息，不含姓名、账号、设备等个人信息。</li>
            <li>成绩保存在本机浏览器，不上传服务器；完成后可在报告中复制成绩码。</li>
            <li>清除按钮只删除《错误博物馆》保存在本机的数据，不会影响其他网站。</li>
          </ul>
          <button
            type="button"
            onClick={handleClear}
            className="mt-3 rounded-sm border border-verdict-wrong/50 bg-verdict-wrong/10 px-4 py-2 text-sm text-verdict-wrong transition hover:bg-verdict-wrong/20"
          >
            清除本机《错误博物馆》数据
          </button>
        </section>

        <section className="mt-4 rounded-md border border-grotto-600/60 bg-grotto-900/40 p-4 text-[12px] leading-relaxed text-grotto-300">
          <div className="plaque text-[11px]">边界说明</div>
          <p className="mt-1">
            这不是标准化测验，不提供信度、效度或常模；前后测在史实/虚构题目的比例上并非完全一致，配对依据是谬误类型与难度。结果适合自我对照与课堂讨论，不适合用于高风险评价。刷新页面会重置未完成的作答；完成后结果会尝试保存到本机（隐私模式下可能失败）。
          </p>
        </section>

        {latest && (
          <section className="mt-8 rounded-md border border-plaque-gold-dim/40 bg-grotto-900/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="plaque text-[11px] tracking-[0.2em]">本机最近一次记录</div>
              <span className="text-[11px] text-grotto-400">{new Date(latest.completedAt).toLocaleString("zh-CN")}</span>
            </div>
            <div className="mt-2 grid gap-2 text-sm text-parchment-200 sm:grid-cols-2">
              <p>
                前测：定位 {latest.pre.location}/{latest.pre.total}（{formatPercent(latest.pre.location, latest.pre.total)}）· 类型 {latest.pre.type}/{latest.pre.total}（{formatPercent(latest.pre.type, latest.pre.total)}）
              </p>
              <p>
                后测：定位 {latest.post.location}/{latest.post.total}（{formatPercent(latest.post.location, latest.post.total)}）· 类型 {latest.post.type}/{latest.post.total}（{formatPercent(latest.post.type, latest.post.total)}）
              </p>
            </div>
            <p className="mt-2 break-all font-mono text-xs text-grotto-300">{latest.code}</p>
          </section>
        )}
      </main>
    );
  }

  if (stage === "pre-done") {
    const pre = summarizeResults(preResults);
    return (
      <BridgePanel
        eyebrow="PRE-TEST COMPLETE"
        title="前测完成"
        description="前测的具体正误会在后测完成后统一揭晓，以免影响后测作答。接下来先进入 3 题即时反馈练习。"
        stats={[
          { label: "完成题数", value: `${pre.total}/${plan.pre.length}` },
          { label: "前测用时", value: formatDuration(pre.durationMs) },
        ]}
        actionLabel="进入练习阶段"
        onAction={() => {
          setIndex(0);
          setStage("practice");
        }}
      >
        练习提交后会立即显示关键错误步骤、正确谬误类型和解析；练习结果不计入成绩码。
      </BridgePanel>
    );
  }

  if (stage === "practice-done") {
    const practice = summarizeResults(practiceResults);
    return (
      <BridgePanel
        eyebrow="PRACTICE COMPLETE"
        title="练习完成"
        description="练习不计入成绩码。接下来是后测 6 题，与前测按谬误类型和难度逐题配对。"
        stats={[
          { label: "定位命中", value: `${practice.location}/${practice.total}` },
          { label: "类型命中", value: `${practice.type}/${practice.total}` },
          { label: "练习用时", value: formatDuration(practice.durationMs) },
        ]}
        actionLabel="进入后测"
        onAction={() => {
          setIndex(0);
          setStage("post");
        }}
      >
        后测提交后同样暂不显示正误；全部完成后会一次性呈现前后测报告与可复制成绩码。
      </BridgePanel>
    );
  }

  if (stage === "report") {
    return (
      <main className="mx-auto w-full max-w-5xl px-3 py-6 sm:px-6 sm:py-10">
        <Suspense fallback={<ReportFallback />}>
          <AssessmentReport
            plan={plan}
            preResults={preResults}
            postResults={postResults}
            practiceResults={practiceResults}
            code={code}
            codeError={codeError}
            saved={saved}
            completedAt={completedAt}
            onRestart={() => resetFlow("intro")}
            onClear={handleClear}
          />
        </Suspense>
      </main>
    );
  }

  const items = stage === "pre" ? plan.pre : stage === "practice" ? plan.practice : plan.post;
  const item = items[index];
  const phaseLabel = PHASE_LABEL[stage];
  const mode = stage === "practice" ? "practice" : "test";
  const nextLabel =
    index + 1 < items.length
      ? "下一题"
      : stage === "pre"
        ? "完成前测"
        : stage === "practice"
          ? "完成练习"
          : "完成后测并查看报告";

  if (!item) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-10">
        <p className="text-parchment-200">当前阶段的题目未找到。</p>
        <button type="button" onClick={() => resetFlow("intro")} className="mt-3 text-amber-glow-400">
          ← 返回测评说明
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-3 py-6 sm:px-6 sm:py-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            if (window.confirm("退出后本次未完成的作答会丢失，确定退出吗？")) resetFlow("intro");
          }}
          className="plaque inline-block text-[11px] hover:text-amber-glow-400"
        >
          ← EXIT ASSESSMENT
        </button>
        <span className="text-[11px] text-grotto-400">刷新页面会重置本次未完成进度</span>
      </div>

      {notice && (
        <p role="status" aria-live="polite" className="mb-4 rounded-sm border border-verdict-wrong/50 bg-verdict-wrong/10 px-3 py-2 text-xs text-verdict-wrong">
          {notice}
        </p>
      )}

      <AssessmentQuestion
        key={`${stage}-${item.caseData.id}`}
        item={item}
        fallacies={plan.fallacies}
        phaseLabel={phaseLabel}
        index={index}
        total={items.length}
        mode={mode}
        onAnswer={stage === "pre" ? handlePreAnswer : stage === "practice" ? handlePracticeAnswer : handlePostAnswer}
        onNext={stage === "pre" ? handlePreNext : stage === "practice" ? handlePracticeNext : handlePostNext}
        nextLabel={nextLabel}
      />
    </main>
  );
}
