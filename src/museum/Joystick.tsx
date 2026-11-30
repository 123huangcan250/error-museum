import { useRef, useState } from "react";
import type { MuseumInputState } from "./state";

interface Props {
  input: React.RefObject<MuseumInputState>;
}

export default function Joystick({ input }: Props) {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activeId = useRef<number | null>(null);

  const apply = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const max = rect.width / 2 - 20;
    const len = Math.hypot(dx, dy);
    const k = len > max ? max / len : 1;
    const kx = dx * k;
    const ky = dy * k;
    setKnob({ x: kx, y: ky });
    const dead = 6;
    input.current.joystick.x = Math.abs(kx) < dead ? 0 : kx / max;
    input.current.joystick.y = Math.abs(ky) < dead ? 0 : ky / max;
  };

  const reset = () => {
    activeId.current = null;
    setKnob({ x: 0, y: 0 });
    input.current.joystick.x = 0;
    input.current.joystick.y = 0;
  };

  return (
    <div
      ref={baseRef}
      data-museum-ui
      className="pointer-events-auto touch-none select-none"
      style={{ width: 124, height: 124 }}
      onPointerDown={(e) => {
        e.stopPropagation();
        activeId.current = e.pointerId;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        apply(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activeId.current !== e.pointerId) return;
        e.stopPropagation();
        apply(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activeId.current !== e.pointerId) return;
        e.stopPropagation();
        reset();
      }}
      onPointerCancel={reset}
      role="application"
      aria-label="移动摇杆"
    >
      <div className="relative h-full w-full rounded-full border border-plaque-gold-dim/50 bg-grotto-900/45 backdrop-blur-sm">
        <div className="absolute inset-3 rounded-full border border-grotto-600/50" />
        <div
          className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full border border-amber-glow-500/60 bg-grotto-700/80"
          style={{
            transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
            transition: activeId.current === null ? "transform 120ms ease-out" : "none",
          }}
        />
      </div>
    </div>
  );
}
