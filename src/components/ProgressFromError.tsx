import insightsData from "../data/case-insights.json";
import type { CaseInsight } from "../types";

const insights = insightsData.insights as CaseInsight[];

export function getCaseInsight(caseId: string): CaseInsight | undefined {
  return insights.find((item) => item.caseId === caseId);
}

export default function ProgressFromError({ caseId }: { caseId: string }) {
  const insight = getCaseInsight(caseId);
  if (!insight) return null;

  return (
    <article className="rounded-md border border-plaque-gold-dim/40 bg-grotto-800/40 p-5">
      <div className="plaque text-[11px] tracking-[0.2em]">❹ 从错误到进步 · FROM ERROR TO PROGRESS</div>
      <h3 className="mt-2 font-serif text-xl leading-snug text-parchment-100 sm:text-2xl">
        {insight.headline}
      </h3>

      <section className="mt-4">
        <div className="text-[11px] uppercase tracking-[0.16em] text-plaque-gold">
          1 · 统计学／科学方法的启示
        </div>
        <p className="mt-1.5 text-[14px] leading-relaxed text-parchment-200">{insight.method}</p>
        <ul className="mt-3 space-y-2">
          {insight.recognition.map((tip, index) => (
            <li key={index} className="flex gap-2 text-[13px] leading-relaxed text-grotto-300">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-plaque-gold-dim/60 font-mono text-[10px] text-plaque-gold">
                {index + 1}
              </span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[12px] text-grotto-400">以后遇到类似说法，可按上面三条逐项检查。</p>
      </section>

      <section className="mt-4 border-t border-grotto-700/60 pt-4">
        <div className="text-[11px] uppercase tracking-[0.16em] text-plaque-gold">
          2 · 影响与后续进展
        </div>
        <p className="mt-1.5 text-[14px] leading-relaxed text-parchment-200">{insight.impact}</p>
      </section>

      <section className="mt-4 rounded-sm border border-amber-glow-500/30 bg-grotto-900/40 p-3">
        <div className="text-[11px] uppercase tracking-[0.16em] text-amber-glow-400">边界与不确定性</div>
        <p className="mt-1 text-[13px] leading-relaxed text-grotto-300">{insight.uncertainty}</p>
      </section>

      <section className="mt-4">
        <div className="text-[11px] uppercase tracking-[0.16em] text-grotto-400">本节来源</div>
        <ul className="mt-2 space-y-2 text-[12px]">
          {insight.sources.map((source, index) => (
            <li key={index} className="leading-relaxed">
              <span className="mr-1.5 font-mono text-plaque-gold-dim">[{index + 1}]</span>
              <span className="font-serif text-parchment-200">{source.title}</span>
              {source.author && <span className="text-grotto-400"> — {source.author}</span>}
              {source.org && <span className="text-grotto-500"> · {source.org}</span>}
              <div className="mt-0.5">
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-amber-glow-400 hover:underline"
                >
                  {source.url}
                </a>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
