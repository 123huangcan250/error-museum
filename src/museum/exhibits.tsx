import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { QualityLevel } from "./state";
import {
  createBrassPlateTexture,
  createChocolateWrapperTexture,
  createExperimentStripTexture,
  createGlowTexture,
  createKeyboardTexture,
  createMammogramTexture,
  createMedalTexture,
  createPrevalenceGridTexture,
  createResearchCardTexture,
  createResearchTerminalTexture,
} from "./textures";
import {
  DeskLamp,
  OpenBinder,
  SchoolChair,
  SimpleBinder,
  SimpleChair,
  SimpleLamp,
  SimpleBowl,
  WoodenBowl,
  useSoftShadowTexture,
  useVelvetMaps,
  useWalnutMaps,
} from "./gallery";

const BRASS = "#c9a25c";
const DARK_BRASS = "#8a6a34";
const WALNUT = "#3a2618";

type V3 = [number, number, number];

/** 展柜顶面的柔边接触阴影，替代昂贵的实时阴影。 */
function SoftContact({
  x = 0,
  z = 0,
  size = 1.2,
  opacity = 0.5,
}: {
  x?: number;
  z?: number;
  size?: number;
  opacity?: number;
}) {
  const texture = useSoftShadowTexture();
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.006, z]}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={texture} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** Poly Haven《Wood Table Worn》1K PBR（代码中按胡桃色着色），用于实验台、阅片桌与档案柜。 */
function WalnutMaterial({
  color = WALNUT,
  roughness = 0.56,
}: {
  color?: string;
  roughness?: number;
}) {
  const { map, normalMap, roughnessMap } = useWalnutMaps();
  return (
    <meshStandardMaterial
      map={map}
      normalMap={normalMap}
      normalScale={new THREE.Vector2(0.5, 0.5)}
      roughnessMap={roughnessMap}
      color={color}
      roughness={roughness}
      metalness={0.04}
      envMapIntensity={0.9}
    />
  );
}

function BrassMaterial({ tone = BRASS, roughness = 0.3 }: { tone?: string; roughness?: number }) {
  return <meshStandardMaterial color={tone} metalness={0.9} roughness={roughness} envMapIntensity={1.5} />;
}

/** 桌上散落的纸页，用真实纸张的倾斜与堆叠增加生活感。 */
function Paper({
  texture,
  position,
  rotation = [0, 0, 0],
  size = [0.3, 0.4],
  tint = "#efe6d2",
}: {
  texture: THREE.Texture;
  position: V3;
  rotation?: V3;
  size?: [number, number];
  tint?: string;
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow>
      <planeGeometry args={size} />
      <meshStandardMaterial map={texture} color={tint} roughness={0.95} side={THREE.DoubleSide} />
    </mesh>
  );
}

function useDisposableTexture(factory: () => THREE.Texture) {
  const texture = useMemo(factory, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/* ------------------------------------------------------------------ */
/* 展品 3：2011 年九项预知实验 —— 心理学实验隔间                        */
/* ------------------------------------------------------------------ */

const CURTAIN_W = 0.82;
const CURTAIN_H = 1.8;

/** 带竖向褶皱的幕布几何：只生成一次，挂点在顶部，便于轻微摆动。 */
const CURTAIN_GEOMETRY = (() => {
  const geometry = new THREE.PlaneGeometry(CURTAIN_W, CURTAIN_H, 30, 2);
  const position = geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const u = x / CURTAIN_W + 0.5;
    position.setZ(i, Math.sin(u * Math.PI * 11) * 0.035 + Math.sin(u * Math.PI * 3) * 0.012);
  }
  geometry.computeVertexNormals();
  geometry.translate(0, -CURTAIN_H / 2, 0);
  return geometry;
})();

function VelvetCurtainMaterial() {
  const { map, normalMap, roughnessMap } = useVelvetMaps();
  return (
    <meshStandardMaterial
      map={map}
      normalMap={normalMap}
      normalScale={new THREE.Vector2(1.1, 1.1)}
      roughnessMap={roughnessMap}
      color="#8d2b31"
      roughness={0.88}
      metalness={0.02}
      side={THREE.DoubleSide}
    />
  );
}

function CurtainMaterial({ quality }: { quality: QualityLevel }) {
  if (quality === "low") {
    return <meshStandardMaterial color="#6d1f26" roughness={0.84} metalness={0.02} side={THREE.DoubleSide} />;
  }
  return <VelvetCurtainMaterial />;
}

/** 单幅酒红幕布：顶部为轴做极小幅度的摆动，避免机械感。 */
function Curtain({ x, phase, quality }: { x: number; phase: number; quality: QualityLevel }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.x = Math.sin(t * 0.45 + phase) * 0.007;
    ref.current.rotation.y = Math.sin(t * 0.32 + phase * 1.7) * 0.005;
  });
  return (
    <group ref={ref} position={[x, 1.9, -0.56]}>
      <mesh geometry={CURTAIN_GEOMETRY} castShadow receiveShadow>
        <CurtainMaterial quality={quality} />
      </mesh>
    </group>
  );
}

function CrtTerminal({ quality }: { quality: QualityLevel }) {
  const screen = useDisposableTexture(() => createResearchTerminalTexture());
  const keyboard = useDisposableTexture(() => createKeyboardTexture());
  return (
    <group position={[-0.56, 0.7425, 0.3]} rotation={[0, 0.16, 0]}>
      <mesh position={[0, 0.17, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.44, 0.34, 0.36]} />
        <meshStandardMaterial color="#cbc2ad" roughness={0.62} metalness={0.06} />
      </mesh>
      <mesh position={[0, 0.18, 0.181]}>
        <planeGeometry args={[0.35, 0.25]} />
        <meshStandardMaterial
          map={screen}
          emissiveMap={screen}
          emissive="#ffffff"
          emissiveIntensity={quality === "high" ? 0.65 : 0.42}
          roughness={0.4}
        />
      </mesh>
      <mesh position={[0, -0.005, 0.03]} castShadow>
        <boxGeometry args={[0.34, 0.03, 0.28]} />
        <meshStandardMaterial color="#b9b09c" roughness={0.6} />
      </mesh>
      <mesh position={[0.34, 0.008, 0.26]} rotation={[-Math.PI / 2, 0, 0.06]}>
        <planeGeometry args={[0.4, 0.15]} />
        <meshStandardMaterial map={keyboard} roughness={0.7} />
      </mesh>
    </group>
  );
}

function ReactionBox() {
  return (
    <group position={[0.12, 0.765, 0.32]} rotation={[0, -0.12, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.2, 0.05, 0.14]} />
        <meshStandardMaterial color="#2c2c29" roughness={0.44} metalness={0.25} />
      </mesh>
      {[
        ["#b23a32", -0.05],
        ["#3f7a55", 0.05],
      ].map(([color, x]) => (
        <mesh key={String(x)} position={[Number(x), 0.032, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.02, 0.014, 16]} />
          <meshStandardMaterial color={String(color)} roughness={0.4} metalness={0.1} />
        </mesh>
      ))}
    </group>
  );
}

export function BemModel({ quality }: { quality: QualityLevel }) {
  const strip = useDisposableTexture(() => createExperimentStripTexture());
  const glow = useDisposableTexture(() => createGlowTexture());
  const card = useDisposableTexture(() => createResearchCardTexture());

  return (
    <group>
      {/* 隔间：深胡桃木框架 + 背板 */}
      <mesh position={[0, 0.95, -0.8]} castShadow receiveShadow>
        <boxGeometry args={[1.86, 1.9, 0.06]} />
        <meshStandardMaterial color="#2a1d15" roughness={0.78} />
      </mesh>
      {[-0.93, 0.93].map((x) => (
        <mesh key={x} position={[x, 1.0, -0.66]} castShadow receiveShadow>
          <boxGeometry args={[0.1, 2.0, 0.16]} />
          <WalnutMaterial color="#2f2015" />
        </mesh>
      ))}
      <mesh position={[0, 2.0, -0.66]} castShadow receiveShadow>
        <boxGeometry args={[1.96, 0.14, 0.18]} />
        <WalnutMaterial color="#2f2015" />
      </mesh>
      <mesh position={[0, 1.9, -0.6]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.016, 0.016, 1.78, 12]} />
        <BrassMaterial roughness={0.26} />
      </mesh>

      {/* 幕布之间的暖光缝隙 */}
      <mesh position={[0, 1.02, -0.72]}>
        <planeGeometry args={[1.5, 1.6]} />
        <meshBasicMaterial map={glow} color="#ffb46f" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

      <Curtain x={-0.5} phase={0} quality={quality} />
      <Curtain x={0.5} phase={1.9} quality={quality} />

      {/* 顶部 1–9 黄铜编号条：九项实验的实体索引 */}
      <mesh position={[0, 1.99, -0.565]}>
        <planeGeometry args={[1.08, 0.115]} />
        <meshStandardMaterial map={strip} metalness={0.42} roughness={0.42} />
      </mesh>

      {/* 实验台 */}
      <group position={[-0.28, 0, 0.3]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.06, 0.045, 0.58]} />
          <WalnutMaterial />
        </mesh>
        {[
          [-0.46, -0.23],
          [0.46, -0.23],
          [-0.46, 0.23],
          [0.46, 0.23],
        ].map(([lx, lz]) => (
          <mesh key={`${lx}-${lz}`} position={[lx, 0.35, lz]} castShadow>
            <boxGeometry args={[0.045, 0.7, 0.045]} />
            <meshStandardMaterial color="#241a12" roughness={0.5} metalness={0.2} />
          </mesh>
        ))}
      </group>

      <CrtTerminal quality={quality} />
      <ReactionBox />

      {/* 数据纸页与马克杯 */}
      <Paper texture={card} position={[0.06, 0.746, 0.18]} rotation={[-Math.PI / 2, 0, 0.18]} size={[0.21, 0.29]} />
      <mesh position={[0.03, 0.79, 0.44]} castShadow>
        <cylinderGeometry args={[0.04, 0.036, 0.09, 18]} />
        <meshStandardMaterial color="#d9d2c2" roughness={0.5} />
      </mesh>

      {/* 受试者座椅：CC0 蓝色学校椅，略偏右，避免挡住终端与实验台 */}
      {quality === "low" ? (
        <SimpleChair position={[0.34, 0, 0.6]} rotation={[0, Math.PI * 0.94, 0]} />
      ) : (
        <SchoolChair
          position={[0.34, 0, 0.6]}
          rotation={[0, Math.PI * 0.94, 0]}
          fallback={<SimpleChair position={[0.34, 0, 0.6]} rotation={[0, Math.PI * 0.94, 0]} />}
        />
      )}

      <SoftContact x={0.34} z={0.6} size={0.8} opacity={0.5} />
      <SoftContact x={-0.28} z={0.32} size={1.35} opacity={0.42} />
      <SoftContact x={0} z={-0.5} size={1.9} opacity={0.4} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 展品 4：乳腺筛查阳性之后 —— 阅片室                                 */
/* ------------------------------------------------------------------ */

export function ScreeningModel({ quality }: { quality: QualityLevel }) {
  const mammogram = useDisposableTexture(() => createMammogramTexture());
  const grid = useDisposableTexture(() => createPrevalenceGridTexture());
  const card = useDisposableTexture(() => createResearchCardTexture());
  const boardPlate = useMemo(() => createBrassPlateTexture("基础比率", "每 100 人约 1 人 · 教学示意"), []);
  useEffect(() => () => boardPlate.dispose(), [boardPlate]);

  return (
    <group>
      {/* 主物件：观片灯箱 */}
      <group position={[-0.16, 0, -0.42]} rotation={[-0.045, 0, 0]}>
        <mesh position={[0, 1.24, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.04, 0.9, 0.1]} />
          <meshStandardMaterial color="#3d4347" roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[0, 1.24, 0.053]}>
          <planeGeometry args={[0.96, 0.82]} />
          <meshBasicMaterial color="#eef7fb" toneMapped={false} />
        </mesh>
        {[-0.245, 0.245].map((x) => (
          <group key={x} position={[x, 1.24, 0.06]}>
            <mesh>
              <planeGeometry args={[0.42, 0.7]} />
              <meshStandardMaterial
                map={mammogram}
                emissiveMap={mammogram}
                emissive="#ffffff"
                emissiveIntensity={quality === "low" ? 0.5 : 0.72}
                roughness={0.5}
                transparent
              />
            </mesh>
            <mesh position={[0, 0.37, 0.004]}>
              <boxGeometry args={[0.07, 0.05, 0.012]} />
              <BrassMaterial tone={DARK_BRASS} roughness={0.34} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 1.72, 0.02]} castShadow>
          <boxGeometry args={[1.1, 0.05, 0.24]} />
          <meshStandardMaterial color="#2f3438" roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.45, -0.02]} castShadow>
          <boxGeometry args={[0.1, 0.9, 0.1]} />
          <meshStandardMaterial color="#33383c" roughness={0.42} metalness={0.45} />
        </mesh>
        <mesh position={[0, 0.035, -0.02]} castShadow receiveShadow>
          <boxGeometry args={[0.52, 0.06, 0.44]} />
          <meshStandardMaterial color="#2b3033" roughness={0.4} metalness={0.5} />
        </mesh>
      </group>

      {quality !== "low" && (
        <pointLight position={[-0.16, 1.2, -0.02]} intensity={2.4} distance={2.6} decay={2} color="#cfe6f4" />
      )}

      {/* 阅片桌 */}
      <group position={[0.34, 0, 0.26]}>
        <mesh position={[0, 0.73, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.12, 0.04, 0.54]} />
          <WalnutMaterial />
        </mesh>
        {[
          [-0.5, -0.22],
          [0.5, -0.22],
          [-0.5, 0.22],
          [0.5, 0.22],
        ].map(([lx, lz]) => (
          <mesh key={`${lx}-${lz}`} position={[lx, 0.36, lz]} castShadow>
            <boxGeometry args={[0.035, 0.72, 0.035]} />
            <meshStandardMaterial color="#2c2f31" roughness={0.4} metalness={0.5} />
          </mesh>
        ))}
      </group>

      {/* 阅片报告、胶片袋与放大镜 */}
      <Paper texture={card} position={[0.18, 0.752, 0.18]} rotation={[-Math.PI / 2, 0, -0.08]} size={[0.24, 0.32]} />
      <mesh position={[0.18, 0.755, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.3, 0.22]} />
        <meshStandardMaterial map={mammogram} color="#8a8070" roughness={0.8} transparent opacity={0.85} />
      </mesh>
      <mesh position={[0.02, 0.762, 0.4]} rotation={[-Math.PI / 2, 0, 0.1]}>
        <planeGeometry args={[0.26, 0.2]} />
        <meshStandardMaterial color="#d8ceb8" roughness={0.9} />
      </mesh>
      <group position={[0.52, 0.77, 0.42]} rotation={[-Math.PI / 2, 0, 0.5]}>
        <mesh>
          <torusGeometry args={[0.07, 0.008, 10, 28]} />
          <BrassMaterial />
        </mesh>
        <mesh position={[0, 0, 0.003]}>
          <circleGeometry args={[0.064, 28]} />
          <meshPhysicalMaterial color="#dcebe8" transparent opacity={0.3} roughness={0.05} depthWrite={false} />
        </mesh>
        <mesh position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.009, 0.012, 0.16, 10]} />
          <meshStandardMaterial color="#2a1a12" roughness={0.5} />
        </mesh>
      </group>

      {quality === "low" ? (
        <SimpleLamp position={[0.86, 0.84, 0.06]} rotation={[0, Math.PI, 0]} />
      ) : (
        <DeskLamp
          position={[0.86, 0.84, 0.06]}
          rotation={[0, Math.PI, 0]}
          fallback={<SimpleLamp position={[0.86, 0.84, 0.06]} rotation={[0, Math.PI, 0]} />}
        />
      )}

      {quality === "low" ? (
        <SimpleChair position={[0.9, 0, 0.6]} rotation={[0, -Math.PI / 2, 0]} />
      ) : (
        <SchoolChair
          position={[0.9, 0, 0.6]}
          rotation={[0, -Math.PI / 2, 0]}
          fallback={<SimpleChair position={[0.9, 0, 0.6]} rotation={[0, -Math.PI / 2, 0]} />}
        />
      )}

      {/* 背板上的基础比率板：100 个点中 1 个患病，远看也能辨认 */}
      <group position={[0.72, 1.2, -1.2]}>
        <mesh position={[0, 0, -0.02]} castShadow>
          <boxGeometry args={[0.84, 0.84, 0.035]} />
          <meshStandardMaterial color="#241c15" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.002]}>
          <planeGeometry args={[0.78, 0.78]} />
          <meshStandardMaterial map={grid} roughness={0.92} />
        </mesh>
      </group>
      <mesh position={[0.72, 0.68, -1.18]}>
        <planeGeometry args={[0.56, 0.186]} />
        <meshStandardMaterial map={boardPlate} metalness={0.5} roughness={0.38} />
      </mesh>

      <SoftContact x={-0.16} z={-0.3} size={1.5} opacity={0.5} />
      <SoftContact x={0.34} z={0.28} size={1.35} opacity={0.5} />
      <SoftContact x={0.9} z={0.6} size={0.8} opacity={0.55} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 展品 5：2015 年重复一百项研究 —— 档案柜与阅读桌                      */
/* ------------------------------------------------------------------ */

const SPINE_COLORS = ["#b3a17c", "#8c4a38", "#68724f", "#4a5a6b", "#8b7f63", "#a5967a", "#6f563c", "#9c8a6a"];

function FolderWall() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => new THREE.BoxGeometry(0.088, 0.27, 0.3), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.74, metalness: 0.03 }), []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material]
  );

  useEffect(() => {
    const node = mesh.current;
    if (!node) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let index = 0;
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 20; col++) {
        dummy.position.set(-1.055 + col * 0.111, 0.275 + row * 0.3, 0);
        dummy.rotation.set(0, (((col * 7 + row * 3) % 5) - 2) * 0.008, 0);
        dummy.scale.set(1, 1 + ((col + row) % 3) * 0.012, 1);
        dummy.updateMatrix();
        node.setMatrixAt(index, dummy.matrix);
        node.setColorAt(index, color.set(SPINE_COLORS[(col + row * 3) % SPINE_COLORS.length]));
        index += 1;
      }
    }
    node.instanceMatrix.needsUpdate = true;
    if (node.instanceColor) node.instanceColor.needsUpdate = true;
  }, []);

  return <instancedMesh ref={mesh} args={[geometry, material, 100]} castShadow receiveShadow />;
}

/** 一本被缓慢抽出又归位的档案夹：只用一个动作暗示“正在核对”。 */
function PulledFolder() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime % 15;
    const smooth = (v: number) => v * v * (3 - 2 * v);
    let open = 0;
    if (t >= 5 && t < 7) open = smooth((t - 5) / 2);
    else if (t >= 7 && t < 11) open = 1;
    else if (t >= 11 && t < 14) open = 1 - smooth((t - 11) / 3);
    ref.current.position.z = open * 0.075;
  });
  return (
    <mesh ref={ref} position={[-0.05, 0.875, 0]} castShadow>
      <boxGeometry args={[0.088, 0.27, 0.3]} />
      <meshStandardMaterial color="#d8cdb4" roughness={0.66} />
    </mesh>
  );
}

function ArchiveCabinet() {
  const plate = useMemo(() => createBrassPlateTexture("一百项重复研究", "2015 · REPLICATION"), []);
  useEffect(() => () => plate.dispose(), [plate]);
  return (
    <group position={[0, 0, -0.7]}>
      <mesh position={[0, 0.86, -0.16]} receiveShadow>
        <boxGeometry args={[2.24, 1.6, 0.03]} />
        <meshStandardMaterial color="#241a12" roughness={0.82} />
      </mesh>
      {[-1.14, 1.14].map((x) => (
        <mesh key={x} position={[x, 0.86, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.07, 1.72, 0.4]} />
          <WalnutMaterial color="#33221a" />
        </mesh>
      ))}
      <mesh position={[0, 1.71, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.36, 0.07, 0.42]} />
        <WalnutMaterial color="#33221a" />
      </mesh>
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.36, 0.12, 0.42]} />
        <WalnutMaterial color="#33221a" />
      </mesh>
      {[0.12, 0.42, 0.72, 1.02, 1.32, 1.64].map((y) => (
        <mesh key={y} position={[0, y, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.022, 0.38]} />
          <WalnutMaterial color="#3a2a1e" />
        </mesh>
      ))}
      <group position={[0, 0, 0.05]}>
        <FolderWall />
        <PulledFolder />
      </group>
      <mesh position={[0, 1.66, 0.212]}>
        <planeGeometry args={[0.66, 0.22]} />
        <meshStandardMaterial map={plate} metalness={0.55} roughness={0.36} />
      </mesh>
    </group>
  );
}

export function ReplicationModel({ quality }: { quality: QualityLevel }) {
  const card = useDisposableTexture(() => createResearchCardTexture());
  return (
    <group>
      <ArchiveCabinet />

      {/* 阅读桌：正在核对的一份原始档案 */}
      <group position={[-0.08, 0, 0.42]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.24, 0.045, 0.5]} />
          <WalnutMaterial />
        </mesh>
        {[
          [-0.55, -0.19],
          [0.55, -0.19],
          [-0.55, 0.19],
          [0.55, 0.19],
        ].map(([lx, lz]) => (
          <mesh key={`${lx}-${lz}`} position={[lx, 0.35, lz]} castShadow>
            <boxGeometry args={[0.045, 0.7, 0.045]} />
            <meshStandardMaterial color="#2b2018" roughness={0.5} metalness={0.16} />
          </mesh>
        ))}
      </group>

      {/* 打开的档案夹：CC0 模型，朝向观众 */}
      <group position={[-0.16, 0.7445, 0.4]} rotation={[0, 0.06, 0]}>
        {quality === "low" ? (
          <SimpleBinder />
        ) : (
          <OpenBinder fallback={<SimpleBinder />} />
        )}
      </group>
      <Paper texture={card} position={[0.4, 0.746, 0.32]} rotation={[-Math.PI / 2, 0, -0.15]} size={[0.22, 0.29]} />
      <Paper texture={card} position={[0.45, 0.75, 0.3]} rotation={[-Math.PI / 2, 0, 0.06]} size={[0.22, 0.29]} />
      <mesh position={[0.42, 0.752, 0.52]} rotation={[-Math.PI / 2, 0, 0.4]}>
        <planeGeometry args={[0.16, 0.02]} />
        <meshStandardMaterial color="#1e1a16" roughness={0.4} />
      </mesh>

      {/* 阅读灯：暖光落在摊开的档案上，让“正在核对”有实感 */}
      {quality === "low" ? (
        <SimpleLamp position={[0.4, 0.83, 0.18]} rotation={[0, Math.PI * 0.78, 0]} />
      ) : (
        <DeskLamp
          position={[0.4, 0.83, 0.18]}
          rotation={[0, Math.PI * 0.78, 0]}
          fallback={<SimpleLamp position={[0.4, 0.83, 0.18]} rotation={[0, Math.PI * 0.78, 0]} />}
        />
      )}

      {quality === "low" ? (
        <SimpleChair position={[0.72, 0, 0.4]} rotation={[0, -Math.PI * 0.46, 0]} />
      ) : (
        <SchoolChair
          position={[0.72, 0, 0.4]}
          rotation={[0, -Math.PI * 0.46, 0]}
          fallback={<SimpleChair position={[0.72, 0, 0.4]} rotation={[0, -Math.PI * 0.46, 0]} />}
        />
      )}

      <SoftContact x={0} z={-0.6} size={2.4} opacity={0.5} />
      <SoftContact x={-0.08} z={0.44} size={1.5} opacity={0.5} />
      <SoftContact x={0.72} z={0.4} size={0.8} opacity={0.55} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 展品 6：巧克力与诺贝尔奖 —— 黄铜天平                                */
/* ------------------------------------------------------------------ */

/** 带纵向棱脊的可可荚，用球体径向变形得到，而不是几个球拼起来。 */
const COCOA_POD_GEOMETRY = (() => {
  const geometry = new THREE.SphereGeometry(0.058, 24, 18);
  const position = geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const theta = Math.atan2(z, x);
    const ridge = 1 + Math.cos(theta * 5) * 0.1;
    position.setX(i, x * ridge);
    position.setZ(i, z * ridge);
    position.setY(i, y * 1.55);
  }
  geometry.computeVertexNormals();
  return geometry;
})();

function CocoaPod({
  position,
  rotation = [0, 0, Math.PI / 2],
  scale = 1,
}: {
  position: V3;
  rotation?: V3;
  scale?: number;
}) {
  return (
    <mesh geometry={COCOA_POD_GEOMETRY} position={position} rotation={rotation} scale={scale} castShadow>
      <meshStandardMaterial color="#7c3c17" roughness={0.52} metalness={0.02} />
    </mesh>
  );
}

/** 黄铜天平：极缓慢的横梁摆动，是展厅里唯一持续运动的物件。 */
function Balance({ quality }: { quality: QualityLevel }) {
  const beam = useRef<THREE.Group>(null);
  const barWrapper = useDisposableTexture(() => createChocolateWrapperTexture());
  const medal = useDisposableTexture(() => createMedalTexture());
  useFrame((state) => {
    if (!beam.current) return;
    beam.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.5) * 0.012;
  });
  const column = useMemo(
    () => [
      new THREE.Vector2(0.058, 0),
      new THREE.Vector2(0.05, 0.03),
      new THREE.Vector2(0.034, 0.07),
      new THREE.Vector2(0.024, 0.5),
      new THREE.Vector2(0.026, 0.9),
      new THREE.Vector2(0.034, 0.95),
      new THREE.Vector2(0.02, 0.97),
    ],
    []
  );
  const panGeometry = useMemo(() => {
    const points = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.05, 0.004),
      new THREE.Vector2(0.13, 0.014),
      new THREE.Vector2(0.148, 0.026),
    ];
    return new THREE.LatheGeometry(points, 36);
  }, []);
  useEffect(() => () => panGeometry.dispose(), [panGeometry]);

  return (
    <group position={[-0.34, 0, 0.02]}>
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.17, 0.2, 0.06, 40]} />
        <meshStandardMaterial color="#2a1b12" roughness={0.42} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.064, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.135, 0.165, 44]} />
        <BrassMaterial />
      </mesh>
      <mesh position={[0, 0.06, 0]} castShadow>
        <latheGeometry args={[column, 32]} />
        <BrassMaterial roughness={0.3} />
      </mesh>
      {[0.1, 0.9].map((y) => (
        <mesh key={y} position={[0, y, 0]} castShadow>
          <torusGeometry args={[y > 0.5 ? 0.03 : 0.05, 0.01, 10, 28]} />
          <BrassMaterial tone={DARK_BRASS} roughness={0.36} />
        </mesh>
      ))}

      <group ref={beam} position={[0, 1.02, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.9, 0.026, 0.03]} />
          <BrassMaterial roughness={0.26} />
        </mesh>
        <mesh position={[0, -0.055, 0]} castShadow>
          <boxGeometry args={[0.007, 0.09, 0.007]} />
          <BrassMaterial tone={DARK_BRASS} />
        </mesh>
        {[-0.45, 0.45].map((x) => (
          <mesh key={x} position={[x, -0.01, 0]} castShadow>
            <sphereGeometry args={[0.022, 16, 12]} />
            <BrassMaterial />
          </mesh>
        ))}
        {[-0.42, 0.42].map((x) =>
          [-0.05, 0.05].map((z) => (
            <mesh key={`${x}-${z}`} position={[x, -0.235, z]} castShadow>
              <cylinderGeometry args={[0.0035, 0.0035, 0.44, 6]} />
              <BrassMaterial tone={DARK_BRASS} roughness={0.4} />
            </mesh>
          ))
        )}
        {[-0.42, 0.42].map((x) => (
          <group key={x} position={[x, -0.455, 0]}>
            <mesh geometry={panGeometry} receiveShadow>
              <BrassMaterial roughness={0.34} />
            </mesh>
            <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.145, 0.007, 8, 36]} />
              <BrassMaterial tone={DARK_BRASS} roughness={0.34} />
            </mesh>
          </group>
        ))}

        {/* 左盘：巧克力排（包装为教学示意，非真实商品） */}
        <group position={[-0.42, -0.43, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.24, 0.03, 0.13]} />
            <meshStandardMaterial color="#c9bda8" roughness={0.45} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.017, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.235, 0.125]} />
            <meshStandardMaterial map={barWrapper} roughness={0.7} />
          </mesh>
          <mesh position={[0.09, -0.012, 0.05]} rotation={[0, 0.3, 0]} castShadow>
            <sphereGeometry args={[0.016, 10, 8]} />
            <meshStandardMaterial color="#4a2a17" roughness={0.5} />
          </mesh>
        </group>

        {/* 右盘：通用奖章示意，不是任何奖项的复制品 */}
        <group position={[0.42, -0.43, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.1, 0.1, 0.009, 32]} />
            <BrassMaterial tone="#b08a45" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.097, 32]} />
            <meshStandardMaterial map={medal} metalness={0.6} roughness={0.34} />
          </mesh>
        </group>
      </group>

      {quality === "high" && (
        <pointLight position={[0.1, 1.5, 0.5]} intensity={0.8} distance={2.2} decay={2} color="#ffd8a6" />
      )}
    </group>
  );
}

export function ChocolateModel({ quality }: { quality: QualityLevel }) {
  const wrapper = useDisposableTexture(() => createChocolateWrapperTexture());
  const plate = useMemo(() => createBrassPlateTexture("两项国家指标", "相关 · 因果 · 教学示意"), []);
  useEffect(() => () => plate.dispose(), [plate]);
  const beans = useMemo(() => new THREE.SphereGeometry(0.012, 10, 8), []);
  const beanMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#4a2a17", roughness: 0.5 }), []);
  const beanMesh = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const node = beanMesh.current;
    if (!node) return;
    const dummy = new THREE.Object3D();
    const spots: V3[] = [
      [0.62, 0.075, 0.1],
      [0.72, 0.08, 0.12],
      [0.8, 0.074, 0.09],
      [0.68, 0.09, 0.2],
      [0.78, 0.082, 0.22],
      [0.6, 0.078, 0.2],
      [0.86, 0.08, 0.16],
      [0.7, 0.07, 0.26],
      [0.3, 0.012, 0.42],
      [0.36, 0.012, 0.5],
      [0.24, 0.012, 0.52],
      [0.15, 0.012, 0.45],
    ];
    spots.forEach(([x, y, z], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(i * 0.6, i * 0.9, i * 0.4);
      dummy.scale.set(1.2, 0.85, 1);
      dummy.updateMatrix();
      node.setMatrixAt(i, dummy.matrix);
    });
    node.instanceMatrix.needsUpdate = true;
  }, []);
  useEffect(() => () => {
    beans.dispose();
    beanMaterial.dispose();
  }, [beans, beanMaterial]);

  return (
    <group>
      <Balance quality={quality} />

      {quality === "low" ? (
        <SimpleBowl position={[0.72, 0.004, 0.16]} />
      ) : (
        <WoodenBowl position={[0.72, 0.004, 0.16]} fallback={<SimpleBowl position={[0.72, 0.004, 0.16]} />} />
      )}
      <CocoaPod position={[0.68, 0.085, 0.14]} rotation={[0.2, 0.4, Math.PI / 2]} scale={0.92} />
      <CocoaPod position={[0.79, 0.083, 0.2]} rotation={[0.1, -0.5, Math.PI / 2]} scale={0.86} />
      <CocoaPod position={[0.73, 0.082, 0.22]} rotation={[-0.15, 1.1, Math.PI / 2]} scale={0.8} />

      <instancedMesh ref={beanMesh} args={[beans, beanMaterial, 12]} castShadow receiveShadow />

      {/* 斜靠的巧克力排：包装为教学示意，标签面朝向观众 */}
      <group position={[0.26, 0.082, 0.44]} rotation={[0.42, 0.5, 0.06]}>
        <mesh castShadow>
          <boxGeometry args={[0.26, 0.032, 0.145]} />
          <meshStandardMaterial color="#2a1710" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.255, 0.14]} />
          <meshStandardMaterial map={wrapper} roughness={0.7} />
        </mesh>
      </group>

      {/* 平放的第二排，强化“巧克力”这一主题物 */}
      <group position={[0.44, 0.018, 0.54]} rotation={[0, 0.36, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.24, 0.03, 0.135]} />
          <meshStandardMaterial color="#2a1710" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.017, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.235, 0.13]} />
          <meshStandardMaterial map={wrapper} roughness={0.7} />
        </mesh>
      </group>

      <mesh position={[0.02, 1.22, -1.2]}>
        <planeGeometry args={[0.6, 0.2]} />
        <meshStandardMaterial map={plate} metalness={0.55} roughness={0.36} />
      </mesh>

      <SoftContact x={-0.34} z={0.02} size={1.15} opacity={0.14} />
    </group>
  );
}
