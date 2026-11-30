import { Link } from "react-router-dom";
import exhibitions from "../data/exhibitions.json";
import cases from "../data/cases.json";

interface Props {
  reason: "unsupported" | "error" | "manual";
}

const REASON_TEXT: Record<Props["reason"], string> = {
  unsupported:
    "当前浏览器或设备未能启用 WebGL，3D 展厅无法启动。已为你切换到文字版入口，全部展品仍可正常答题。",
  error:
    "3D 展厅在启动时遇到问题。已为你切换到文字版入口，全部展品仍可正常答题。",
  manual: "已按请求切换到文字版入口。",
};

export default function FallbackLobby({ reason }: Props) {
  const hall = exhibitions.exhibitions[0];
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="plaque mb-3 text-[11px] tracking-[0.2em]">
        TEXT-ONLY GALLERY
      </div>
      <h1 className="font-serif text-4xl text-parchment-100 sm:text-5xl">
        错误博物馆
        <span className="mt-1 block text-lg text-plaque-gold sm:text-xl">
          文字展厅（3D 降级模式）
        </span>
      </h1>
      <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-parchment-300">
        {REASON_TEXT[reason]}
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href="./"
          className="rounded-sm border border-amber-glow-500/70 bg-amber-glow-500/15 px-4 py-2 text-sm text-amber-glow-400 no-underline transition hover:bg-amber-glow-500/25"
        >
          重试 3D 展厅
        </a>
        <Link
          to={`/hall/${hall.slug}`}
          className="rounded-sm border border-grotto-600 bg-grotto-800/50 px-4 py-2 text-sm text-parchment-200 no-underline transition hover:border-plaque-gold/60"
        >
          查看展厅列表
        </Link>
        <Link
          to="/practice"
          className="rounded-sm border border-amber-glow-500/50 bg-grotto-800/50 px-4 py-2 text-sm text-amber-glow-400 no-underline transition hover:border-plaque-gold/60"
        >
          进入虚构练习室
        </Link>
      </div>

      <section className="mt-10">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-serif text-2xl text-parchment-100">展品</h2>
          <span className="plaque text-[11px]">ARTICLES ON DISPLAY</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {cases.cases.map((c, i) => (
            <Link
              key={c.id}
              to={`/case/${c.id}`}
              className="group rounded-md border border-grotto-600/70 bg-grotto-800/40 p-5 no-underline transition hover:border-plaque-gold/60 hover:bg-grotto-800/70"
            >
              <div className="plaque text-[11px] tracking-[0.18em]">
                EXHIBIT {String(i + 1).padStart(2, "0")} · {c.difficulty}
              </div>
              <h3 className="mt-1 font-serif text-xl text-parchment-100">{c.title}</h3>
              {c.subtitle && (
                <p className="mt-1 text-sm italic text-parchment-300">{c.subtitle}</p>
              )}
              <span className="mt-3 inline-block text-sm text-amber-glow-400">
                进入展品 →
              </span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
