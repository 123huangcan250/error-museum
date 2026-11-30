import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { AssessmentItem, AssessmentPlan, QuestionResult } from "../lib/assessment";
import { fallacyLabel, stepNumber, summarizeResults } from "../lib/assessment";
import { formatClock, formatDuration, formatPercent } from "../lib/format";
import { decodeScoreCode, type PhaseMetrics } from "../lib/score-code";

interface Props {
  plan: AssessmentPlan;
  preResults: QuestionResult[];
  postResults: QuestionResult[];
  practiceResults: QuestionResult[];
  code: string | null;
  codeError: string | null;
  saved: boolean;
  completedAt: string | null;
  onRestart: () => void;
  onClear: () => void;
}

function accuracyPoints(hits: number, total: number): number {
  return total > 0 ? Math.round((hits / total) * 100) : 0;
}

function signed(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

function MetricCard({ title, metrics }: { title: string; metrics: PhaseMetrics }) {
  return (
    <div className="rounded-md border border-grotto-600/70 bg-grotto-800/35 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="plaque text-[11px] tracking-[0.18em]">{title}</div>
        <div className="text-[11px] text-grotto-400">{metrics.total} 题</div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 text-center">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-grotto-400">定位准确率</div>
          <div className="mt-1 font-mono text-xl text-parchment-100">
            {metrics.location}/{metrics.total}
            <span className="ml-1 text-sm text-plaque-gold">({formatPercent(metrics.location, metrics.total)})</span>
          </div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-wider text-grotto-400">类型准确率</div>
          <div className="mt-1 font-mono text-xl text-parchment-100">
            {metrics.type}/{metrics.total}
            <span className="ml-1 text-sm text-plaque-gold">({formatPercent(metrics.type, metrics.total)})</span>
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-1 border-t border-grotto-600/50 pt-2 text-xs text-grotto-300">
        <span>总用时 {formatDuration(metrics.durationMs)}</span>
        <span>
          平均每题 {formatDuration(metrics.total > 0 ? metrics.durationMs / metrics.total : 0)}
        </span>
      </div>
    </div>
  );
}

function PairResult({
  label,
  item,
  result,
}: {
  label: string;
  item: AssessmentItem;
  result?: QuestionResult;
}) {
  const correctStep = stepNumber(item.caseData, item.caseData.flawedStepId);
  if (!result) {
    return (
      <div className="rounded-sm border border-grotto-600/60 bg-grotto-900/40 p-3 text-sm text-grotto-400">
        {label}结果缺失
      </div>
    );
  }
  const selectedStep = stepNumber(item.caseData, result.stepId);
  const bothCorrect = result.locationCorrect && result.typeCorrect;
  return (
    <div className="rounded-sm border border-grotto-600/60 bg-grotto-900/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="plaque text-[10px] tracking-[0.18em]">{label}</span>
        <span
          className={`text-[11px] font-semibold ${
            bothCorrect ? "text-verdict-correct" : "text-verdict-wrong"
          }`}
        >
          {bothCorrect ? "两项正确" : "有误"}
        </span>
      </div>
      <Link
        to={`/case/${item.caseData.id}`}
        target="_blank"
        rel="noreferrer"
        className="mt-1 block font-serif text-base leading-snug text-parchment-100 no-underline hover:text-amber-glow-400"
      >
        {item.caseData.title} ↗
      </Link>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
        <span className={result.locationCorrect ? "text-verdict-correct" : "text-verdict-wrong"}>
          定位 {result.locationCorrect ? "✓" : "✗"}
        </span>
        <span className={result.typeCorrect ? "text-verdict-correct" : "text-verdict-wrong"}>
          类型 {result.typeCorrect ? "✓" : "✗"}
        </span>
        <span className="text-grotto-300">用时 {formatClock(result.durationMs)}</span>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-grotto-300">
        你的选择：{selectedStep ? `第 ${selectedStep} 步` : "未选"} · {fallacyLabel(result.fallacyId)}
      </p>
      <p className="text-[11px] leading-relaxed text-grotto-300">
        正确答案：第 {correctStep} 步 · {fallacyLabel(item.caseData.fallacyType)}
      </p>
    </div>
  );
}

export default function AssessmentReport({
  plan,
  preResults,
  postResults,
  practiceResults,
  code,
  codeError,
  saved,
  completedAt,
  onRestart,
  onClear,
}: Props) {
  const pre = summarizeResults(preResults);
  const post = summarizeResults(postResults);
  const practice = summarizeResults(practiceResults);
  const [copyStatus, setCopyStatus] = useState<"idle" | "ok" | "fail">("idle");
  const codeInputRef = useRef<HTMLInputElement>(null);
  const decoded = code ? decodeScoreCode(code) : null;

  const locationDelta = accuracyPoints(post.location, post.total) - accuracyPoints(pre.location, pre.total);
  const typeDelta = accuracyPoints(post.type, post.total) - accuracyPoints(pre.type, pre.total);
  const timeDelta = post.durationMs - pre.durationMs;

  const handleCopy = async () => {
    if (!code) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard unavailable");
      await navigator.clipboard.writeText(code);
      setCopyStatus("ok");
    } catch {
      const input = codeInputRef.current;
      if (input) {
        input.focus();
        input.select();
      }
      try {
        const copied = document.execCommand("copy");
        setCopyStatus(copied ? "ok" : "fail");
      } catch {
        setCopyStatus("fail");
      }
    }
  };

  return (
    <div>
      <section className="rounded-md border border-plaque-gold-dim/40 bg-grotto-900/60 p-5 spotlight-ring sm:p-7">
        <div className="plaque text-[11px] tracking-[0.2em]">POST-TEST COMPLETE · REPORT</div>
        <h1 className="mt-2 font-serif text-3xl text-parchment-100 sm:text-4xl">后测完成 · 成绩报告</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-parchment-300">
          前测与后测各 6 题，按谬误类型和难度一一配对。下面是本次测评的观察值，用于自我对照与课堂讨论，不等同于标准化测验或因果性的学习效果评估。
        </p>
      </section>

      <section className="mt-6 grid gap-3 sm:grid-cols-2" aria-label="前后测成绩">
        <MetricCard title="前测" metrics={pre} />
        <MetricCard title="后测" metrics={post} />
      </section>

      <section className="mt-4 rounded-md border border-grotto-600/60 bg-grotto-800/30 p-4">
        <div className="plaque text-[11px] tracking-[0.2em]">前后对比</div>
        <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-parchment-200">
          <li>
            定位准确率：{pre.location}/{pre.total}（{formatPercent(pre.location, pre.total)}）→ {post.location}/{post.total}（
            {formatPercent(post.location, post.total)}），变化{" "}
            <span className={locationDelta > 0 ? "text-verdict-correct" : locationDelta < 0 ? "text-verdict-wrong" : "text-grotto-300"}>
              {signed(locationDelta)} 个百分点
            </span>
            。
          </li>
          <li>
            类型准确率：{pre.type}/{pre.total}（{formatPercent(pre.type, pre.total)}）→ {post.type}/{post.total}（
            {formatPercent(post.type, post.total)}），变化{" "}
            <span className={typeDelta > 0 ? "text-verdict-correct" : typeDelta < 0 ? "text-verdict-wrong" : "text-grotto-300"}>
              {signed(typeDelta)} 个百分点
            </span>
            。
          </li>
          <li>
            总用时：{formatDuration(pre.durationMs)} → {formatDuration(post.durationMs)}，后测
            {timeDelta === 0 ? "与前一阶段持平" : timeDelta < 0 ? `缩短 ${formatDuration(Math.abs(timeDelta))}` : `增加 ${formatDuration(timeDelta)}`}。
          </li>
        </ul>
      </section>

      <section className="mt-4 rounded-md border border-grotto-600/60 bg-grotto-800/30 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="plaque text-[11px] tracking-[0.2em]">练习阶段 · 不计入成绩码</div>
          <span className="text-[11px] text-grotto-400">{practice.total} 题</span>
        </div>
        <p className="mt-1 text-sm text-parchment-200">
          定位 {practice.location}/{practice.total} · 类型 {practice.type}/{practice.total} · 用时{" "}
          {formatDuration(practice.durationMs)}
        </p>
      </section>

      <section className="mt-8" aria-labelledby="pair-detail-title">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="plaque text-[11px] tracking-[0.2em]">PAIR-BY-PAIR DETAIL</div>
            <h2 id="pair-detail-title" className="mt-1 font-serif text-2xl text-parchment-100">
              前后测配对明细
            </h2>
          </div>
          <span className="text-[11px] text-grotto-400">{plan.pre.length} 对 · 同类型同难度</span>
        </div>
        <div className="space-y-3">
          {plan.pre.map((preItem, index) => {
            const postItem = plan.post[index];
            if (!postItem) return null;
            return (
              <article
                key={`${preItem.caseData.id}-${postItem.caseData.id}`}
                className="rounded-md border border-grotto-600/60 bg-grotto-800/30 p-3 sm:p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="plaque text-[11px] tracking-[0.18em]">配对 {index + 1}</div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-grotto-300">
                    <span className="rounded-sm border border-plaque-gold-dim/50 px-2 py-0.5 text-plaque-gold">
                      {fallacyLabel(preItem.caseData.fallacyType)}
                    </span>
                    <span>{preItem.caseData.difficulty}</span>
                  </div>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <PairResult label="前测" item={preItem} result={preResults[index]} />
                  <PairResult label="后测" item={postItem} result={postResults[index]} />
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mt-8 rounded-md border border-plaque-gold-dim/40 bg-grotto-900/60 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="plaque text-[11px] tracking-[0.2em]">SCORE CODE</div>
            <h2 className="mt-1 font-serif text-xl text-parchment-100">可复制成绩码</h2>
          </div>
          <span
            className={`text-[11px] font-semibold ${
              decoded ? "text-verdict-correct" : code ? "text-verdict-wrong" : "text-grotto-400"
            }`}
          >
            {decoded ? "校验通过" : code ? "校验失败" : "不可用"}
          </span>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          {code ? (
            <input
              ref={codeInputRef}
              readOnly
              value={code}
              aria-label="成绩码"
              spellCheck={false}
              autoComplete="off"
              onFocus={(event) => event.currentTarget.select()}
              className="min-w-0 flex-1 rounded-sm border border-grotto-500 bg-grotto-950 px-3 py-2 font-mono text-base tracking-wider text-parchment-100 sm:text-sm"
            />
          ) : (
            <div className="min-w-0 flex-1 rounded-sm border border-verdict-wrong/50 bg-verdict-wrong/10 px-3 py-2 text-sm text-verdict-wrong">
              {codeError ?? "成绩码生成失败"}
            </div>
          )}
          <button
            type="button"
            onClick={handleCopy}
            disabled={!code}
            className="rounded-sm border border-amber-glow-500/70 bg-amber-glow-500/20 px-4 py-2 text-sm font-semibold text-amber-glow-400 transition hover:bg-amber-glow-500/30 disabled:cursor-not-allowed disabled:border-grotto-600 disabled:bg-grotto-800/40 disabled:text-grotto-500"
          >
            复制成绩码
          </button>
        </div>
        <p aria-live="polite" className="mt-2 text-xs text-grotto-300">
          {copyStatus === "ok"
            ? "已复制到剪贴板。"
            : copyStatus === "fail"
              ? "复制失败，已选中成绩码，请手动复制。"
              : "点击复制，或聚焦输入框后手动选择成绩码。"}
        </p>
        <p className="mt-2 text-[11px] leading-relaxed text-grotto-400">
          成绩码只包含前/后测的定位与类型命中数、用时和校验信息；不含姓名、账号、设备等信息。校验信息用于发现抄录错误，不构成防伪签名。
        </p>
        {decoded && (
          <p className="mt-1 text-[11px] text-grotto-400">
            解码结果：前测定位 {decoded.pre.location}/{decoded.pre.total} · 类型 {decoded.pre.type}/
            {decoded.pre.total} · 后测定位 {decoded.post.location}/{decoded.post.total} · 类型 {decoded.post.type}/
            {decoded.post.total}。
          </p>
        )}
      </section>

      <section className="mt-4 rounded-md border border-grotto-600/60 bg-grotto-800/30 p-4">
        <div className="plaque text-[11px] tracking-[0.2em]">本机记录</div>
        <p className="mt-1 text-sm text-parchment-200">
          {saved
            ? "本次成绩已保存到本机浏览器。"
            : "本次成绩未能写入本机存储（可能处于隐私模式或存储已满）。"}
        </p>
        {completedAt && (
          <p className="mt-1 text-[11px] text-grotto-400">
            完成时间：{new Date(completedAt).toLocaleString("zh-CN")}
          </p>
        )}
        <p className="mt-2 text-[11px] leading-relaxed text-grotto-400">
          本地记录不会上传。清除按钮只删除《错误博物馆》保存在本机的数据，不影响其他网站。
        </p>
        <button
          type="button"
          onClick={onClear}
          className="mt-3 rounded-sm border border-verdict-wrong/50 bg-verdict-wrong/10 px-4 py-2 text-sm text-verdict-wrong transition hover:bg-verdict-wrong/20"
        >
          清除本机《错误博物馆》数据
        </button>
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-grotto-700/60 pt-5">
        <button
          type="button"
          onClick={onRestart}
          className="rounded-sm border border-amber-glow-500/70 bg-amber-glow-500/20 px-5 py-2 text-sm font-semibold text-amber-glow-400 transition hover:bg-amber-glow-500/30"
        >
          重新开始测评
        </button>
        <Link
          to="/practice"
          className="rounded-sm border border-grotto-600 bg-grotto-800/50 px-4 py-2 text-sm text-parchment-200 no-underline transition hover:border-amber-glow-500/60 hover:text-amber-glow-400"
        >
          去虚构练习室
        </Link>
        <Link
          to="/"
          className="rounded-sm border border-grotto-600 bg-grotto-800/50 px-4 py-2 text-sm text-parchment-200 no-underline transition hover:border-amber-glow-500/60 hover:text-amber-glow-400"
        >
          返回博物馆
        </Link>
      </div>
    </div>
  );
}
