import type { FallacyDef } from "../types";

interface Props {
  fallacies: FallacyDef[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  correctId?: string;
  revealed?: boolean;
  locked?: boolean;
}

export default function FallacySelector({ fallacies, selectedId, onSelect, correctId, revealed, locked }: Props) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {fallacies.map((f) => {
        const isSel = selectedId === f.id;
        const isCorrect = revealed && correctId === f.id;
        const isWrong = revealed && isSel && correctId !== f.id;

        const ring = isCorrect
          ? "border-verdict-correct/70 bg-verdict-correct/10"
          : isWrong
            ? "border-verdict-wrong/70 bg-verdict-wrong/10"
            : isSel
              ? "border-amber-glow-400/80 bg-amber-glow-500/10"
              : "border-grotto-600/60 hover:border-plaque-gold-dim/60 bg-grotto-800/40";

        return (
          <button
            key={f.id}
            type="button"
            onClick={() => !revealed && !locked && onSelect(f.id)}
            disabled={revealed || locked}
            className={`flex items-start gap-3 rounded-md border p-3 text-left transition ${ring} ${revealed || locked ? "cursor-default" : "cursor-pointer"}`}
          >
            <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${isSel ? "border-amber-glow-400 bg-amber-glow-500/20 text-amber-glow-400" : "border-grotto-500 text-grotto-400"}`}>
              {isCorrect ? "✓" : isWrong ? "✗" : ""}
            </span>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="font-serif text-base text-parchment-100">{f.label}</span>
                <span className="text-[11px] uppercase tracking-wider text-plaque-gold-dim">
                  {f.en}
                </span>
              </div>
              <div className="mt-1 text-[13px] leading-relaxed text-grotto-300">
                {f.short}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
