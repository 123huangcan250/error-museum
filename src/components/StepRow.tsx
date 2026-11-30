import type { Step } from "../types";
import RichText from "./RichText";

interface Props {
  step: Step;
  selected: boolean;
  revealed?: boolean;
  isCorrect?: boolean | null;
  onSelect?: () => void;
}

export default function StepRow({ step, selected, revealed, isCorrect, onSelect }: Props) {
  // Visual state machine
  const ringClass = revealed
    ? isCorrect
      ? "border-verdict-correct/70 shadow-[0_0_0_1px_rgba(74,222,128,0.35),0_0_24px_rgba(74,222,128,0.08)]"
      : "border-verdict-wrong/70 shadow-[0_0_0_1px_rgba(248,113,113,0.35),0_0_24px_rgba(248,113,113,0.08)]"
    : selected
      ? "border-amber-glow-400/80 spotlight-ring"
      : "border-grotto-600/60 hover:border-plaque-gold-dim/70";

  const numClass = revealed && step.isFlawed
    ? "bg-verdict-wrong/20 border-verdict-wrong/60 text-verdict-wrong"
    : "bg-grotto-900 border-grotto-600 text-plaque-gold";

  const flawedBadge = revealed && step.isFlawed && (
    <span className="ml-2 rounded-sm border border-verdict-wrong/60 bg-verdict-wrong/10 px-2 py-0.5 text-[11px] uppercase tracking-widest text-verdict-wrong">
      错误步骤
    </span>
  );

  const clickableProps = onSelect
    ? { onClick: onSelect, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(); } }, role: "button" as const, tabIndex: 0 }
    : {};

  return (
    <div
      className={`flex items-start gap-3 rounded-md border bg-grotto-800/40 px-3 py-3 transition sm:px-4 ${ringClass} ${onSelect ? "cursor-pointer" : ""}`}
      {...clickableProps}
    >
      <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-sm border font-serif text-sm ${numClass}`}>
        {step.index}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-relaxed text-parchment-100 sm:text-base">
          <RichText text={step.text} />
          {flawedBadge}
        </p>
      </div>
    </div>
  );
}
