import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import fallacyData from "../data/fallacies.json";
import { requestPracticeCase, staticPracticeCases, type PracticeRequest, type PracticeSelection } from "../lib/practice";
import type { Case } from "../types";

const MATCH_TEXT = {
  exact: "条件完全匹配",
  fallacy: "同谬误类型随机选题",
  random: "全库随机选题",
} as const;

export default function Practice() {
  const cases = useMemo(() => staticPracticeCases(), []);
  const subjects = useMemo(() => [...new Set(cases.map((item) => item.subject).filter(Boolean))].sort() as string[], [cases]);
  const [request, setRequest] = useState<PracticeRequest>({ fallacyType: "sampling-bias", subject: "教育学", difficulty: "简单" });
  const [busy, setBusy] = useState(false);
  const [selection, setSelection] = useState<PracticeSelection | null>(null);

  const generate = async () => {
    setBusy(true);
    setSelection(null);
    try {
      setSelection(await requestPracticeCase(request));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-3 py-6 sm:px-6 sm:py-10">
      <Link to="/" className="plaque mb-5 inline-block text-[11px] no-underline hover:text-amber-glow-400">
        ← RETURN TO LOBBY
      </Link>

      <section className="relative overflow-hidden rounded-md border border-plaque-gold-dim/40 bg-grotto-900/60 p-5 spotlight-ring sm:p-8">
        <div className="absolute right-0 top-0 h-28 w-28 rounded-full bg-amber-glow-500/5 blur-3xl" aria-hidden />
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-sm border border-amber-glow-500/70 bg-amber-glow-500/15 px-2.5 py-1 text-xs font-semibold tracking-wide text-amber-glow-400">
            虚构练习案例
          </span>
          <span className="plaque text-[11px] tracking-[0.22em]">PRACTICE ATELIER · {cases.length} CASES</span>
        </div>
        <h1 className="mt-3 font-serif text-3xl text-parchment-100 sm:text-5xl">虚构练习室</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-parchment-300 sm:text-[15px]">
          选择谬误类型、学科与难度，生成一道全新练习。这里的所有人物、机构、数据与实验均为虚构，不属于史实展品，也不对应真实事件。
        </p>
      </section>

      <section aria-labelledby="generator-title" className="mt-6 rounded-md border border-grotto-600/70 bg-grotto-800/35 p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="plaque text-[11px] tracking-[0.2em]">CASE GENERATOR</div>
            <h2 id="generator-title" className="mt-1 font-serif text-2xl text-parchment-100">生成练习</h2>
          </div>
          <span className="text-xs text-grotto-300">无服务端时自动使用本地静态题库</span>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <label className="block text-sm text-parchment-200">
            <span className="mb-1.5 block text-xs tracking-wide text-grotto-300">谬误类型</span>
            <select
              value={request.fallacyType}
              onChange={(event) => setRequest((current) => ({ ...current, fallacyType: event.target.value }))}
              className="w-full rounded-sm border border-grotto-500 bg-grotto-900 px-3 py-2.5 text-sm text-parchment-100"
            >
              {fallacyData.fallacies.map((fallacy) => <option key={fallacy.id} value={fallacy.id}>{fallacy.label}</option>)}
            </select>
          </label>
          <label className="block text-sm text-parchment-200">
            <span className="mb-1.5 block text-xs tracking-wide text-grotto-300">学科</span>
            <select
              value={request.subject}
              onChange={(event) => setRequest((current) => ({ ...current, subject: event.target.value }))}
              className="w-full rounded-sm border border-grotto-500 bg-grotto-900 px-3 py-2.5 text-sm text-parchment-100"
            >
              {subjects.map((subject) => <option key={subject}>{subject}</option>)}
            </select>
          </label>
          <label className="block text-sm text-parchment-200">
            <span className="mb-1.5 block text-xs tracking-wide text-grotto-300">难度</span>
            <select
              value={request.difficulty}
              onChange={(event) => setRequest((current) => ({ ...current, difficulty: event.target.value as Case["difficulty"] }))}
              className="w-full rounded-sm border border-grotto-500 bg-grotto-900 px-3 py-2.5 text-sm text-parchment-100"
            >
              {["简单", "中等", "较难", "困难"].map((difficulty) => <option key={difficulty}>{difficulty}</option>)}
            </select>
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={generate}
            disabled={busy}
            className="rounded-sm border border-amber-glow-500/70 bg-amber-glow-500/20 px-5 py-2.5 text-sm font-semibold text-amber-glow-400 transition hover:bg-amber-glow-500/30 disabled:cursor-wait disabled:opacity-60"
          >
            {busy ? "正在生成并独立验证…" : "生成案例"}
          </button>
          <p className="text-xs leading-relaxed text-grotto-400">最多额外重试 2 次；失败、超时或异常响应均安全降级。</p>
        </div>

        {selection && (
          <div role="status" className="mt-5 rounded-md border border-plaque-gold-dim/50 bg-grotto-900/70 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-sm border border-amber-glow-500/60 px-2 py-0.5 text-xs text-amber-glow-400">虚构练习案例</span>
              <span className="text-xs text-parchment-300">
                {selection.source === "generated" ? "在线生成并通过独立验证" : `在线服务不可用，已降级到静态题库 · ${MATCH_TEXT[selection.match ?? "random"]}`}
              </span>
            </div>
            <h3 className="mt-2 font-serif text-xl text-parchment-100">{selection.caseData.title}</h3>
            <p className="mt-1 text-sm text-grotto-300">{selection.caseData.subject} · {selection.caseData.difficulty} · {selection.caseData.steps.length} 步推理</p>
            <Link
              to={`/case/${selection.caseData.id}`}
              className="mt-3 inline-block rounded-sm border border-amber-glow-500/70 bg-amber-glow-500/15 px-4 py-2 text-sm text-amber-glow-400 no-underline hover:bg-amber-glow-500/25"
            >
              进入这道虚构练习 →
            </Link>
          </div>
        )}
      </section>

      <section className="mt-10" aria-labelledby="bank-title">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="plaque text-[11px] tracking-[0.2em]">OFFLINE-READY COLLECTION</div>
            <h2 id="bank-title" className="mt-1 font-serif text-2xl text-parchment-100">静态虚构题库</h2>
          </div>
          <p className="text-xs text-grotto-300">共 {cases.length} 题 · 无网络也可作答</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cases.map((item, index) => (
            <Link
              key={item.id}
              to={`/case/${item.id}`}
              className="group flex min-h-56 flex-col rounded-md border border-grotto-600/70 bg-grotto-800/35 p-4 no-underline transition hover:border-plaque-gold/60 hover:bg-grotto-800/60"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-sm border border-amber-glow-500/50 px-2 py-0.5 text-[11px] font-semibold text-amber-glow-400">虚构练习案例</span>
                <span className="font-mono text-[11px] text-grotto-400">P-{String(index + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="mt-3 font-serif text-xl leading-snug text-parchment-100">{item.title}</h3>
              <p className="mt-1 line-clamp-2 text-xs italic text-grotto-300">{item.subtitle}</p>
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-4 text-[11px] text-parchment-300">
                <span>{item.subject}</span><span aria-hidden>·</span><span>{item.difficulty}</span><span aria-hidden>·</span><span>{item.steps.length} 步</span>
                <span className="ml-auto text-amber-glow-400">作答 →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
