import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { QualityLevel } from "./state";

/**
 * 主题墙：挂在入口视线正对的右侧清水砖墙（world x≈8.5）上，位于两根铸铁柱之间、
 * 装饰画框（z=-6.1 / 3.8）之外的空白砖面。面向 -X（朝向展厅中轴与入口）。
 *
 * 英文主标题逐字为 "Science is driven by mistakes"（分两行排印，不改动任何字词）；
 * 中文副题为项目自身的策展阐释，不署名、不加引号，避免被误读为名人引语。
 * 字体只使用系统自带的 Georgia / 宋体（Songti SC / SimSun），不引入外部字体或素材。
 */

const WALL_X = 8.5;
const CENTER_Y = 2.18;
const CENTER_Z = -0.25;
const PANEL_W = 4.5;
const PANEL_H = 1.23;

const SERIF = 'Georgia, "Songti SC", "SimSun", "Times New Roman", serif';
const CJK_SERIF = '"Songti SC", "SimSun", Georgia, serif';
const BRASS = "#b08a4f";

function createThemeTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 560;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");

  // 深绿底色与中央暖光晕：与展龛背墙同色系，但更暗，让米白字有足够对比。
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#27372d");
  bg.addColorStop(0.55, "#1d2b23");
  bg.addColorStop(1, "#131e18");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W / 2, H * 0.38, 60, W / 2, H * 0.42, W * 0.6);
  glow.addColorStop(0, "rgba(255,214,150,0.10)");
  glow.addColorStop(1, "rgba(255,214,150,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 细颗粒（确定性伪随机），让大面积深色不显得塑料。
  let seed = 20261130;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 1100; i++) {
    const alpha = 0.012 + rand() * 0.022;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,236,196,${alpha})` : `rgba(0,0,0,${alpha * 1.5})`;
    ctx.fillRect(rand() * W, rand() * H, 1 + rand() * 2, 1 + rand() * 2);
  }

  // 双线黄铜内框（绘制在贴图里，避免额外的几何体）。
  ctx.strokeStyle = "rgba(176,138,79,0.55)";
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, W - 60, H - 60);
  ctx.strokeStyle = "rgba(176,138,79,0.22)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(46, 46, W - 92, H - 92);

  const fitFont = (text: string, size: number, maxWidth: number, weight = "500") => {
    let current = size;
    ctx.font = `${weight} ${current}px ${SERIF}`;
    while (ctx.measureText(text).width > maxWidth && current > 40) {
      current -= 2;
      ctx.font = `${weight} ${current}px ${SERIF}`;
    }
    return current;
  };

  const engLine1 = "Science is driven";
  const engLine2 = "by mistakes";
  const maxTextWidth = W - 300;
  const size1 = fitFont(engLine1, 168, maxTextWidth);
  const size2 = fitFont(engLine2, 168, maxTextWidth);
  const size = Math.min(size1, size2);

  const drawEmbossed = (text: string, x: number, y: number, font: string) => {
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.font = font;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillText(text, x, y + 4);
    ctx.fillStyle = "rgba(255,246,226,0.16)";
    ctx.fillText(text, x, y - 2);
    ctx.fillStyle = "#f3e8d2";
    ctx.fillText(text, x, y);
  };

  const engFont = `500 ${size}px ${SERIF}`;
  drawEmbossed(engLine1, W / 2, 205, engFont);
  drawEmbossed(engLine2, W / 2, 368, engFont);

  // 分隔线 + 中央小菱形。
  ctx.strokeStyle = "rgba(201,169,106,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.32, 422);
  ctx.lineTo(W * 0.48, 422);
  ctx.moveTo(W * 0.52, 422);
  ctx.lineTo(W * 0.68, 422);
  ctx.stroke();
  ctx.fillStyle = "rgba(201,169,106,0.75)";
  ctx.save();
  ctx.translate(W / 2, 422);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-4, -4, 8, 8);
  ctx.restore();

  // 中文：项目自身的阐释，配极小号「策展说明」，明确不是引语。
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(201,169,106,0.86)";
  ctx.font = `400 26px ${CJK_SERIF}`;
  ctx.fillText("策 展 说 明", W / 2, 466);

  ctx.fillStyle = "#e0cda8";
  ctx.font = `500 58px ${CJK_SERIF}`;
  ctx.fillText("科学在发现与纠正错误中前进", W / 2, 530);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export default function ThemeWall({ quality }: { quality: QualityLevel }) {
  const texture = useMemo(() => createThemeTexture(), []);
  useEffect(() => () => texture.dispose(), [texture]);

  const light = useRef<THREE.SpotLight>(null);
  const target = useRef<THREE.Object3D>(null);
  useEffect(() => {
    if (light.current && target.current) light.current.target = target.current;
  }, []);

  const frameZ = 0.084;

  return (
    <group position={[WALL_X, CENTER_Y, CENTER_Z]} rotation={[0, -Math.PI / 2, 0]}>
      {/* 与墙面之间的深色垫板，形成一圈浅阴影，让铭牌“浮”在砖墙上。 */}
      <mesh position={[0, 0, 0.028]}>
        <boxGeometry args={[PANEL_W + 0.14, PANEL_H + 0.14, 0.055]} />
        <meshStandardMaterial color="#0f1713" roughness={0.88} metalness={0.04} />
      </mesh>

      {/* 铭牌本体（深绿底板），正面再覆文字贴图。 */}
      <mesh position={[0, 0, 0.064]}>
        <boxGeometry args={[PANEL_W + 0.04, PANEL_H + 0.04, 0.032]} />
        <meshStandardMaterial color="#1d2a23" roughness={0.7} metalness={0.08} />
      </mesh>

      {/* 黄铜外框：四根细条。 */}
      {[
        { position: [0, PANEL_H / 2 + 0.055, frameZ] as const, args: [PANEL_W + 0.14, 0.05, 0.06] as const },
        { position: [0, -PANEL_H / 2 - 0.055, frameZ] as const, args: [PANEL_W + 0.14, 0.05, 0.06] as const },
        { position: [PANEL_W / 2 + 0.055, 0, frameZ] as const, args: [0.05, PANEL_H + 0.06, 0.06] as const },
        { position: [-PANEL_W / 2 - 0.055, 0, frameZ] as const, args: [0.05, PANEL_H + 0.06, 0.06] as const },
      ].map((bar, index) => (
        <mesh key={index} position={bar.position}>
          <boxGeometry args={bar.args} />
          <meshStandardMaterial color={BRASS} metalness={0.78} roughness={0.34} />
        </mesh>
      ))}

      {/* 文字面。面朝 -X，UP 正常，不会镜像。 */}
      <mesh position={[0, 0, frameZ + 0.002]}>
        <planeGeometry args={[PANEL_W, PANEL_H]} />
        <meshStandardMaterial
          map={texture}
          emissiveMap={texture}
          emissive="#ffffff"
          emissiveIntensity={quality === "low" ? 0.18 : 0.12}
          roughness={0.92}
          metalness={0}
        />
      </mesh>

      {/* 黄铜画灯：一根横管 + 两侧短臂 + 暖色发光条。 */}
      <mesh position={[0, PANEL_H / 2 + 0.1, 0.19]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.03, 0.03, 3.3, 20]} />
        <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.28} />
      </mesh>
      {[-1.15, 1.15].map((x) => (
        <mesh key={x} position={[x, PANEL_H / 2 + 0.1, 0.095]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.016, 0.016, 0.19, 12]} />
          <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0, PANEL_H / 2 + 0.086, 0.19]}>
        <boxGeometry args={[3.2, 0.016, 0.05]} />
        <meshBasicMaterial color="#ffdca8" toneMapped={false} />
      </mesh>

      {/* 暖色射灯：只照铭牌，不投影，低画质下减弱。 */}
      <spotLight
        ref={light}
        position={[0, PANEL_H / 2 + 1.02, 1.12]}
        angle={0.62}
        penumbra={0.92}
        intensity={quality === "low" ? 6 : 14}
        distance={5.2}
        decay={2}
        color="#ffd2a0"
      />
      <object3D ref={target} position={[0, -0.05, 0.09]} />
    </group>
  );
}
