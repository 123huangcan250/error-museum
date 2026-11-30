import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { QualityLevel } from "./state";
import { createBrassPlateTexture, createContactShadowTexture, createEntryPlateTexture, createGlowTexture } from "./textures";
import { BemModel, ChocolateModel, ReplicationModel, ScreeningModel } from "./exhibits";

type IslandKind = "bem" | "screening" | "replication" | "chocolate";

const BRASS = "#c9a25c";

interface PlinthSpec {
  width: number;
  depth: number;
  height: number;
  color: string;
  trim: string;
  backdrop: string;
  wash: string;
}

/**
 * 3–6 号展品的展台尺寸按各自主物件重新配比：
 * 基座只负责承托，背墙退到 1.44 m，让观众先看到物件轮廓。
 */
const SPECS: Record<IslandKind, PlinthSpec> = {
  bem: { width: 2.62, depth: 2.0, height: 0.22, color: "#3a403b", trim: BRASS, backdrop: "#2b3a33", wash: "#ffb46f" },
  screening: { width: 2.56, depth: 1.94, height: 0.22, color: "#565b60", trim: "#9aa4aa", backdrop: "#2f3b3c", wash: "#cfe6f4" },
  replication: { width: 2.92, depth: 1.74, height: 0.2, color: "#6b4a30", trim: BRASS, backdrop: "#37352c", wash: "#ffe0b0" },
  chocolate: { width: 2.44, depth: 1.82, height: 0.26, color: "#33241a", trim: "#d8b878", backdrop: "#392b1f", wash: "#ffc98c" },
};

function roundedShape(width: number, depth: number, radius: number) {
  const shape = new THREE.Shape();
  const w = width / 2;
  const d = depth / 2;
  shape.moveTo(-w + radius, -d);
  shape.lineTo(w - radius, -d);
  shape.quadraticCurveTo(w, -d, w, -d + radius);
  shape.lineTo(w, d - radius);
  shape.quadraticCurveTo(w, d, w - radius, d);
  shape.lineTo(-w + radius, d);
  shape.quadraticCurveTo(-w, d, -w, d - radius);
  shape.lineTo(-w, -d + radius);
  shape.quadraticCurveTo(-w, -d, -w + radius, -d);
  return shape;
}

function Plinth({ spec }: { spec: PlinthSpec }) {
  const geometry = useMemo(() => {
    const shape = roundedShape(spec.width, spec.depth, 0.06);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: spec.height,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.012,
      bevelSegments: 2,
      curveSegments: 6,
    });
    geo.rotateX(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }, [spec]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <group>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial color={spec.color} roughness={0.46} metalness={0.12} />
      </mesh>
      {/* 台面黄铜压边 */}
      <mesh position={[0, spec.height + 0.003, spec.depth / 2 - 0.04]} castShadow>
        <boxGeometry args={[spec.width - 0.1, 0.008, 0.024]} />
        <meshStandardMaterial color={spec.trim} metalness={0.9} roughness={0.26} />
      </mesh>
      {/* 台沿暖色灯带：只做发光条，不额外增加实时光源 */}
      <mesh position={[0, spec.height - 0.022, spec.depth / 2 + 0.002]}>
        <boxGeometry args={[spec.width - 0.28, 0.01, 0.008]} />
        <meshBasicMaterial color="#ffd9a0" toneMapped={false} transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, 0.024, spec.depth / 2 + 0.002]}>
        <boxGeometry args={[spec.width - 0.34, 0.008, 0.006]} />
        <meshBasicMaterial color="#ffc98c" toneMapped={false} transparent opacity={0.35} />
      </mesh>
    </group>
  );
}

/** 低矮背墙：给主物件一个深色衬底和轮廓，而不是一整面文字墙。 */
function Backwall({ spec, glow }: { spec: PlinthSpec; glow: THREE.Texture }) {
  return (
    <group position={[0, 0, -1.32]}>
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[spec.width * 0.94, 1.44, 0.1]} />
        <meshStandardMaterial color={spec.backdrop} roughness={0.84} />
      </mesh>
      <mesh position={[0, 0.05, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[spec.width * 0.94 + 0.1, 0.1, 0.18]} />
        <meshStandardMaterial color="#171310" roughness={0.74} />
      </mesh>
      <mesh position={[0, 1.455, 0.005]} castShadow>
        <boxGeometry args={[spec.width * 0.94 + 0.06, 0.05, 0.14]} />
        <meshStandardMaterial color={BRASS} metalness={0.6} roughness={0.36} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (spec.width * 0.47 - 0.03), 0.74, 0.045]}>
          <boxGeometry args={[0.024, 1.3, 0.016]} />
          <meshStandardMaterial color={BRASS} metalness={0.55} roughness={0.4} />
        </mesh>
      ))}
      {/* 柔和的洗墙光，让背墙有层次而不抢主体 */}
      <mesh position={[0, 0.86, 0.056]}>
        <planeGeometry args={[Math.min(1.8, spec.width * 0.8), 1.2]} />
        <meshBasicMaterial
          map={glow}
          color={spec.wash}
          transparent
          opacity={0.3}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/** 展品重点灯：暖色聚光 + 冷色环境补光。 */
function ExhibitLights({ quality, cool }: { quality: QualityLevel; cool?: boolean }) {
  const key = useRef<THREE.SpotLight>(null);
  const keyTarget = useRef<THREE.Object3D>(null);
  useEffect(() => {
    if (key.current && keyTarget.current) key.current.target = keyTarget.current;
  }, []);
  return (
    <>
      <spotLight
        ref={key}
        position={[-0.95, 4.9, 1.5]}
        angle={0.42}
        penumbra={0.85}
        intensity={quality === "low" ? 145 : 245}
        distance={9}
        decay={2}
        color={cool ? "#dcecf6" : "#ffcf94"}
        castShadow={quality === "high"}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0002}
        shadow-normalBias={0.025}
        shadow-radius={6}
      />
      <object3D ref={keyTarget} position={[0, 1.05, 0]} />
    </>
  );
}

function NearRing({ near, reducedMotion }: { near: boolean; reducedMotion: boolean }) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!ring.current) return;
    const material = ring.current.material as THREE.MeshBasicMaterial;
    const pulse = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 2.2) * 0.08;
    material.opacity = near ? 0.5 + pulse : 0.12;
  });
  return (
    <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0.1]}>
      <ringGeometry args={[1.62, 1.66, 80]} />
      <meshBasicMaterial color="#e6b96d" transparent opacity={0.12} depthWrite={false} />
    </mesh>
  );
}

export default function IslandExhibit({
  kind,
  kicker,
  titleLines,
  near,
  reducedMotion,
  quality,
}: {
  kind: IslandKind;
  kicker: string;
  titleLines: string[];
  near: boolean;
  reducedMotion: boolean;
  quality: QualityLevel;
}) {
  const spec = SPECS[kind];
  const contact = useMemo(() => createContactShadowTexture(), []);
  const glow = useMemo(() => createGlowTexture(), []);
  const entry = useMemo(() => createEntryPlateTexture(kicker), [kicker]);
  const plate = useMemo(
    () => createBrassPlateTexture(titleLines.join(" · "), kicker),
    [kicker, titleLines]
  );
  useEffect(
    () => () => {
      contact.dispose();
      glow.dispose();
      entry.dispose();
      plate.dispose();
    },
    [contact, glow, entry, plate]
  );

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]}>
        <planeGeometry args={[3.8, 3.2]} />
        <meshBasicMaterial map={contact} transparent opacity={0.55} depthWrite={false} />
      </mesh>

      <Plinth spec={spec} />
      <Backwall spec={spec} glow={glow} />
      <ExhibitLights quality={quality} cool={kind === "screening"} />

      <group position={[0, spec.height, 0]}>
        {kind === "bem" && <BemModel quality={quality} />}
        {kind === "screening" && <ScreeningModel quality={quality} />}
        {kind === "replication" && <ReplicationModel quality={quality} />}
        {kind === "chocolate" && <ChocolateModel quality={quality} />}
      </group>

      {/* 基座正面：小型黄铜展名牌 */}
      <mesh position={[0, spec.height * 0.52, spec.depth / 2 + 0.002]}>
        <planeGeometry args={[0.56, 0.18]} />
        <meshStandardMaterial map={plate} metalness={0.5} roughness={0.4} />
      </mesh>

      {/* 台面右前角：倾斜的入口铜牌，提示可以走近并进入 */}
      <group position={[spec.width / 2 - 0.42, spec.height, spec.depth / 2 - 0.3]} rotation={[0, -0.14, 0]}>
        <mesh position={[0, 0.032, -0.03]} castShadow>
          <boxGeometry args={[0.3, 0.064, 0.14]} />
          <meshStandardMaterial color={BRASS} metalness={0.82} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.092, 0.01]} rotation={[-0.55, 0, 0]} castShadow>
          <boxGeometry args={[0.42, 0.24, 0.012]} />
          <meshStandardMaterial color="#3a2c1a" metalness={0.35} roughness={0.46} />
        </mesh>
        <mesh position={[0, 0.092, 0.0175]} rotation={[-0.55, 0, 0]}>
          <planeGeometry args={[0.4, 0.225]} />
          <meshStandardMaterial
            map={entry}
            emissiveMap={entry}
            emissive="#ffffff"
            emissiveIntensity={near ? 0.14 : 0.06}
            metalness={0.32}
            roughness={0.48}
          />
        </mesh>
      </group>

      <NearRing near={near} reducedMotion={reducedMotion} />
    </group>
  );
}
