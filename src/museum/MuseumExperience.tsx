import {
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  Suspense,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { SSAOPass } from "three/addons/postprocessing/SSAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { Link, useNavigate } from "react-router-dom";
import Room, { HallQuickProxy } from "./Room";
import ThemeWall from "./ThemeWall";
import Exhibit from "./Exhibit";
import IslandExhibit from "./IslandExhibit";
import AutoContactShadows from "./AutoContactShadows";
import HistoricalFrame from "./HistoricalFrame";
import PlayerController from "./PlayerController";
import Joystick from "./Joystick";
import FallbackLobby from "./FallbackLobby";
import OpeningSequence from "./OpeningSequence";
import { useCoarsePointer, useReducedMotion } from "./hooks";
import {
  EXHIBITS,
  SPAWN,
  getQualityLevel,
  lowerQuality,
  readForcedQuality,
  readShadowsEnabled,
  writeQualityCap,
  readQueryFov,
  type QualityLevel,
  isWebGLAvailable,
  wantsFallback,
  type MuseumInputState,
  type ExhibitKind,
} from "./state";

type IslandKind = "bem" | "screening" | "replication" | "chocolate";

// 同一页面会话内只播一次开场；案例页返回展厅时不再重复 18s。
let openingPlayed = false;

const ISLAND_KINDS = new Set<ExhibitKind>(["bem", "screening", "replication", "chocolate"]);

function isIslandKind(kind: ExhibitKind): kind is IslandKind {
  return ISLAND_KINDS.has(kind);
}

function EnvironmentLighting({ quality }: { quality: QualityLevel }) {
  const { gl, scene } = useThree();
  // 必须在首次绘制前写入 scene.environment：若放到 useEffect（首帧之后），
  // 全部受光材质会因 envMap 变化而重新编译一遍，冷启动会多出约 8–9 秒。
  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const environment = new RoomEnvironment();
    const target = pmrem.fromScene(environment, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.14;
    environment.dispose();
    pmrem.dispose();
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene]);
  useLayoutEffect(() => {
    scene.environmentIntensity = quality === "low" ? 0.14 : quality === "balanced" ? 0.2 : 0.26;
  }, [scene, quality]);
  return null;
}

/**
 * 内容全部挂进场景后先并行预编译着色器，再恢复渲染并宣布就绪。
 * 不这样做的话，第一次 gl.render 会逐个同步编译上百个着色器程序（场景灯多，
 * 每个程序都很大），主线程一卡几十秒，开场动画也跟着掉帧。
 * compileAsync 借助 KHR_parallel_shader_compile 在后台线程并行编译，主线程保持空闲。
 * 编译期间用 HoldRender 接管渲染（R3F 只要有 priority > 0 的 useFrame 就不再自己调用
 * gl.render），否则任何一帧都会把尚未编译完的程序拿去同步编译。画质变化时同样先预编译。
 * high 画质整场景经 SSAO 渲染到半浮点离屏目标，程序变体（无色调映射、线性输出）
 * 与直接画到屏幕不同，所以预编译时先绑定一个同类离屏目标。
 */
function HoldRender() {
  useFrame(() => undefined, 1);
  return null;
}

/**
 * 场景材质签名：网格数量 + 每个网格所用材质的 id。
 * 不看 material.version：three.js 编译「透明 + 双面」材质时会自己翻转 side 并标记
 * needsUpdate，每编译一次 version 就变，用它做签名会陷入「编译→签名变→再编译」的死循环；
 * 有动画的材质也会每帧标记 needsUpdate。
 */
function sceneSignature(scene: THREE.Scene) {
  let meshes = 0;
  let materials = 0;
  scene.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh && !(node as THREE.Points).isPoints) return;
    meshes += 1;
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (material) materials = (materials * 31 + material.id) % 2147483647;
    }
  });
  return meshes * 2147483647 + materials;
}

/**
 * 内层 Suspense（展厅建筑、装饰画框、雕像）可能晚于外层就绪，挂进场景时又会带来一批新材质；
 * 历史照片等贴图异步加载完成后也会换材质。因此每 0.25 秒检查一次材质签名，
 * 一旦变化就再暂停渲染、补一轮预编译；已编译过的程序走缓存，补编译只处理新增部分。
 * 只有在编译完成且签名稳定时才宣布就绪，开场交接因此不会落在一轮大编译之前。
 */
function SceneContentSignal({ onReady, quality }: { onReady: () => void; quality: QualityLevel }) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const [compiling, setCompiling] = useState(true);
  const compilingRef = useRef(true);
  const compiledMeshes = useRef(-1);
  const sinceCheck = useRef(0);
  const announced = useRef(false);
  const alive = useRef(true);
  const compileNow = useCallback(function compile() {
    compilingRef.current = true;
    setCompiling(true);
    const started = performance.now();
    compiledMeshes.current = sceneSignature(scene);
    const offscreen = quality === "high"
      ? new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })
      : null;
    const previousTarget = gl.getRenderTarget();
    if (offscreen) gl.setRenderTarget(offscreen);
    // compile() 在 compileAsync 内同步执行，程序参数此刻就已按当前渲染目标确定。
    const pending = gl.compileAsync(scene, camera);
    if (offscreen) gl.setRenderTarget(previousTarget);
    pending
      .catch(() => undefined)
      .then(() => {
        offscreen?.dispose();
        if (!alive.current) return;
        recordLoadEvent(`shaders-compiled-${Math.round(performance.now() - started)}ms`);
        // 编译期间又有新内容挂进来：继续补编译，暂不宣布就绪。
        if (sceneSignature(scene) !== compiledMeshes.current) {
          compile();
          return;
        }
        compilingRef.current = false;
        setCompiling(false);
        if (!announced.current) {
          announced.current = true;
          onReady();
        }
      });
  }, [gl, scene, camera, quality, onReady]);

  useLayoutEffect(() => {
    alive.current = true;
    announced.current = false;
    compileNow();
    return () => {
      alive.current = false;
    };
  }, [compileNow]);

  useFrame((_, delta) => {
    sinceCheck.current += delta;
    if (compilingRef.current || sinceCheck.current < 0.25) return;
    sinceCheck.current = 0;
    if (sceneSignature(scene) !== compiledMeshes.current) compileNow();
  });

  return compiling ? <HoldRender /> : null;
}

/**
 * 实测帧率看门狗：每 2 秒取一次平均帧率，连续两次低于 45 fps 才上报，
 * 避免转身、首次看到某件展品时的单次编译尖峰触发降级。
 * 标签页切到后台再切回时清零重新热身；其余长帧一律计入——
 * 设备真慢时正是这些长帧，丢掉就永远不会降级。
 * resetKey 变化（刚降过一档）后重新热身 2 秒再计。
 */
function AdaptiveQuality({ active, resetKey, onSlow }: { active: boolean; resetKey: string; onSlow: (fps: number) => void }) {
  const time = useRef(0);
  const frames = useRef(0);
  const warmup = useRef(2);
  const badWindows = useRef(0);
  useEffect(() => {
    const reset = () => {
      time.current = 0;
      frames.current = 0;
      warmup.current = 2;
      badWindows.current = 0;
    };
    reset();
    document.addEventListener("visibilitychange", reset);
    return () => document.removeEventListener("visibilitychange", reset);
  }, [resetKey, active]);
  useFrame((_, delta) => {
    if (!active || document.visibilityState !== "visible") return;
    if (warmup.current > 0) {
      warmup.current -= delta;
      return;
    }
    time.current += delta;
    frames.current += 1;
    if (time.current < 2) return;
    const fps = frames.current / time.current;
    time.current = 0;
    frames.current = 0;
    badWindows.current = fps < 45 ? badWindows.current + 1 : 0;
    if (badWindows.current >= 2) {
      badWindows.current = 0;
      warmup.current = 2;
      onSlow(fps);
    }
  });
  return null;
}

function PostProcessing() {
  const { gl, scene, camera, size } = useThree();
  const dpr = useThree((state) => state.viewport.dpr);
  const composer = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(size.width, size.height, { type: THREE.HalfFloatType, samples: 4 });
    const result = new EffectComposer(gl, target);
    result.addPass(new RenderPass(scene, camera));
    const ao = new SSAOPass(scene, camera, size.width, size.height, 16);
    ao.kernelRadius = 2.1;
    ao.minDistance = 0.0008;
    ao.maxDistance = 0.042;
    result.addPass(ao);
    result.addPass(new OutputPass());
    return result;
  }, [gl, scene, camera]);
  useEffect(() => {
    // 降分辨率时 composer 不会自动跟随渲染器的像素比，需要手动同步。
    composer.setPixelRatio(dpr);
    composer.setSize(size.width, size.height);
  }, [composer, size, dpr]);
  useEffect(() => () => {
    composer.passes.forEach((pass) => pass.dispose());
    composer.dispose();
  }, [composer]);
  useFrame((_, delta) => composer.render(delta), 1);
  return null;
}

function DebugStats({ quality, onFrame }: { quality: QualityLevel; onFrame?: () => void }) {
  const { gl } = useThree();
  const elapsed = useRef(0);
  const frames = useRef(0);
  useFrame((_, delta) => {
    // useFrame 在本次 gl.render 之前执行，只能说明渲染循环已启动，
    // 不代表画面已出现在屏幕上；遮罩退场交给 SceneReadySignal 确认。
    onFrame?.();
    elapsed.current += delta;
    frames.current += 1;
    if (elapsed.current >= 1) {
      window.__museumDebug = {
        ...(window.__museumDebug ?? { pos: [...SPAWN], yaw: 0, pitch: 0, near: null }),
        quality,
        fps: Math.round(frames.current / elapsed.current),
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        textures: gl.info.memory.textures,
        geometries: gl.info.memory.geometries,
      };
      elapsed.current = 0;
      frames.current = 0;
    }
    gl.info.reset();
  });
  return null;
}

function recordLoadEvent(name: string) {
  window.__museumLoad?.events.push({ name, t: performance.now() });
}

// 等画面真正被绘制出来再宣布就绪：useFrame 在渲染前执行，若在回调里直接
// 隐藏遮罩，遮罩会在 4–7 秒的着色器编译长任务之前消失，用户看到的仍是黑画布。
// 这里等 gl.render 真正跑完（info.render.frame 递增）并再过一个合成帧后才回调。
function SceneReadySignal({ onVisible }: { onVisible: () => void }) {
  const { gl } = useThree();
  const baseline = useRef<number | null>(null);
  const advancedTicks = useRef(0);
  const done = useRef(false);

  // 不用 rAF 自调度：窗口被遮挡/主线程长任务期间排队中的 rAF 可能丢失，
  // 会让遮罩永久不消失。改为复用 R3F 的 useFrame 循环逐帧检查：
  // gl.info.render.frame 在 renderer.render 内部递增，下一次 useFrame 能看到它，
  // 说明上一帧确实完整绘制过；再连续观察两帧，确保画面已提交到屏幕。
  useFrame(() => {
    if (done.current) return;
    const frame = gl.info.render.frame;
    if (baseline.current === null) {
      baseline.current = frame;
      return;
    }
    if (frame <= baseline.current) return;
    advancedTicks.current += 1;
    if (advancedTicks.current >= 2) {
      done.current = true;
      onVisible();
    }
  });
  return null;
}

class SceneBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error("Museum scene failed:", error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function MuseumInner() {
  const reducedMotion = useReducedMotion();
  const coarse = useCoarsePointer();
  // 按设备估计启动画质（核显/手机 → low，独显及其他 → balanced），再由 AdaptiveQuality 按实测帧率下调：
  // 先降到 1 倍分辨率，再关 SSAO，仍低于 30 fps 才整档降级并记住，下次直接从低一档启动。
  // ?quality= 强制值用于性能验收，此时不做任何自动调整。
  const qualityForced = useMemo(() => readForcedQuality() !== null, []);
  const shadowsEnabled = useMemo(() => readShadowsEnabled(), []);
  const [quality, setQuality] = useState<QualityLevel>(() => getQualityLevel(coarse));
  const realShadows = quality !== "low" && shadowsEnabled;
  const [dprCapped, setDprCapped] = useState(false);
  const [ssaoOff, setSsaoOff] = useState(false);
  const [, startQualityTransition] = useTransition();
  const navigate = useNavigate();

  const fallbackReason = useMemo<"unsupported" | "manual" | null>(() => {
    if (wantsFallback()) return "manual";
    if (!isWebGLAvailable()) return "unsupported";
    return null;
  }, []);
  const hFov = useMemo(() => readQueryFov() ?? 66, []);

  const input = useRef<MuseumInputState>({
    keys: new Set<string>(),
    joystick: { x: 0, y: 0 },
    lookDelta: { x: 0, y: 0 },
  });

  const [nearId, setNearId] = useState<string | null>(null);
  const nearRef = useRef<string | null>(null);
  const [fading, setFading] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [stalled, setStalled] = useState(false);
  // 加载态：等“首个真实画面”“展厅建筑”和“B-17 模型”都就绪后才退场，
  // 避免提前宣告就绪，也避免 B-17 首次编译落在遮罩退场之后。
  const [painted, setPainted] = useState(false);
  const [fullSceneReady, setFullSceneReady] = useState(false);
  const [hallReady, setHallReady] = useState(false);
  const [b17Ready, setB17Ready] = useState(quality === "low");
  const [sceneReady, setSceneReady] = useState(false);
  // 只由真实 VictorianHall 模型 + 当前画质所需贴图在首次绘制前发出；Proxy 永不触发。
  const [hallModelReady, setHallModelReady] = useState(false);
  const [loadPhase, setLoadPhase] = useState<"loading" | "slow">("loading");
  // 开场动效与真实加载并行：完整走完且完整展厅就绪（openingReady）后才交接。
  const introOff = useMemo(
    () => new URLSearchParams(window.location.search).get("intro") === "off",
    []
  );
  const [openingDone, setOpeningDone] = useState(() => openingPlayed || introOff);
  const [openingClosed, setOpeningClosed] = useState(false);
  const openingDoneRef = useRef(openingPlayed || introOff);
  // HallQuickProxy 的 onReady 会让 sceneReady 立刻为真，且它在内外两层 Suspense 里
  // 都可能是 fallback；fullSceneReady 也不能证明真实大厅 GLB 已就绪。
  // 开场交接必须额外等待 hallModelReady（仅真实 VictorianHall 发出）。
  const openingReady = sceneReady && fullSceneReady && hallModelReady;
  const sceneRootRef = useRef<HTMLDivElement>(null);
  const framesSeen = useRef(0);
  const sessionId = useRef(`${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);

  const handleFrame = useCallback(() => {
    if (framesSeen.current === 0) recordLoadEvent("render-loop-started");
    framesSeen.current += 1;
  }, []);
  const handleSceneVisible = useCallback(() => {
    recordLoadEvent("first-painted");
    setPainted(true);
  }, []);
  const handleHallReady = useCallback(() => {
    recordLoadEvent("hall-ready");
    setHallReady(true);
  }, []);
  const handleHallModelReady = useCallback(() => {
    recordLoadEvent("hall-model-ready");
    setHallModelReady(true);
  }, []);
  const handleFullSceneReady = useCallback(() => {
    recordLoadEvent("low-scene-ready");
    setFullSceneReady(true);
  }, []);
  const handleB17Ready = useCallback(() => {
    recordLoadEvent("b17-ready");
    setB17Ready(true);
  }, []);
  const handleOpeningDone = useCallback(() => {
    if (openingDoneRef.current) return;
    openingDoneRef.current = true;
    openingPlayed = true;
    recordLoadEvent("opening-finished");
    setOpeningDone(true);
  }, []);

  // 三个条件都满足后再等两个合成帧，确保包含展厅建筑与 B-17 的画面已经提交到屏幕。
  useEffect(() => {
    if (!painted || !hallReady || !b17Ready || sceneReady) return;
    let cancelled = false;
    requestAnimationFrame(() => {
      if (cancelled) return;
      requestAnimationFrame(() => {
        if (cancelled) return;
        recordLoadEvent("ready");
        setSceneReady(true);
      });
    });
    return () => { cancelled = true; };
  }, [painted, hallReady, b17Ready, sceneReady]);

  // 开场与加载并行：动画走完、且完整展厅真实就绪后才退场；否则停在标题静帧等待。
  // 这里必须等 openingReady（含 fullSceneReady），不能只看 sceneReady，
  // 否则会退场到尚未替换掉的 HallQuickProxy 简化骨架。
  useEffect(() => {
    if (!openingDone || !openingReady || openingClosed) return;
    recordLoadEvent("opening-handoff");
    const timer = window.setTimeout(() => {
      recordLoadEvent("overlay-removed");
      setOpeningClosed(true);
      sceneRootRef.current?.focus({ preventScroll: true });
    }, reducedMotion ? 120 : 900);
    return () => window.clearTimeout(timer);
  }, [openingDone, openingClosed, openingReady, reducedMotion]);

  // 掉帧时按代价从小到大逐级降：分辨率 → SSAO → 整档画质。
  // 前两步只改渲染参数，无需重新加载贴图或编译着色器；整档降级会有一次短暂编译，
  // 因此只在仍明显卡顿（< 36 fps）时才做，并记下上限供下次启动直接使用。
  const handleSlowFrames = useCallback((fps: number) => {
    if (!dprCapped && window.devicePixelRatio > 1.01) {
      recordLoadEvent("adapt-dpr-1");
      setDprCapped(true);
      return;
    }
    if (quality === "high" && !ssaoOff) {
      recordLoadEvent("adapt-ssao-off");
      setSsaoOff(true);
      return;
    }
    if (fps >= 36) return;
    const next = lowerQuality(quality);
    if (!next) return;
    recordLoadEvent(`adapt-quality-${next}`);
    writeQualityCap(next);
    startQualityTransition(() => setQuality(next));
  }, [dprCapped, quality, ssaoOff, startQualityTransition]);

  // 每次挂载记录新的加载轨迹；并清掉上次会话（案例页返回展厅时）残留的
  // __museumDebug，避免任何逻辑或外部工具误读旧帧统计。
  useLayoutEffect(() => {
    window.__museumDebug = undefined;
    window.__museumLoad = { session: sessionId.current, startedAt: performance.now(), events: [] };
    recordLoadEvent("overlay-shown");
  }, []);

  const handleNear = useCallback((id: string | null) => {
    nearRef.current = id;
    setNearId(id);
  }, []);

  const activate = useCallback(
    (id: string | null) => {
      if (!id || !input.current.requestActivate) return;
      // 三个通道（E 键、提示卡按钮、点击/轻触）都先经同一几何判定复核。
      if (input.current.resolveTarget && !input.current.resolveTarget(id)) return;
      setFading(true);
      window.setTimeout(
        () => input.current.requestActivate?.(id),
        reducedMotion ? 0 : 70
      );
    },
    [reducedMotion]
  );

  const handleEnter = useCallback(
    (id: string) => {
      navigate(`/case/${id}`);
    },
    [navigate]
  );

  useEffect(() => {
    // 开场遮罩在场时不接管键盘，避免吞掉跳过按钮的 Space/Enter，也避免误触发展品。
    if (!openingClosed) return;
    const down = (e: KeyboardEvent) => {
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(
          e.code
        )
      ) {
        e.preventDefault();
      }
      input.current.keys.add(e.code);
      if ((e.code === "KeyE" || e.code === "Enter") && nearRef.current) {
        activate(nearRef.current);
      }
    };
    const up = (e: KeyboardEvent) => {
      input.current.keys.delete(e.code);
    };
    const blur = () => input.current.keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [activate, openingClosed]);

  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      input.current.lookDelta.x += e.clientX - d.x;
      input.current.lookDelta.y += e.clientY - d.y;
      d.x = e.clientX;
      d.y = e.clientY;
    };
    const end = (e: PointerEvent) => {
      if (drag.current?.id === e.pointerId) drag.current = null;
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, []);

  // 看门狗只看“本次挂载”的帧计数，不读 window.__museumDebug：
  // 案例页返回展厅时该对象仍保留上次会话的 calls，会被误判成“已经渲染”。
  // 12 秒没有任何帧 → 判定加载较慢，保留遮罩并给出文字展厅出口；
  // 不自动降级，避免把慢资源/慢设备误判成失败，同时保证不会永久卡在无出口的遮罩上。
  // 计时以 openingReady 为准：Proxy 让 sceneReady 提前为真不算数，完整内容未就绪仍需提示。
  useEffect(() => {
    if (fallbackReason || openingReady) return;
    const zeroFrameTimer = window.setTimeout(() => {
      if (framesSeen.current === 0) {
        recordLoadEvent("slow-zero-frame");
        setLoadPhase("slow");
      }
    }, 12000);
    const notReadyTimer = window.setTimeout(() => {
      if (!openingReady) {
        recordLoadEvent("slow-not-ready");
        setLoadPhase("slow");
      }
    }, 20000);
    return () => {
      window.clearTimeout(zeroFrameTimer);
      window.clearTimeout(notReadyTimer);
    };
  }, [fallbackReason, openingReady]);

  if (fallbackReason || stalled) {
    return <FallbackLobby reason={fallbackReason ?? "error"} />;
  }

  const nearExhibit = EXHIBITS.find((e) => e.id === nearId) ?? null;
  const dpr: number | [number, number] = dprCapped
    ? 1
    : quality === "high" ? [1, 1.5] : quality === "balanced" ? [1, 1.4] : [1, 1.15];

  return (
    <div
      ref={sceneRootRef}
      tabIndex={-1}
      className="relative h-[100svh] w-full select-none overflow-hidden bg-grotto-950 outline-none"
      style={{ touchAction: "none", overscrollBehavior: "none" }}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("[data-museum-ui]")) return;
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      }}
    >
      <Canvas
        dpr={dpr}
        camera={{ fov: hFov, near: 0.05, far: 70, position: SPAWN }}
        gl={{ antialias: quality !== "low", powerPreference: "high-performance" }}
        shadows={realShadows ? { type: THREE.PCFSoftShadowMap } : false}
        performance={{ min: 0.6 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = quality === "low" ? 1.02 : 0.96;
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.info.autoReset = false;
        }}
      >
        <EnvironmentLighting quality={quality} />
        <DebugStats quality={quality} onFrame={handleFrame} />
        <AdaptiveQuality
          active={openingClosed && !qualityForced}
          resetKey={`${quality}|${dprCapped}|${ssaoOff}`}
          onSlow={handleSlowFrames}
        />
        <SceneReadySignal onVisible={handleSceneVisible} />
        <PlayerController
          input={input}
          onNear={handleNear}
          onEnter={handleEnter}
          reducedMotion={reducedMotion}
          initialYaw={coarse ? -0.32 : -0.46}
        />
        <Suspense fallback={<HallQuickProxy onReady={handleHallReady} />}>
        <SceneContentSignal onReady={handleFullSceneReady} quality={quality} />
        {/* 没有实时阴影时，用一次绘制的柔和贴片给落地物体补“落地感”。 */}
        <AutoContactShadows active={!realShadows && fullSceneReady} />
        {/* SSAO 自己调用渲染，须等预编译完成（fullSceneReady）后再挂载。 */}
        {quality === "high" && !ssaoOff && fullSceneReady && <PostProcessing />}
        <Room
          reducedMotion={reducedMotion}
          quality={quality}
          onHallReady={handleHallReady}
          onHallModelReady={handleHallModelReady}
        />
        <ThemeWall quality={quality} />
        {EXHIBITS.map((ex) =>
          ex.imageId ? (
            <HistoricalFrame
              key={`frame-${ex.id}`}
              imageId={ex.imageId}
              x={ex.x}
              z={ex.z - 2.18}
              quality={quality}
            />
          ) : null
        )}
        {[
          { imageId: "berkeley-oaks-1900", x: -8.18, z: 5.72, rotationY: Math.PI / 2 },
          { imageId: "berkeley-library-1903", x: -8.18, z: 9.62, rotationY: Math.PI / 2 },
          { imageId: "semmelweis-portrait-1860", x: 8.18, z: 5.72, rotationY: -Math.PI / 2 },
          { imageId: "vienna-general-hospital-1787", x: 8.18, z: 9.62, rotationY: -Math.PI / 2 },
        ].map((frame) => (
          <HistoricalFrame
            key={`extra-frame-${frame.imageId}`}
            imageId={frame.imageId}
            x={frame.x}
            z={frame.z}
            rotationY={frame.rotationY}
            scale={0.6}
            quality={quality}
          />
        ))}
        {EXHIBITS.map((ex) => {
          if (!isIslandKind(ex.kind)) {
            return (
              <Exhibit
                key={ex.id}
                id={ex.id}
                x={ex.x}
                z={ex.z}
                kind={ex.kind}
                kicker={ex.kicker}
                titleLines={ex.titleLines}
                rotationY={ex.rotationY}
                scale={ex.scale}
                near={nearId === ex.id}
                reducedMotion={reducedMotion}
                quality={quality}
                onSelect={activate}
                onModelReady={ex.kind === "plane" ? handleB17Ready : undefined}
              />
            );
          }
          return (
            <group
              key={ex.id}
              position={[ex.x, 0, ex.z]}
              rotation={[0, ex.rotationY, 0]}
              onClick={(event) => {
                event.stopPropagation();
                if (event.delta <= 8) activate(ex.id);
              }}
              onPointerOver={() => { document.body.style.cursor = "pointer"; }}
              onPointerOut={() => { document.body.style.cursor = ""; }}
            >
              <IslandExhibit
                kind={ex.kind}
                kicker={ex.kicker}
                titleLines={ex.titleLines}
                near={nearId === ex.id}
                reducedMotion={reducedMotion}
                quality={quality}
              />
            </group>
          );
        })}
        </Suspense>
      </Canvas>

      {/* 开场与真实加载并行；动画走完且完整展厅就绪（openingReady）后才交接。 */}
      {!openingClosed && (
        <OpeningSequence
          reducedMotion={reducedMotion}
          sceneReady={openingReady}
          slow={loadPhase === "slow"}
          done={openingDone}
          onDone={handleOpeningDone}
          onFallback={() => setStalled(true)}
        />
      )}

      {/* Top chrome */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-4 sm:p-6">
        <div>
          <div className="plaque text-[10px] tracking-[0.24em] sm:text-[11px]">
            THE MUSEUM OF ERRORS IN REASONING
          </div>
          <h1 className="font-serif text-lg text-parchment-100 sm:text-2xl">
            错误博物馆 · 统计思维展厅
          </h1>
        </div>
        <div data-museum-ui className="pointer-events-auto flex gap-2">
          <Link
            to="/practice"
            className="whitespace-nowrap rounded-sm border border-amber-glow-500/50 bg-grotto-900/70 px-2.5 py-1.5 text-[11px] text-amber-glow-400 no-underline backdrop-blur-sm transition hover:border-plaque-gold/60 sm:text-xs"
          >
            虚构练习
          </Link>
          <Link
            to="/hall/statistics-hall"
            className="whitespace-nowrap rounded-sm border border-grotto-600 bg-grotto-900/70 px-2.5 py-1.5 text-[11px] text-parchment-200 no-underline backdrop-blur-sm transition hover:border-plaque-gold/60 sm:text-xs"
          >
            文字展厅
          </Link>
          <button
            type="button"
            onClick={() => setHelpOpen((v) => !v)}
            aria-label="操作帮助"
            className="h-7 w-7 rounded-full border border-grotto-600 bg-grotto-900/70 text-xs text-parchment-200 backdrop-blur-sm transition hover:border-plaque-gold/60"
          >
            ?
          </button>
        </div>
      </div>

      {/* Crosshair */}
      {!coarse && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-parchment-200/45" />
      )}

      {/* Desktop hint */}
      <div className="pointer-events-none absolute bottom-4 left-1/2 z-10 hidden w-max -translate-x-1/2 rounded-full border border-grotto-700/60 bg-grotto-950/60 px-3 py-1 text-[11px] text-grotto-300 backdrop-blur-sm sm:block">
        WASD / 方向键 行走 · 按住拖动观察 · 靠近按 E 进入
      </div>

      {/* Mobile hint */}
      <div className="pointer-events-none absolute left-1/2 top-[70px] z-10 w-max max-w-[92vw] -translate-x-1/2 rounded-full border border-grotto-700/60 bg-grotto-950/60 px-3 py-1 text-center text-[10px] text-grotto-300 backdrop-blur-sm sm:hidden">
        左下摇杆移动 · 拖动屏幕观察 · 走近后轻触展品进入
      </div>

      {/* Joystick */}
      {coarse && (
        <div className="absolute bottom-5 left-5 z-20">
          <Joystick input={input} />
        </div>
      )}

      {/* Near prompt */}
      {nearExhibit && !helpOpen && (
        <div
          data-museum-ui
          className="pointer-events-auto absolute bottom-24 left-1/2 z-20 w-[min(92vw,420px)] -translate-x-1/2 rounded-md border border-plaque-gold-dim/50 bg-grotto-900/85 p-3 backdrop-blur-sm sm:bottom-6 sm:left-auto sm:right-6 sm:w-[360px] sm:translate-x-0"
        >
          <div className="plaque text-[10px] tracking-[0.18em]">EXHIBIT IN RANGE</div>
          <div className="mt-0.5 font-serif text-base text-parchment-100">
            {nearExhibit.name}
          </div>
          <button
            type="button"
            onClick={() => activate(nearExhibit.id)}
            className="mt-2 w-full rounded-sm border border-amber-glow-500/70 bg-amber-glow-500/20 px-3 py-2 text-sm font-semibold text-amber-glow-400 transition hover:bg-amber-glow-500/30"
          >
            进入展品{coarse ? "" : "（E）"}
          </button>
        </div>
      )}

      {/* Help panel */}
      {helpOpen && (
        <div
          data-museum-ui
          className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-md border border-plaque-gold-dim/50 bg-grotto-900/95 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="plaque text-[11px] tracking-[0.2em]">HOW TO VISIT</div>
            <h2 className="mt-1 font-serif text-xl text-parchment-100">参观指引</h2>
            <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-parchment-300">
              <li>桌面：WASD 或方向键行走，Shift 加速。</li>
              <li>观察：按住鼠标左键拖动视角。</li>
              <li>进入展品：走近展台，按 E 或点击展品。</li>
              <li>手机：左下摇杆行走，拖动屏幕观察，轻触展品进入。</li>
              <li>展品内可随时返回博物馆，位置会被记住。</li>
            </ul>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="mt-4 w-full rounded-sm border border-grotto-600 bg-grotto-800/60 py-2 text-sm text-parchment-200 transition hover:border-plaque-gold/60"
            >
              继续参观
            </button>
          </div>
        </div>
      )}

      {/* Fade for scene transition */}
      <div
        className="pointer-events-none absolute inset-0 z-40 bg-black"
        style={{
          opacity: fading ? 1 : 0,
          transition: `opacity ${reducedMotion ? 80 : 420}ms ease`,
        }}
      />
    </div>
  );
}

export default function MuseumExperience() {
  return (
    <SceneBoundary fallback={<FallbackLobby reason="error" />}>
      <MuseumInner />
    </SceneBoundary>
  );
}
