import { lazy, Suspense } from "react";
import { HashRouter, Link, Route, Routes, useLocation } from "react-router-dom";
import MuseumHeader from "./components/MuseumHeader";

const Home = lazy(() => import("./pages/Home"));
const Exhibition = lazy(() => import("./pages/Exhibition"));
const CasePage = lazy(() => import("./pages/Case"));
const Practice = lazy(() => import("./pages/Practice"));
const Assessment = lazy(() => import("./pages/Assessment"));

function RouteFallback() {
  const { pathname } = useLocation();
  return (
    <main
      className={`flex ${pathname === "/" ? "min-h-[100svh]" : "min-h-[50svh]"} items-center justify-center bg-grotto-950 px-4`}
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-glow-500/30 border-t-amber-glow-400" />
        <div className="plaque text-[11px] tracking-[0.22em] text-parchment-200/70">
          正在装载页面…
        </div>
      </div>
    </main>
  );
}

function HomeAssessmentEntry() {
  const { pathname } = useLocation();
  if (pathname !== "/") return null;
  return (
    <Link
      to="/assessment"
      aria-label="进入错误推理学习测评"
      className="fixed right-0 top-1/2 z-20 -translate-y-1/2 rounded-l-md border border-r-0 border-plaque-gold-dim/60 bg-grotto-900/85 px-2 py-3 text-[11px] tracking-[0.18em] text-amber-glow-400 no-underline shadow-glow backdrop-blur-sm transition hover:bg-grotto-800 [writing-mode:vertical-rl]"
    >
      学习测评
    </Link>
  );
}

export default function App() {
  return (
    <HashRouter>
      <MuseumHeader />
      <HomeAssessmentEntry />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/hall/:slug" element={<Exhibition />} />
          <Route path="/case/:caseId" element={<CasePage />} />
          <Route path="/practice" element={<Practice />} />
          <Route path="/assessment" element={<Assessment />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
