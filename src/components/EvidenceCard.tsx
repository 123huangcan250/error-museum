import { useState } from "react";
import type { EvidenceItem } from "../types";

export default function EvidenceCard({ item, index }: { item: EvidenceItem; index: number }) {
  const [open, setOpen] = useState(false);

  const icon = (() => {
    switch (item.type) {
      case "table":
        return "⊞";
      case "diagram":
        return "◉";
      case "quote":
        return "❝";
      case "timeline":
        return "⏱";
      default:
        return "■";
    }
  })();

  return (
    <section
      className="group rounded-md border border-grotto-600/70 bg-grotto-800/60 shadow-sm"
      aria-label={`证据卡 ${index + 1}: ${item.label}`}
    >
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-grotto-700/50 focus-visible:bg-grotto-700/50"
      >
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-sm border border-plaque-gold-dim/50 bg-grotto-900 font-serif text-sm text-plaque-gold">
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="plaque text-[11px] tracking-[0.14em]">
            证据 E{index + 1} · {item.type === "table" ? "数据表"
              : item.type === "diagram" ? "示意图"
              : item.type === "quote" ? "原始引文"
              : item.type === "timeline" ? "时间线"
              : "证据"}
          </div>
          <div className="mt-0.5 font-serif text-base text-parchment-100 sm:text-lg">
            {item.label}
          </div>
          <div className="mt-0.5 text-sm text-grotto-300">{item.preview}</div>
        </div>
        <span
          aria-hidden
          className={`mt-2 text-plaque-gold transition ${open ? "rotate-180" : ""}`}
        >
          ▾
        </span>
      </button>

      {open && (
        <div className="scroll-card mx-3 mb-3 p-4">
          <ul className="space-y-1.5 font-mono text-[13px] leading-relaxed text-grotto-900 sm:text-sm">
            {item.content.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
          {item.note && (
            <p className="mt-3 border-t border-grotto-500/30 pt-2 text-sm italic text-grotto-600">
              {item.note}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
