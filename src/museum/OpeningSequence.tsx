import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import "./opening.css";

// 逐元素错峰用 --i，避免每个节点写内联 animationDelay。
const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

// 18s 主时间轴：0–3 光扫档案纸 / 3–7 统计图形浮现 / 7–11 拉宽显出遗漏数据 /
// 11–15 线稿延展成拱廊 / 15–18 进入展厅并揭示标题。
const TOTAL_MS = 18000;
const REDUCED_MS = 1500;

const SIGNAL_DOTS: Array<[number, number, number]> = [
  [548, 602, 4], [620, 572, 4.5], [655, 560, 3.5],
  [694, 542, 5], [768, 510, 4], [806, 498, 4.5],
  [844, 474, 3.5], [924, 438, 4.5], [968, 422, 3.5],
  [1012, 404, 4], [1046, 392, 3.5],
];

const OMITTED_DOTS: Array<[number, number, number]> = [
  [430, 700, 4], [446, 612, 4], [482, 566, 3.5],
  [1118, 356, 4], [1136, 488, 4], [1104, 536, 3.5],
];

const BARS: Array<[number, number]> = [
  [552, 78], [656, 88], [708, 126], [760, 148],
  [812, 172], [916, 200], [968, 228],
];

// 拱廊线稿：中拱、侧拱、远景门洞、柱与透视地面。
const ARCH_LINES: Array<[string, number, number]> = [
  ["M300 862V430a160 160 0 0 1 320 0v432", 1.8, 0.72],
  ["M980 862V430a160 160 0 0 1 320 0v432", 1.8, 0.72],
  ["M620 862V470a180 180 0 0 1 360 0v392", 1.8, 0.8],
  ["M682 862V520a118 118 0 0 1 236 0v342", 1.2, 0.5],
  ["M758 520V466a42 42 0 0 1 84 0v54", 1.2, 0.62],
  ["M300 430V292M620 430V292M980 430V292M1300 430V292", 1, 0.4],
  ["M300 292L800 430M1300 292L800 430", 1, 0.34],
  ["M300 862L800 540M1300 862L800 540", 1, 0.34],
];

const SPOTS: Array<[number, number, number, number]> = [
  [800, 300, 250, 170],
  [800, 452, 150, 92],
  [640, 500, 96, 64],
  [960, 500, 96, 64],
];

type Props = {
  reducedMotion: boolean;
  sceneReady: boolean;
  slow: boolean;
  done: boolean;
  onDone: () => void;
  onFallback: () => void;
};

export default function OpeningSequence({
  reducedMotion,
  sceneReady,
  slow,
  done,
  onDone,
  onFallback,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  // 动画到点后只标记“开场结束”，是否退场仍由真实 sceneReady 决定。
  useEffect(() => {
    if (done) return;
    const timer = window.setTimeout(onDone, reducedMotion ? REDUCED_MS : TOTAL_MS);
    return () => window.clearTimeout(timer);
  }, [done, onDone, reducedMotion]);

  // Esc 跳过；Tab 焦点限制在开场层内，避免落到被遮挡的页面上。
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onDone();
        return;
      }
      if (event.key !== "Tab") return;
      const items = Array.from(root.querySelectorAll<HTMLElement>("button:not([disabled])"));
      if (items.length === 0) {
        event.preventDefault();
        root.focus({ preventScroll: true });
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === root)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    root.addEventListener("keydown", onKey);
    return () => root.removeEventListener("keydown", onKey);
  }, [onDone]);

  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (done) rootRef.current?.focus({ preventScroll: true });
  }, [done]);

  const leaving = done && sceneReady;
  const classes = [
    "om-root",
    reducedMotion ? "is-reduced" : "",
    done ? "is-done" : "",
    done && !sceneReady ? "is-holding" : "",
    slow ? "is-slow" : "",
    leaving ? "is-leaving" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const status = done
    ? sceneReady
      ? "三维展厅已就绪，正在进入。"
      : "三维展厅正在后台开启，请稍候。"
    : "开场动画播放中，可按 Escape 跳过。";

  return (
    <div
      ref={rootRef}
      className={classes}
      data-loading-overlay
      data-museum-ui
      role="dialog"
      aria-modal="true"
      aria-label="《错误博物馆》开场动画"
      tabIndex={-1}
    >
      <div className="om-world" aria-hidden="true">
        {/* 档案纸与刻度 */}
        <svg className="om-paper" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="om-paper-fill" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#2a2119" />
              <stop offset="0.55" stopColor="#1a1410" />
              <stop offset="1" stopColor="#100c09" />
            </linearGradient>
          </defs>
          <rect width="1600" height="900" fill="url(#om-paper-fill)" />
          <g stroke="#c9a96a" strokeOpacity="0.2" fill="rgba(239,226,195,0.045)">
            <rect x="360" y="168" width="520" height="606" transform="rotate(-4 620 471)" />
            <rect x="618" y="150" width="540" height="626" transform="rotate(3 888 463)" />
            <rect x="470" y="228" width="540" height="592" transform="rotate(-1 740 524)" />
          </g>
          <g stroke="#efe2c3" strokeOpacity="0.06" fill="none">
            <path d="M392 302h468M414 424h508M372 566h486" />
            <path d="M666 238v520M984 262v494" />
          </g>
          <g stroke="#d8b06a" strokeOpacity="0.46" fill="none">
            <path d="M420 742h760" />
            <path d="M420 742v-26M496 742v-14M572 742v-20M648 742v-14M724 742v-26M800 742v-14M876 742v-20M952 742v-14M1028 742v-26M1104 742v-14M1180 742v-20" />
          </g>
        </svg>

        <div className="om-light" />

        {/* 统计图形：柱、样本点、拟合线与两处遗漏数据 */}
        <svg className="om-data" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
          <g stroke="#c9a96a" strokeOpacity="0.15" fill="none">
            <path d="M520 330H1092M520 430H1092M520 530H1092" />
          </g>
          <g className="om-axes" stroke="#c9a96a" strokeOpacity="0.4" fill="none">
            <path d="M520 640V296M520 640H1092" />
            <path d="M512 340h8M512 420h8M512 500h8M512 580h8M604 640v8M708 640v8M812 640v8M916 640v8M1020 640v8" />
          </g>
          <g fill="#c9a96a" fillOpacity="0.14" stroke="#d8b06a" strokeOpacity="0.3">
            {BARS.map(([x, h], i) => (
              <rect
                key={x}
                className="om-bar"
                x={x}
                y={640 - h}
                width="32"
                height={h}
                style={stagger(i)}
              />
            ))}
          </g>
          <g className="om-cluster" fill="#e8c98d">
            {SIGNAL_DOTS.map(([cx, cy, r], i) => (
              <circle key={i} className="om-dot" cx={cx} cy={cy} r={r} style={stagger(i)} />
            ))}
          </g>
          <g className="om-omitted" fill="none" stroke="#d8b06a" strokeOpacity="0.55">
            {OMITTED_DOTS.map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} strokeWidth="1.2" />
            ))}
          </g>
          <g className="om-curve-a">
            <path
              className="om-draw"
              d="M540 616C640 592 714 552 792 508S936 438 1054 392"
              pathLength="1"
              fill="none"
              stroke="#e8c98d"
              strokeWidth="2"
            />
          </g>
          <path
            className="om-draw om-curve-b"
            d="M520 648C628 622 706 592 786 552S948 470 1104 330"
            pathLength="1"
            fill="none"
            stroke="#f0cf93"
            strokeWidth="2"
            strokeOpacity="0.9"
          />
          <g
            fill="#d8b06a"
            fillOpacity="0.55"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontSize="13"
            letterSpacing="4.5"
          >
            <text x="520" y="262">OBSERVATION</text>
            <text x="858" y="262">ASSUMPTION</text>
          </g>
        </svg>

        {/* 由图表线稿延展出的博物馆拱廊 */}
        <svg className="om-arch" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="om-spot-fill">
              <stop offset="0" stopColor="#f7d9a0" stopOpacity="0.42" />
              <stop offset="0.55" stopColor="#e0a24e" stopOpacity="0.14" />
              <stop offset="1" stopColor="#e0a24e" stopOpacity="0" />
            </radialGradient>
          </defs>
          {SPOTS.map(([cx, cy, rx, ry], i) => (
            <ellipse
              key={i}
              className="om-spot"
              cx={cx}
              cy={cy}
              rx={rx}
              ry={ry}
              fill="url(#om-spot-fill)"
              style={stagger(i)}
            />
          ))}
          <g fill="none" stroke="#d9b577">
            {ARCH_LINES.map(([d, width, opacity], i) => (
              <path
                key={i}
                className="om-draw"
                d={d}
                pathLength="1"
                strokeWidth={width}
                strokeOpacity={opacity}
                style={stagger(i)}
              />
            ))}
          </g>
        </svg>
      </div>

      <div className="om-warm" aria-hidden="true" />
      <div className="om-vignette" aria-hidden="true" />

      <div className="om-title">
        <svg className="om-emblem" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="22" fill="none" stroke="#c9a96a" strokeWidth="1" />
          <circle cx="32" cy="32" r="4" fill="none" stroke="#c9a96a" strokeWidth="1" />
          <path d="M32 4v10M32 50v10M4 32h10M50 32h10" stroke="#c9a96a" strokeWidth="1" />
        </svg>
        <h2>错误博物馆</h2>
        <div className="om-rule" aria-hidden="true" />
        <p className="om-sub">SCIENCE IS DRIVEN BY MISTAKES</p>
      </div>

      <div className="om-hold" aria-hidden="true">
        <span>展厅正在开启</span>
        <i />
      </div>

      <div className="om-slow" data-loading-slow>
        <p>3D 场景加载较慢，仍在后台准备。可以继续等待，或先进入文字展厅。</p>
        <button type="button" onClick={onFallback}>
          进入文字展厅
        </button>
      </div>

      {!done && (
        <button type="button" className="om-skip" onClick={onDone}>
          跳过开场
        </button>
      )}

      <p className="om-sr" role="status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
