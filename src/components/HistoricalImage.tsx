import { useEffect, useMemo, useRef, useState } from "react";
import imagesData from "../data/images.json";
import { IMAGE_URLS } from "../data/imageAssets";

type HistoricalRecord = (typeof imagesData.images)[number];

function ImageWithFallback({
  image,
  className,
  eager = false,
}: {
  image: HistoricalRecord;
  className: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const url = IMAGE_URLS[image.id];

  if (failed || !url) {
    return (
      <div className={`flex flex-col items-center justify-center gap-2 bg-grotto-900 p-5 text-center ${className}`} role="img" aria-label={`${image.subject}，图片未能载入`}>
        <span className="font-serif text-lg text-parchment-300">图像未能载入</span>
        <span className="max-w-xs text-xs leading-relaxed text-grotto-300">文字档案、年代与来源仍可阅读。也可前往原始资料页查看。</span>
        <a href={image.sourcePage} target="_blank" rel="noopener noreferrer" className="text-xs text-amber-glow-400 hover:underline">打开原始资料页 ↗</a>
      </div>
    );
  }
  return (
    <img
      src={url}
      alt={image.subject}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

function Attribution({ image }: { image: HistoricalRecord }) {
  return (
    <dl className="grid gap-x-5 gap-y-2 text-[11px] leading-relaxed text-grotto-300 sm:grid-cols-2">
      <div><dt className="inline text-grotto-400">作者／机构：</dt><dd className="inline">{image.author} · {image.institution}</dd></div>
      <div><dt className="inline text-grotto-400">日期：</dt><dd className="inline">{image.date}</dd></div>
      <div>
        <dt className="inline text-grotto-400">许可与署名：</dt>
        <dd className="inline">
          {image.license}；{image.author}
          {" "}
          <a href={image.licenseUrl} target="_blank" rel="noopener noreferrer" className="text-amber-glow-400 hover:underline">许可文本 ↗</a>
        </dd>
      </div>
      <div><dt className="inline text-grotto-400">性质：</dt><dd className="inline">{image.evidenceType}，非案例原始证据</dd></div>
      <div className="sm:col-span-2">
        <dt className="inline text-grotto-400">原始资料页：</dt>
        <dd className="inline"><a href={image.sourcePage} target="_blank" rel="noopener noreferrer" className="break-all text-amber-glow-400 hover:underline">{image.sourcePage}</a></dd>
      </div>
      {image.sourceDetail && (
        <div className="sm:col-span-2">
          <dt className="inline text-grotto-400">{image.sourceDetailLabel ?? "机构发布页"}：</dt>
          <dd className="inline"><a href={image.sourceDetail} target="_blank" rel="noopener noreferrer" className="break-all text-amber-glow-400 hover:underline">{image.sourceDetail}</a></dd>
        </div>
      )}
      {image.licenseNote && (
        <div className="sm:col-span-2">
          <dt className="inline text-grotto-400">许可核验：</dt>
          <dd className="inline">{image.licenseNote}</dd>
        </div>
      )}
    </dl>
  );
}

export default function HistoricalTimeline({ caseId }: { caseId: string }) {
  const images = useMemo(
    () => imagesData.images.filter((image) => image.caseId === caseId).sort((a, b) => a.stageOrder - b.stageOrder),
    [caseId]
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!lightboxOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxOpen(false);
      if (event.key === "ArrowRight") setActiveIndex((index) => (index + 1) % images.length);
      if (event.key === "ArrowLeft") setActiveIndex((index) => (index - 1 + images.length) % images.length);
      if (event.key === "Tab") {
        const dialog = document.getElementById("history-lightbox");
        const focusable = dialog?.querySelectorAll<HTMLElement>("button, a[href]");
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      openerRef.current?.focus();
    };
  }, [lightboxOpen, images.length]);

  if (!images.length) return null;
  const active = images[activeIndex];
  const showImage = (index: number) => {
    setActiveIndex(index);
    setLightboxOpen(true);
  };

  return (
    <section aria-labelledby="history-timeline-title" className="mb-8 overflow-hidden rounded-md border border-plaque-gold-dim/45 bg-[#171713]/85 shadow-2xl">
      <header className="flex flex-col gap-2 border-b border-grotto-600/60 px-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div>
          <div className="plaque text-[10px] tracking-[0.24em]">ARCHIVE CHRONOLOGY · SOURCES &amp; LICENSES</div>
          <h2 id="history-timeline-title" className="mt-1 font-serif text-2xl text-parchment-100">历史现场 · 时间线图片集</h2>
        </div>
        <p className="max-w-md text-[11px] leading-relaxed text-grotto-300">逐张列明主体、年代、来源与许可信息。背景图片用于建立历史语境，不冒充问卷、备忘录或战损统计原件。</p>
      </header>

      <div className="grid lg:grid-cols-[1.12fr_0.88fr]">
        <div className="relative min-h-[300px] overflow-hidden bg-[#0c0e0e] sm:min-h-[410px]">
          <ImageWithFallback key={active.id} image={active} eager className="h-full max-h-[520px] min-h-[300px] w-full object-contain sm:min-h-[410px]" />
          <div className="absolute left-3 top-3 rounded-sm border border-parchment-300/25 bg-black/65 px-2.5 py-1 text-[10px] tracking-[0.14em] text-parchment-200 backdrop-blur-sm">{String(activeIndex + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")} · {active.evidenceType}</div>
          <button
            ref={openerRef}
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="absolute bottom-3 right-3 rounded-sm border border-parchment-300/35 bg-black/70 px-3 py-2 text-xs text-parchment-100 backdrop-blur-sm transition hover:border-amber-glow-400"
            aria-label={`放大查看：${active.subject}`}
          >放大查看 ⤢</button>
        </div>
        <div className="flex flex-col justify-center p-5 sm:p-6">
          <div className="flex items-center gap-3 text-xs text-plaque-gold"><span>{active.date}</span><span className="h-px flex-1 bg-plaque-gold-dim/50" /><span>{active.stage}</span></div>
          <h3 className="mt-3 font-serif text-xl leading-snug text-parchment-100">{active.subject}</h3>
          <p className="mt-1 font-serif text-sm italic text-grotto-300">{active.title}</p>
          <p className="mt-4 text-[13px] leading-relaxed text-parchment-300">{active.caption}</p>
          <div className="mt-5 border-t border-grotto-600/60 pt-4"><Attribution image={active} /></div>
        </div>
      </div>

      <ol className="grid grid-cols-2 border-t border-grotto-600/60 sm:grid-cols-4">
        {images.map((image, index) => (
          <li key={image.id} className="relative border-b border-r border-grotto-600/45 last:border-r-0 sm:border-b-0">
            <button
              type="button"
              onClick={() => setActiveIndex(index)}
              onDoubleClick={() => showImage(index)}
              aria-current={index === activeIndex ? "step" : undefined}
              className={`group block w-full p-3 text-left transition sm:p-4 ${index === activeIndex ? "bg-plaque-gold/10" : "bg-grotto-900/35 hover:bg-grotto-800/70"}`}
              aria-label={`${image.stage}：${image.subject}，${image.date}`}
            >
              <div className="mb-3 flex items-center gap-2">
                <span className={`flex h-6 w-6 items-center justify-center rounded-full border font-mono text-[10px] ${index === activeIndex ? "border-amber-glow-400 bg-amber-glow-500/15 text-amber-glow-400" : "border-grotto-500 text-grotto-300"}`}>{index + 1}</span>
                <span className="text-[10px] tracking-[0.12em] text-plaque-gold">{image.stage}</span>
              </div>
              <div className="aspect-[16/9] overflow-hidden rounded-sm bg-grotto-950">
                <ImageWithFallback image={image} className="h-full w-full object-cover opacity-80 transition duration-300 group-hover:scale-[1.025] group-hover:opacity-100" />
              </div>
              <div className="mt-2 text-[11px] text-parchment-200">{image.date}</div>
              <div className="mt-0.5 line-clamp-2 text-[10px] leading-relaxed text-grotto-300">{image.subject}</div>
            </button>
          </li>
        ))}
      </ol>

      {lightboxOpen && (
        <div id="history-lightbox" role="dialog" aria-modal="true" aria-labelledby="lightbox-title" className="fixed inset-0 z-[100] flex flex-col bg-[#080a09]/97 p-3 text-parchment-100 sm:p-6" onClick={(event) => { if (event.target === event.currentTarget) setLightboxOpen(false); }}>
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 border-b border-grotto-600 pb-3">
            <div><div className="plaque text-[10px]">{active.stage} · {active.evidenceType}</div><h3 id="lightbox-title" className="font-serif text-lg sm:text-xl">{active.subject}</h3></div>
            <button ref={closeRef} type="button" onClick={() => setLightboxOpen(false)} className="rounded-sm border border-grotto-500 px-3 py-2 text-sm hover:border-amber-glow-400" aria-label="关闭大图">关闭 ×</button>
          </div>
          <div className="relative mx-auto flex min-h-0 w-full max-w-7xl flex-1 items-center justify-center py-3">
            <ImageWithFallback key={`lightbox-${active.id}`} image={active} eager className="max-h-full max-w-full object-contain" />
            <button type="button" onClick={() => setActiveIndex((activeIndex - 1 + images.length) % images.length)} className="absolute left-0 top-1/2 rounded-sm border border-grotto-500 bg-black/65 px-3 py-3" aria-label="上一张历史图片">←</button>
            <button type="button" onClick={() => setActiveIndex((activeIndex + 1) % images.length)} className="absolute right-0 top-1/2 rounded-sm border border-grotto-500 bg-black/65 px-3 py-3" aria-label="下一张历史图片">→</button>
          </div>
          <div className="mx-auto max-h-[36vh] w-full max-w-7xl overflow-y-auto border-t border-grotto-600 pt-3">
            <p className="mb-3 text-xs leading-relaxed text-parchment-300">{active.caption}</p>
            <Attribution image={active} />
            <p className="mt-3 text-[10px] text-grotto-400">键盘：Esc 关闭，左右方向键切换图片。</p>
          </div>
        </div>
      )}
    </section>
  );
}
