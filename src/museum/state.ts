export type Pose = {
  pos: [number, number, number];
  yaw: number;
  pitch: number;
};

export type MuseumInputState = {
  keys: Set<string>;
  joystick: { x: number; y: number };
  lookDelta: { x: number; y: number };
  requestActivate?: (caseId: string) => void;
  /** 与提示卡、E 键共用的目标判定：该展品此刻是否可交互。 */
  resolveTarget?: (caseId: string) => boolean;
};

export const EYE = 1.6;

export const ROOM = {
  minX: -8.35,
  maxX: 8.35,
  minZ: -10.95,
  maxZ: 11.15,
};

export const SPAWN: [number, number, number] = [0, EYE, 9.7];

export type ExhibitKind =
  | "poll"
  | "plane"
  | "bem"
  | "screening"
  | "replication"
  | "chocolate"
  | "berkeley"
  | "semmelweis";

export type ExhibitDef = {
  id: string;
  x: number;
  z: number;
  kind: ExhibitKind;
  /** 展品局部 +Z 指向的朝向角；0 面向 +Z，π/2 面向 +X，-π/2 面向 -X。 */
  rotationY: number;
  kicker: string;
  titleLines: string[];
  name: string;
  /** 整体等比缩放，默认 1；7、8 号展柜为 0.8。 */
  scale?: number;
  /** 仅前两件展品配有历史照片灯箱。 */
  imageId?: string;
};

export const EXHIBITS: ExhibitDef[] = [
  {
    id: "literary-digest-1936",
    x: -3.4,
    z: 1.2,
    kind: "poll",
    rotationY: 0,
    kicker: "EXHIBIT 01 · 1936",
    titleLines: ["文学文摘 1936", "总统大选民调"],
    name: "《文学文摘》1936 年总统大选民调",
    imageId: "roosevelt-caravan-1936",
  },
  {
    id: "survivor-bias-wwii",
    x: 3.6,
    z: -1.2,
    kind: "plane",
    rotationY: 0,
    kicker: "EXHIBIT 02 · 1943",
    titleLines: ["战机防弹", "返航飞机的弹孔"],
    name: "战机防弹：从返航飞机的弹孔中读出什么",
    imageId: "b17e-flight-1942",
  },
  {
    id: "bem-precognition-2011",
    x: -5.5,
    z: 4.6,
    kind: "bem",
    rotationY: Math.PI / 2,
    kicker: "EXHIBIT 03 · 2011",
    titleLines: ["九项预知实验", "与统计显著"],
    name: "九项预知实验与统计显著",
  },
  {
    id: "breast-screening-base-rate",
    x: 5.5,
    z: 4.6,
    kind: "screening",
    rotationY: -Math.PI / 2,
    kicker: "EXHIBIT 04 · 2007",
    titleLines: ["乳腺筛查", "阳性之后"],
    name: "乳腺筛查阳性之后",
  },
  {
    id: "replication-crisis-2015",
    x: -5.5,
    z: -5.4,
    kind: "replication",
    rotationY: Math.PI / 2,
    kicker: "EXHIBIT 05 · 2015",
    titleLines: ["100 项心理学研究", "的重复实验"],
    name: "100 项心理学研究的重复实验",
  },
  {
    id: "chocolate-nobel-2012",
    x: 5.5,
    z: -7.4,
    kind: "chocolate",
    rotationY: -Math.PI / 2,
    kicker: "EXHIBIT 06 · 2012",
    titleLines: ["巧克力消费", "与诺贝尔奖"],
    name: "巧克力消费与诺贝尔奖",
  },
  {
    id: "berkeley-admissions-1973",
    x: -6.95,
    z: 7.7,
    kind: "berkeley",
    rotationY: Math.PI / 2,
    kicker: "EXHIBIT 07 · 1973",
    titleLines: ["伯克利招生", "汇总与分系"],
    name: "1973 年伯克利研究生招生与汇总录取率",
    scale: 0.8,
  },
  {
    id: "semmelweis-handwashing-1847",
    x: 6.95,
    z: 7.7,
    kind: "semmelweis",
    rotationY: -Math.PI / 2,
    kicker: "EXHIBIT 08 · 1847",
    titleLines: ["维也纳产科诊室", "与手部清洁"],
    name: "1847 年维也纳产科诊室与手部清洁",
    scale: 0.8,
  },
];

/**
 * 交互目标判定：提示卡、E 键、点击/轻触共用同一套规则——
 * 距离 ≤ 3.6m、站在展品正面一侧、隔墙未遮挡。
 */
export const TARGET_MAX_DIST = 3.6;
/** 视线与「指向展品」方向的夹角余弦下限（约 53°），不要求准星像素级对准。 */
export const TARGET_MIN_ALIGN = 0.6;

/** 遮挡体：展龛背墙，从地面延伸到顶，水平遮挡视线。 */
const OCCLUDERS = [
  { x: -3.4, z: -1.1, hw: 2.35, hd: 0.18 },
  { x: 3.6, z: -3.5, hw: 2.35, hd: 0.18 },
];

/** 2D 线段与 AABB 是否相交（slab 法），用于隔墙遮挡判定。 */
function segmentHitsBox(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  box: { x: number; z: number; hw: number; hd: number }
): boolean {
  const dirX = bx - ax;
  const dirZ = bz - az;
  let t0 = 0;
  let t1 = 1;
  const axes: [number, number, number, number][] = [
    [ax, dirX, box.x - box.hw, box.x + box.hw],
    [az, dirZ, box.z - box.hd, box.z + box.hd],
  ];
  for (const [start, dir, min, max] of axes) {
    if (Math.abs(dir) < 1e-8) {
      if (start < min || start > max) return false;
      continue;
    }
    let ta = (min - start) / dir;
    let tb = (max - start) / dir;
    if (ta > tb) [ta, tb] = [tb, ta];
    if (ta > t0) t0 = ta;
    if (tb < t1) t1 = tb;
    if (t0 > t1) return false;
  }
  return true;
}

/**
 * 该展品此刻是否可交互：距离 ≤ 3.6m、站在展品正面一侧、隔墙未遮挡。
 * 点击/轻触的射线已保证指向，用它做最终距离与遮挡复核；
 * 提示卡与 E 键则在此基础上再叠加视线夹角。
 */
export function isExhibitInRange(id: string, camX: number, camZ: number): boolean {
  const ex = EXHIBITS.find((item) => item.id === id);
  if (!ex) return false;
  const dx = ex.x - camX;
  const dz = ex.z - camZ;
  if (Math.hypot(dx, dz) > TARGET_MAX_DIST) return false;
  // 展品正面法线 n=(sin ry, cos ry)；相机必须在正面半空间，即 (cam-ex)·n > 0。
  if (dx * Math.sin(ex.rotationY) + dz * Math.cos(ex.rotationY) >= 0) return false;
  return !OCCLUDERS.some((wall) => segmentHitsBox(camX, camZ, ex.x, ex.z, wall));
}

/**
 * 提示卡与 E 键的唯一判定源：可交互展品中取「视线最正、距离最近」的一件。
 * 距离、视线夹角与隔墙遮挡同时满足才算目标，
 * 因此面对 1 号时不会被隔墙另一侧更近的 3 号抢走。
 */
export function pickExhibitTarget(
  camX: number,
  camZ: number,
  yaw: number
): string | null {
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  let best: string | null = null;
  let bestScore = -Infinity;
  for (const ex of EXHIBITS) {
    if (!isExhibitInRange(ex.id, camX, camZ)) continue;
    const dx = ex.x - camX;
    const dz = ex.z - camZ;
    const dist = Math.hypot(dx, dz);
    if (dist < 1e-4) return ex.id;
    const align = (dx * fx + dz * fz) / dist;
    if (align < TARGET_MIN_ALIGN) continue;
    const score = align - dist * 0.12;
    if (score > bestScore) {
      bestScore = score;
      best = ex.id;
    }
  }
  return best;
}

export const OBSTACLES = [
  { x: -3.4, z: 1.2, hw: 1.65, hd: 1.25 },
  { x: 3.6, z: -1.2, hw: 1.65, hd: 1.25 },
  { x: -3.4, z: -1.1, hw: 2.35, hd: 0.18 },
  { x: 3.6, z: -3.5, hw: 2.35, hd: 0.18 },
  { x: -5.5, z: 4.6, hw: 1.1, hd: 1.42 },
  { x: 5.5, z: 4.6, hw: 1.1, hd: 1.42 },
  { x: -5.5, z: -5.4, hw: 1.1, hd: 1.42 },
  { x: 5.5, z: -7.4, hw: 1.1, hd: 1.42 },
  ...[-7.95, 7.95].flatMap((x) => [-8.52, -2.84, 2.84].map((z) => ({ x, z, hw: 0.25, hd: 0.25 }))),
  { x: 6.82, z: 2.56, hw: 0.4, hd: 0.95 },
  { x: -4.83, z: -2.27, hw: 0.95, hd: 0.4 },
  { x: 4.26, z: -4.97, hw: 0.95, hd: 0.4 },
  { x: 7.24, z: 0.57, hw: 0.5, hd: 0.5 },
  { x: 7.95, z: 9.66, hw: 0.5, hd: 0.5 },
  { x: -6.95, z: 7.7, hw: 1.05, hd: 1.35 },
  { x: 6.95, z: 7.7, hw: 1.05, hd: 1.35 },
  { x: -0.6, z: -10.4, hw: 0.85, hd: 0.72 },
];

let savedPose: Pose | null = null;

export function readSavedPose(): Pose | null {
  return savedPose;
}

export function writeSavedPose(pose: Pose) {
  savedPose = pose;
}

/**
 * 截图与回归测试用的机位参数：?pose=x,z,yaw,pitch[,height]。
 * 第五个参数用于俯瞰总览截图，正常游览时不传。
 */
export function readQueryPose(): (Pose & { height?: number }) | null {
  if (typeof window === "undefined") return null;
  const raw = new URLSearchParams(window.location.search).get("pose");
  if (!raw) return null;
  const parts = raw.split(",").map((value) => Number.parseFloat(value));
  if (parts.length < 2 || parts.slice(0, 4).some((value) => Number.isNaN(value))) return null;
  const height = parts[4];
  return {
    pos: [parts[0], Number.isNaN(height) ? EYE : height, parts[1]],
    yaw: parts[2] ?? 0,
    pitch: parts[3] ?? 0,
    height: Number.isNaN(height) ? undefined : height,
  };
}

/** 截图用的视场角覆盖：?fov=84，正常游览不传则用默认值。 */
export function readQueryFov(): number | null {
  if (typeof window === "undefined") return null;
  const raw = new URLSearchParams(window.location.search).get("fov");
  if (!raw) return null;
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) && value >= 40 && value <= 110 ? value : null;
}

export function isWebGLAvailable(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export type QualityLevel = "high" | "balanced" | "low";

const QUALITY_ORDER: QualityLevel[] = ["low", "balanced", "high"];
const QUALITY_CAP_KEY = "error-museum:quality-cap";

/** ?quality=high|balanced|low 强制画质（性能验收、截图用），此时不做任何自动调整。 */
export function readForcedQuality(): QualityLevel | null {
  if (typeof window === "undefined") return null;
  const forced = new URLSearchParams(window.location.search).get("quality");
  return forced === "high" || forced === "balanced" || forced === "low" ? forced : null;
}

/**
 * 默认关闭实时阴影：阴影贴图 + 每个材质的阴影着色器变体是加载卡顿的大头，
 * 改由 AutoContactShadows 铺假接触阴影。?shadows=on 恢复实时阴影，便于对比。
 */
export function readShadowsEnabled(): boolean {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("shadows") === "on";
}

export function lowerQuality(quality: QualityLevel): QualityLevel | null {
  const index = QUALITY_ORDER.indexOf(quality);
  return index > 0 ? QUALITY_ORDER[index - 1] : null;
}

/** 上次会话实测掉帧后记下的画质上限；读写失败（隐私模式等）一律当作没有。 */
function readQualityCap(): QualityLevel | null {
  try {
    const value = window.localStorage.getItem(QUALITY_CAP_KEY);
    return value === "high" || value === "balanced" || value === "low" ? value : null;
  } catch {
    return null;
  }
}

export function writeQualityCap(quality: QualityLevel) {
  try {
    window.localStorage.setItem(QUALITY_CAP_KEY, quality);
  } catch {
    // 存不下就只影响本次会话
  }
}

/** WebGL 实际使用的显卡名称；双显卡笔记本上浏览器常跑在核显上，以这里为准。 */
function readGpuRenderer(): string {
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") || canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return "";
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return name;
  } catch {
    return "";
  }
}

/**
 * 按设备估计能流畅运行的画质：
 * - 手机/平板、软件渲染、核显（Intel、AMD 核显、移动 GPU、MX 入门独显）、≤4 核或 ≤4GB 内存 → low
 * - 独立显卡、Apple 芯片与识别不出的显卡 → balanced（high 只能用 ?quality=high 打开）
 * 这只是起点，进入展厅后还会按实测帧率继续下调（见 MuseumExperience 的 AdaptiveQuality）。
 */
function detectDeviceQuality(coarse: boolean): QualityLevel {
  if (coarse) return "low";
  const cores = navigator.hardwareConcurrency || 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (cores <= 4 || memory <= 4) return "low";
  const gpu = readGpuRenderer().toLowerCase();
  if (/swiftshader|llvmpipe|softpipe|software|basic render/.test(gpu)) return "low";
  if (/mali|adreno|powervr|\bmx\s?\d{3}\b/.test(gpu)) return "low";
  // 独显先判：Intel Arc A 系列名称里也带 intel。
  // 独显默认 balanced：high 的 SSAO + 额外 4 路聚光阴影在 Windows（ANGLE/D3D11）上首次绘制要编译
  // 大量着色器变体，实测 RTX 4060 进入要 100 秒以上；high 仅保留给 ?quality=high。
  if (/nvidia|geforce|rtx|gtx|quadro|radeon rx|radeon pro|arc\(tm\) a\d|arc a\d/.test(gpu)) return "balanced";
  if (/intel|radeon\(tm\) graphics|radeon graphics|radeon \d{3}m|vega \d+ graphics/.test(gpu)) return "low";
  return "balanced";
}

/**
 * 启动画质：?quality= 强制值优先；否则取「设备估计」与「上次实测上限」中较低的一档。
 * 启动后不再整档升级（换贴图、重编译着色器会在游览中卡顿），只会因实测掉帧而下调。
 */
export function getQualityLevel(coarse: boolean): QualityLevel {
  if (typeof window === "undefined") return "low";
  const forced = readForcedQuality();
  if (forced) return forced;
  const device = detectDeviceQuality(coarse);
  const cap = readQualityCap();
  if (!cap) return device;
  return QUALITY_ORDER[Math.min(QUALITY_ORDER.indexOf(device), QUALITY_ORDER.indexOf(cap))];
}

export function wantsFallback(): boolean {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("fallback") === "1";
}

declare global {
  interface Window {
    __museumDebug?: {
      pos: [number, number, number];
      yaw: number;
      pitch: number;
      near: string | null;
      quality: "high" | "balanced" | "low";
      fps: number;
      calls: number;
      triangles: number;
      textures: number;
      geometries: number;
    };
    // 本次挂载的加载轨迹：overlay-shown / render-loop-started / first-painted / overlay-removed / slow-*
    __museumLoad?: {
      session: string;
      startedAt: number;
      events: { name: string; t: number }[];
    };
  }
}
