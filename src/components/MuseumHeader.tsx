import { Link, useLocation } from "react-router-dom";

export default function MuseumHeader() {
  const loc = useLocation();
  if (loc.pathname === "/") return null;
  return (
    <header className="sticky top-0 z-40 border-b border-grotto-700/60 bg-grotto-950/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="group flex items-center gap-3 no-underline">
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-plaque-gold-dim/60 text-plaque-gold">
            <span className="font-serif text-lg italic">M</span>
          </div>
          <div className="leading-tight">
            <div className="plaque text-[10px] sm:text-xs">The Museum of</div>
            <div className="font-serif text-base text-parchment-100 sm:text-xl">
              Errors in Reasoning
            </div>
          </div>
        </Link>

        <nav className="hidden gap-4 text-sm text-grotto-300 sm:flex">
          <Link
            to="/"
            className="no-underline transition hover:text-amber-glow-400"
          >
            博物馆
          </Link>
          <Link
            to="/hall/statistics-hall"
            className="no-underline transition hover:text-amber-glow-400"
          >
            统计思维展厅
          </Link>
          <Link
            to="/practice"
            className="no-underline transition hover:text-amber-glow-400"
          >
            虚构练习室
          </Link>
          <Link
            to="/assessment"
            className="no-underline transition hover:text-amber-glow-400"
          >
            学习测评
          </Link>
        </nav>

        {/* Mobile compact nav */}
        <div className="flex shrink-0 items-center gap-1 sm:hidden">
          <Link
            to="/assessment"
            className="whitespace-nowrap rounded border border-plaque-gold-dim/50 px-1.5 py-1 text-[11px] text-plaque-gold no-underline"
          >
            测评
          </Link>
          <Link
            to="/practice"
            className="whitespace-nowrap rounded border border-amber-glow-500/40 px-1.5 py-1 text-[11px] text-amber-glow-400 no-underline"
          >
            练习
          </Link>
          {loc.pathname !== "/" && (
            <Link
              to="/"
              className="hidden whitespace-nowrap rounded border border-grotto-600 px-1.5 py-1 text-[11px] text-parchment-200 no-underline min-[360px]:block"
            >
              首页
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
