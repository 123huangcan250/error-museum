import { Link, useParams } from "react-router-dom";
import exhibitions from "../data/exhibitions.json";
import cases from "../data/cases.json";
import RichText from "../components/RichText";

export default function Exhibition() {
  const { slug } = useParams<{ slug: string }>();
  const hall = exhibitions.exhibitions.find((h) => h.slug === slug);
  if (!hall) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-10">
        <p className="text-grotto-300">展厅未找到。</p>
        <Link to="/" className="text-amber-glow-400 no-underline">← 返回首页</Link>
      </main>
    );
  }

  const hallCases = cases.cases.filter((c) => c.hall === hall.id);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <Link to="/" className="plaque mb-4 inline-block text-[11px] no-underline hover:text-amber-glow-400">
        ← RETURN TO LOBBY
      </Link>

      <section className="mb-10">
        <div className="plaque text-[12px] tracking-[0.22em]">
          {hall.era ? `${hall.era} · ` : ""}EXHIBITION HALL
        </div>
        <h1 className="font-serif text-4xl text-parchment-100 sm:text-5xl">{hall.title}</h1>
        {hall.subtitle && (
          <p className="mt-1 font-serif text-lg italic text-plaque-gold-dim sm:text-xl">
            {hall.subtitle}
          </p>
        )}
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-parchment-300">
          {hall.description}
        </p>
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between">
          <h2 className="font-serif text-xl text-parchment-100 sm:text-2xl">展品列表</h2>
          <span className="plaque text-[11px]">ARTICLES ON DISPLAY</span>
        </div>

        <ol className="relative space-y-4 border-l border-plaque-gold-dim/30 pl-5">
          {hallCases.map((c, idx) => (
            <li key={c.id} className="relative">
              <span
                aria-hidden
                className="absolute -left-[26px] top-1 flex h-5 w-5 items-center justify-center rounded-full border border-plaque-gold bg-grotto-900 font-serif text-[11px] text-plaque-gold"
              >
                {idx + 1}
              </span>
              <Link
                to={`/case/${c.id}`}
                className="group block rounded-md border border-grotto-600/60 bg-grotto-800/30 p-4 no-underline transition hover:border-plaque-gold/60 hover:bg-grotto-800/60"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-grotto-300">
                  <span className="rounded-sm border border-plaque-gold-dim/50 px-2 py-0.5 text-plaque-gold">
                    难度：{c.difficulty}
                  </span>
                  <span className="text-grotto-400">
                    推理链 {c.steps.length} 步
                  </span>
                </div>
                <h3 className="mt-2 font-serif text-xl text-parchment-100 sm:text-2xl">
                  {c.title}
                </h3>
                {c.subtitle && (
                  <p className="mt-1 text-sm italic text-parchment-300">{c.subtitle}</p>
                )}
                <p className="mt-2 line-clamp-2 text-[13px] text-grotto-300">
                  <RichText text={c.background} />
                </p>
                <span className="mt-3 inline-block text-sm text-amber-glow-400 transition group-hover:translate-x-0.5">
                  进入展品 →
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
