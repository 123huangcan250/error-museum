import { Suspense, useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader, type ThreeEvent } from "@react-three/fiber";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as THREE from "three";
import {
  createAircraftSkinTexture,
  createBallotTexture,
  createBerkeleyAggregateChart,
  createBerkeleyDepartmentChart,
  createBrassPlateTexture,
  createContactShadowTexture,
  createMagazineCoverTexture,
  createPlaqueTexture,
} from "./textures";
import { ArmChair, ClosedBinder, DeskLamp, SimpleBinder, SimpleChair, SimpleLamp, useVelvetMaps } from "./gallery";
import { BerkeleyDeskAsset, ChartBoard, FoldedLinen, WardBed, WardChair, WardWashStand } from "./exhibit78Props";
import type { ExhibitKind, QualityLevel } from "./state";
import { IMAGE_URLS } from "../data/imageAssets";
import woodDiff from "../assets/textures/wood_floor_diff_1k.webp";
import woodNormal from "../assets/textures/wood_floor_nor_gl_1k.webp";
import woodRough from "../assets/textures/wood_floor_rough_1k.webp";
import marbleDiff from "../assets/textures/marble_01_diff_2k.webp";
import marbleNormal from "../assets/textures/marble_01_nor_gl_2k.webp";
import marbleRough from "../assets/textures/marble_01_rough_2k.webp";
import marbleAo from "../assets/textures/marble_01_ao_2k.webp";
import marbleDiff1k from "../assets/textures/marble_01_diff_1k.webp";
import marbleNormal1k from "../assets/textures/marble_01_nor_gl_1k.webp";
import marbleRough1k from "../assets/textures/marble_01_rough_1k.webp";
import marbleAo1k from "../assets/textures/marble_01_ao_1k.webp";

interface Props {
  id: string;
  x: number;
  z: number;
  kind: ExhibitKind;
  kicker: string;
  titleLines: string[];
  rotationY?: number;
  scale?: number;
  near: boolean;
  reducedMotion: boolean;
  quality: QualityLevel;
  onSelect: (id: string) => void;
  /** B-17 GLB 挂载完成后通知外层，用于把它的首次编译挡在加载遮罩之后。 */
  onModelReady?: () => void;
}

const BRASS = "#c9a25c";
const WALNUT = "#3b2518";

const blockCache = new Map<string, THREE.ExtrudeGeometry>();
function roundedBlock(width: number, height: number, depth: number) {
  const key = `${width}-${height}-${depth}`;
  const cached = blockCache.get(key);
  if (cached) return cached;
  const radius = Math.min(0.055, height * 0.25);
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2 + radius, -height / 2);
  shape.lineTo(width / 2 - radius, -height / 2);
  shape.quadraticCurveTo(width / 2, -height / 2, width / 2, -height / 2 + radius);
  shape.lineTo(width / 2, height / 2 - radius);
  shape.quadraticCurveTo(width / 2, height / 2, width / 2 - radius, height / 2);
  shape.lineTo(-width / 2 + radius, height / 2);
  shape.quadraticCurveTo(-width / 2, height / 2, -width / 2, height / 2 - radius);
  shape.lineTo(-width / 2, -height / 2 + radius);
  shape.quadraticCurveTo(-width / 2, -height / 2, -width / 2 + radius, -height / 2);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 4 });
  geometry.translate(0, 0, -depth / 2);
  if (geometry.getAttribute("uv")) geometry.setAttribute("uv1", geometry.getAttribute("uv"));
  blockCache.set(key, geometry);
  return geometry;
}

function CarvedCabinet({ position }: { position: [number, number, number] }) {
  const { scene } = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}assets/models/GothicCabinet_01/GothicCabinet_01_2k.gltf`);
  const model = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });
    return copy;
  }, [scene]);
  return <primitive object={model} position={position} scale={0.36} />;
}

function MarbleMaterial({ textures, color = "#7f7567" }: { textures: THREE.Texture[]; color?: string }) {
  return <meshStandardMaterial map={textures[0]} normalMap={textures[1]} normalScale={new THREE.Vector2(0.24, 0.24)} roughnessMap={textures[2]} aoMap={textures[3]} aoMapIntensity={0.65} color={color} roughness={0.58} metalness={0.06} />;
}

function GlassMaterial({ opacity }: { opacity: number }) {
  return <meshPhysicalMaterial color="#e9f4f1" transparent opacity={opacity} transmission={0} thickness={0.012} ior={1.52} roughness={0.032} metalness={0.04} clearcoat={1} clearcoatRoughness={0.05} envMapIntensity={2.6} specularIntensity={1.4} depthWrite={false} side={THREE.DoubleSide} />;
}

function PaperSheet({
  texture,
  position,
  rotation = [0, 0, 0],
  size = [0.68, 0.46],
}: {
  texture: THREE.Texture;
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: [number, number];
}) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, rotation[2]]} castShadow>
      <planeGeometry args={size} />
      <meshStandardMaterial map={texture} roughness={0.94} side={THREE.DoubleSide} />
    </mesh>
  );
}

function CrateModel({ position, rotation = [0, 0, 0] }: { position: [number, number, number]; rotation?: [number, number, number] }) {
  const { scene } = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}assets/models/old-military-crate/old_military_crate_1k.gltf`);
  const model = useMemo(() => {
    const copy = scene.clone(true);
    for (const child of [...copy.children]) {
      if (child.name.includes("_b") || child.name.includes("cloth")) child.removeFromParent();
    }
    copy.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        node.castShadow = true;
        node.receiveShadow = true;
        const material = node.material as THREE.MeshStandardMaterial;
        material.color.set("#d9c3a2");
        material.roughness = 0.82;
        material.metalness = 0.08;
        material.needsUpdate = true;
      }
    });
    return copy;
  }, [scene]);
  return <primitive object={model} position={position} rotation={rotation} scale={0.72} />;
}

function PollModel({ quality }: { quality: QualityLevel }) {
  const surfaces = useLoader(THREE.TextureLoader, [woodDiff, woodNormal, woodRough, IMAGE_URLS["roosevelt-rally-1936"]]);
  useMemo(() => {
    const [diffuse, normal, rough, photo] = surfaces;
    diffuse.colorSpace = THREE.SRGBColorSpace;
    photo.colorSpace = THREE.SRGBColorSpace;
    for (const texture of [diffuse, normal, rough]) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(0.8, 0.8);
      texture.anisotropy = 8;
    }
  }, [surfaces]);
  const cover = useMemo(() => createMagazineCoverTexture(surfaces[3]), [surfaces]);
  const ballot = useMemo(() => createBallotTexture(), []);
  useEffect(() => () => {
    cover.dispose();
    ballot.dispose();
  }, [cover, ballot]);

  return (
    <group position={[0, 1.12, 0]}>
      {/* A sloped archival lectern with layered, printed ballots. */}
      <group position={[-0.52, 0.35, 0.05]} rotation={[0.65, 0.18, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.92, 0.055, 0.7]} />
          <meshStandardMaterial map={surfaces[0]} normalMap={surfaces[1]} roughnessMap={surfaces[2]} color={WALNUT} roughness={0.62} />
        </mesh>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} position={[(i % 3) * 0.006, 0.036 + i * 0.006, (i % 2) * 0.005]} rotation={[0, (i - 3) * 0.008, 0]}>
            <boxGeometry args={[0.79, 0.004, 0.57]} />
            <meshStandardMaterial color={i % 2 ? "#d7c7a4" : "#e5d6b5"} roughness={0.96} />
          </mesh>
        ))}
        <mesh position={[0, 0.084, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.79, 0.57]} />
          <meshStandardMaterial map={ballot} color="#c4b696" roughness={0.95} />
        </mesh>
        <mesh position={[0, -0.22, -0.18]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[0.07, 0.42, 0.07]} />
          <meshStandardMaterial color={WALNUT} roughness={0.55} />
        </mesh>
      </group>

      {/* Period magazine cover built on a real 1936 campaign photograph. */}
      <group position={[-0.56, 0.56, -0.4]} rotation={[-0.06, 0.14, 0]}>
        <mesh position={[0, 0, -0.02]} castShadow>
          <boxGeometry args={[0.56, 0.76, 0.03]} />
          <meshStandardMaterial color="#2f2418" roughness={0.7} />
        </mesh>
        <mesh>
          <planeGeometry args={[0.52, 0.71]} />
          <meshStandardMaterial map={cover} roughness={0.86} />
        </mesh>
        {[-0.265, 0.265].map((x) => (
          <mesh key={x} position={[x, 0, -0.018]}>
            <boxGeometry args={[0.008, 0.75, 0.026]} />
            <meshStandardMaterial color="#d9c8a5" roughness={0.94} />
          </mesh>
        ))}
      </group>

      {quality === "low" ? (
        <group position={[0.52, 0.24, -0.08]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.66, 0.48, 0.54]} />
            <meshStandardMaterial map={surfaces[0]} normalMap={surfaces[1]} roughnessMap={surfaces[2]} color="#7b563b" roughness={0.66} />
          </mesh>
          <mesh position={[0, 0.265, 0]} rotation={[0, 0, -0.045]} castShadow>
            <boxGeometry args={[0.7, 0.055, 0.58]} />
            <meshStandardMaterial map={surfaces[0]} normalMap={surfaces[1]} roughnessMap={surfaces[2]} color="#8a6245" roughness={0.62} />
          </mesh>
        </group>
      ) : (
        <CrateModel position={[0.56, 0, -0.04]} rotation={[0, -0.32, 0]} />
      )}

      <PaperSheet texture={ballot} position={[0.17, 0.023, 0.5]} rotation={[0, 0, -0.2]} size={[0.55, 0.34]} />
      <PaperSheet texture={ballot} position={[0.11, 0.014, 0.46]} rotation={[0, 0, 0.08]} size={[0.55, 0.34]} />

      {/* Magnifier and pencil give the display a readable, human-scale detail. */}
      <group position={[-0.2, 0.08, 0.49]} rotation={[-Math.PI / 2, 0, 0.4]}>
        <mesh>
          <torusGeometry args={[0.105, 0.012, 10, 32]} />
          <meshStandardMaterial color={BRASS} metalness={0.92} roughness={0.18} envMapIntensity={1.8} />
        </mesh>
        <mesh position={[0, 0, -0.004]}>
          <circleGeometry args={[0.095, 32]} />
          <meshPhysicalMaterial color="#c5d5d2" transparent opacity={0.24} roughness={0.05} depthWrite={false} />
        </mesh>
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[0.018, 0.024, 0.23, 12]} />
          <meshStandardMaterial color="#2b1a12" roughness={0.5} />
        </mesh>
      </group>
      <mesh position={[0.67, 0.035, 0.43]} rotation={[Math.PI / 2, 0, 0.65]}>
        <cylinderGeometry args={[0.012, 0.012, 0.48, 8]} />
        <meshStandardMaterial color="#b78736" roughness={0.65} />
      </mesh>
    </group>
  );
}

function BerkeleyModel({ quality }: { quality: QualityLevel }) {
  const [ceremony] = useLoader(THREE.TextureLoader, [
    IMAGE_URLS["berkeley-groundbreaking-1900"],
  ]);
  const velvet = useVelvetMaps();
  useMemo(() => {
    ceremony.colorSpace = THREE.SRGBColorSpace;
  }, [ceremony]);

  const aggregateChart = useMemo(() => createBerkeleyAggregateChart(), []);
  const departmentChart = useMemo(() => createBerkeleyDepartmentChart(), []);
  const deskPlate = useMemo(
    () => createBrassPlateTexture("研究生招生办公室", "1973 · BERKELEY"),
    []
  );
  useEffect(
    () => () => {
      aggregateChart.dispose();
      departmentChart.dispose();
      deskPlate.dispose();
    },
    [aggregateChart, departmentChart, deskPlate]
  );

  return (
    <group position={[0, 1.12, 0]}>
      {/* 深绿绒布台毯，压住黄铜与胡桃木的暖色 */}
      <mesh position={[0, 0.007, 0.02]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2.05, 1.32]} />
        <meshStandardMaterial
          map={velvet.map}
          normalMap={velvet.normalMap}
          roughnessMap={velvet.roughnessMap}
          color="#4b493c"
          roughness={0.9}
        />
      </mesh>
      {/* 办公桌下的暗红地毯，让木、铜、织物形成三层材质 */}
      <mesh position={[0, 0.013, -0.02]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1.66, 0.98]} />
        <meshStandardMaterial
          map={velvet.map}
          normalMap={velvet.normalMap}
          roughnessMap={velvet.roughnessMap}
          color="#462622"
          roughness={0.96}
        />
      </mesh>

      <BerkeleyDeskAsset quality={quality} />

      {/* 扶手椅拖到右前角，保证正面与斜侧都能看到真实椅型 */}
      <ArmChair
        position={[0.98, 0, 0.4]}
        rotation={[0, -2.05, 0]}
        scale={0.6}
        fallback={<SimpleChair position={[0.98, 0, 0.4]} rotation={[0, -2.05, 0]} />}
      />
      <DeskLamp
        position={[-0.66, 0.555, 0.24]}
        rotation={[0, Math.PI, 0]}
        scale={0.8}
        fallback={<SimpleLamp position={[-0.66, 0.555, 0.24]} rotation={[0, Math.PI, 0]} />}
      />
      {/* 两本合上的档案夹叠放在桌面右后侧；模型原点在页边，需向内偏移避免探出桌沿 */}
      <ClosedBinder
        position={[0.32, 0.584, 0.14]}
        rotation={[0, -0.15, 0]}
        scale={0.5}
        fallback={<SimpleBinder position={[0.32, 0.584, 0.14]} rotation={[0, -0.15, 0]} />}
      />
      <ClosedBinder
        position={[0.34, 0.596, 0.135]}
        rotation={[0, 0.08, 0]}
        scale={0.48}
        fallback={<SimpleBinder position={[0.34, 0.596, 0.135]} rotation={[0, 0.08, 0]} />}
      />

      <ChartBoard
        texture={aggregateChart}
        position={[-0.44, 0.78, -0.27]}
        rotation={[-0.17, 0.16, 0]}
      />
      <ChartBoard
        texture={departmentChart}
        position={[0.44, 0.78, -0.27]}
        rotation={[-0.17, -0.16, 0]}
      />

      {/* 1900 年破土仪式历史照片：小画架立于两图之间空档，正面可读且不遮挡两侧统计图 */}
      <group position={[0, 0.63, 0.12]} rotation={[-0.32, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.2, 0.15, 0.012]} />
          <meshStandardMaterial color="#a98a56" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.008]}>
          <planeGeometry args={[0.17, 0.12]} />
          <meshStandardMaterial map={ceremony} roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.085, -0.03]} rotation={[0.85, 0, 0]} castShadow>
          <boxGeometry args={[0.012, 0.1, 0.012]} />
          <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.32} />
        </mesh>
      </group>

      {/* 收件托盘：两叠申请表 */}
      <group position={[0.38, 0.566, 0.04]}>
        <mesh receiveShadow>
          <boxGeometry args={[0.34, 0.02, 0.24]} />
          <meshStandardMaterial color={WALNUT} roughness={0.6} />
        </mesh>
        {[0, 1].map((i) => (
          <mesh key={i} position={[0, 0.021 + i * 0.008, 0]} castShadow>
            <boxGeometry args={[0.3, 0.006, 0.2]} />
            <meshStandardMaterial color={i ? "#e5d6b5" : "#d7c7a4"} roughness={0.95} />
          </mesh>
        ))}
      </group>

      {/* 桌面黄铜名牌：平放于桌面前沿 */}
      <mesh position={[0.02, 0.557, 0.28]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
        <planeGeometry args={[0.27, 0.085]} />
        <meshStandardMaterial map={deskPlate} metalness={0.5} roughness={0.42} />
      </mesh>

      <pointLight position={[0.05, 1.16, 0.06]} intensity={0.9} distance={1.9} decay={2} color="#ffd6a1" />
    </group>
  );
}

function SemmelweisModel({ quality }: { quality: QualityLevel }) {
  const [portrait] = useLoader(THREE.TextureLoader, [
    IMAGE_URLS["semmelweis-portrait-1860"],
  ]);
  const velvet = useVelvetMaps();
  useMemo(() => {
    portrait.colorSpace = THREE.SRGBColorSpace;
  }, [portrait]);

  return (
    <group position={[0, 1.12, 0]}>
      {/* 深色绒布台毯，把两间诊室压在同一层地面上 */}
      <mesh position={[0, 0.007, 0.02]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2.05, 1.32]} />
        <meshStandardMaterial
          map={velvet.map}
          normalMap={velvet.normalMap}
          roughnessMap={velvet.roughnessMap}
          color="#4d4a41"
          roughness={0.92}
        />
      </mesh>

      {/* 两间诊室的病床退到背景，给正面留出洗手台与器具的展示空间 */}
      <WardBed position={[-0.56, 0, -0.3]} blanketColor="#6f7a66" quality={quality} />
      <WardBed position={[0.56, 0, -0.3]} blanketColor="#7a6a58" quality={quality} />

      {/* 正面中央洗手台：CC0 六屉木柜 + 精修白瓷面盆、铜制水嘴、水壶与含氯石灰瓶，正对观众 */}
      <WardWashStand position={[0, 0, 0.46]} quality={quality} />

      {/* 塞麦尔维斯肖像：抬到洗手台上方，高度避开后方历史画框 */}
      <group position={[0, 1.02, -0.82]}>
        <mesh castShadow>
          <boxGeometry args={[0.46, 0.58, 0.025]} />
          <meshStandardMaterial color="#a98a56" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.016]}>
          <planeGeometry args={[0.4, 0.52]} />
          <meshStandardMaterial map={portrait} roughness={0.86} />
        </mesh>
      </group>

      {/* 左前角一把 19 世纪实木靠背椅，斜朝洗手台，不进入正面中心视线 */}
      <WardChair position={[-1.02, 0, 0.56]} rotation={[0, 0.35, 0]} quality={quality} />

      {/* 左床病历夹、右床叠放的亚麻布，补足生活细节 */}
      <ClosedBinder
        position={[-0.56, 0.4, -0.06]}
        rotation={[0, 0.32, 0]}
        scale={0.34}
        fallback={<SimpleBinder position={[-0.56, 0.4, -0.06]} rotation={[0, 0.32, 0]} />}
      />
      <FoldedLinen position={[0.56, 0.4, -0.08]} rotation={[0, -0.14, 0]} size={[0.3, 0.035, 0.2]} />
      <FoldedLinen position={[0.56, 0.428, -0.08]} rotation={[0, 0.06, 0]} size={[0.26, 0.028, 0.17]} color="#f4efe2" />

      {/* 正面洗手台的重点暖光，突出白瓷面盆、水壶与含氯石灰瓶 */}
      <pointLight position={[0.08, 0.95, 0.56]} intensity={1.25} distance={1.7} decay={2} color="#ffd2a0" />
      <pointLight position={[0, 1.14, -0.1]} intensity={0.55} distance={1.8} decay={2} color="#ffd2a0" />
    </group>
  );
}

function wingGeometry(span: number, rootChord: number, tipChord: number, tail = false) {
  const shape = new THREE.Shape();
  shape.moveTo(rootChord * 0.5, 0);
  shape.lineTo(rootChord * 0.46, span * 0.86);
  shape.quadraticCurveTo(rootChord * 0.42, span, rootChord * 0.3, span);
  shape.lineTo(rootChord * 0.3 - tipChord, span * 0.985);
  shape.lineTo(-rootChord * 0.5, 0);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: tail ? 0.02 : 0.045,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

function StarMark({ position, rotation }: { position: [number, number, number]; rotation: [number, number, number] }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 === 0 ? 0.095 : 0.04;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, []);
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <circleGeometry args={[0.125, 32]} />
        <meshStandardMaterial color="#263d59" roughness={0.58} metalness={0.25} />
      </mesh>
      <mesh geometry={geometry} position={[0, 0, 0.002]}>
        <meshStandardMaterial color="#e8e3d5" roughness={0.62} />
      </mesh>
    </group>
  );
}

function PlaneModel({ reducedMotion, quality }: { reducedMotion: boolean; quality: QualityLevel }) {
  const propellers = useRef<THREE.Group[]>([]);
  const skin = useMemo(() => createAircraftSkinTexture(), []);
  const wing = useMemo(() => wingGeometry(1.28, 0.62, 0.24), []);
  const tailWing = useMemo(() => wingGeometry(0.62, 0.34, 0.16, true), []);
  const fin = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.27, 0);
    shape.lineTo(-0.2, 0.42);
    shape.quadraticCurveTo(-0.09, 0.58, 0.06, 0.48);
    shape.lineTo(0.24, 0.02);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.042, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 });
  }, []);
  const fuselage = useMemo(() => {
    const points = [
      [0.007, -0.98], [0.024, -0.9], [0.048, -0.76], [0.07, -0.52],
      [0.082, -0.2], [0.087, 0.16], [0.083, 0.44], [0.071, 0.64],
      [0.051, 0.8], [0.027, 0.92], [0.007, 0.98],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const geometry = new THREE.LatheGeometry(points, 40);
    geometry.rotateZ(-Math.PI / 2);
    const position = geometry.getAttribute("position");
    const colors = new Float32Array(position.count * 3);
    const olive = new THREE.Color("#8b8764");
    const gray = new THREE.Color("#adaca2");
    for (let i = 0; i < position.count; i++) {
      const tint = position.getY(i) < -0.006 ? gray : olive;
      colors[i * 3] = tint.r;
      colors[i * 3 + 1] = tint.g;
      colors[i * 3 + 2] = tint.b;
    }
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geometry;
  }, []);

  useEffect(() => () => {
    wing.dispose();
    tailWing.dispose();
    fin.dispose();
    fuselage.dispose();
    skin.dispose();
  }, [wing, tailWing, fin, fuselage, skin]);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    for (const propeller of propellers.current) {
      if (propeller) propeller.rotation.x += delta * 4;
    }
  });

  const engines: [number, number, number][] = [
    [0.2, 0.0, 0.38], [0.15, 0.0, 0.78],
    [0.2, 0.0, -0.38], [0.15, 0.0, -0.78],
  ];

  return (
    <group position={[0, 1.7, 0.1]} scale={0.98} rotation={[0.07, -0.78, 0.04]}>
      <mesh position={[-0.1, -0.57, 0]}>
        <cylinderGeometry args={[0.025, 0.045, 0.65, 16]} />
        <meshStandardMaterial color="#322a23" metalness={0.65} roughness={0.34} />
      </mesh>
      <mesh position={[-0.1, -0.88, 0]}>
        <cylinderGeometry args={[0.26, 0.29, 0.045, 32]} />
        <meshStandardMaterial color="#322a23" metalness={0.65} roughness={0.34} />
      </mesh>

      <mesh geometry={fuselage} castShadow receiveShadow>
        <meshStandardMaterial map={skin} color="#ffffff" metalness={0.16} roughness={0.7} vertexColors />
      </mesh>
      {[1, -1].map((side) => (
        <group key={side} scale={[1, 1, side]}>
          <mesh geometry={wing} position={[-0.02, 0.02, 0]} rotation={[side * -0.065, 0, 0]} castShadow receiveShadow>
            <meshStandardMaterial map={skin} color="#e0dac0" metalness={0.16} roughness={0.7} side={THREE.DoubleSide} />
          </mesh>
          <mesh geometry={tailWing} position={[-0.76, 0.055, 0]} rotation={[0.05, 0, 0]} castShadow>
            <meshStandardMaterial map={skin} color="#e4dfc6" metalness={0.18} roughness={0.66} side={THREE.DoubleSide} />
          </mesh>
          <StarMark position={[-0.05, 0.076, 0.86]} rotation={[-Math.PI / 2, 0, 0]} />
        </group>
      ))}
      <mesh geometry={fin} position={[-0.75, 0.04, -0.015]} castShadow>
        <meshStandardMaterial map={skin} color="#e4dfc6" metalness={0.18} roughness={0.66} side={THREE.DoubleSide} />
      </mesh>

      {/* Glazed nose, stepped cockpit, dorsal and ball turrets. */}
      <mesh position={[0.77, 0.005, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.07, 0.19, 24]} />
        <meshPhysicalMaterial color="#7d9aa0" metalness={0.3} roughness={0.12} transparent opacity={0.9} clearcoat={0.8} />
      </mesh>
      <mesh position={[0.4, 0.098, 0]} scale={[1.55, 0.78, 0.96]}>
        <sphereGeometry args={[0.09, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color="#5f7c83" metalness={0.45} roughness={0.12} clearcoat={0.7} />
      </mesh>
      {[0.31, 0.4, 0.49].map((x) => (
        <mesh key={x} position={[x, 0.152, 0]}>
          <boxGeometry args={[0.012, 0.075, 0.17]} />
          <meshStandardMaterial color="#3c423c" metalness={0.65} roughness={0.36} />
        </mesh>
      ))}
      <mesh position={[-0.05, 0.105, 0]}>
        <sphereGeometry args={[0.072, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#5e604c" metalness={0.48} roughness={0.48} />
      </mesh>
      <mesh position={[-0.08, -0.105, 0]}>
        <sphereGeometry args={[0.075, 20, 12]} />
        <meshStandardMaterial color="#505442" metalness={0.48} roughness={0.48} />
      </mesh>
      {quality !== "low" && (
        <>
          <mesh position={[-0.3, 0.16, 0]} rotation={[0, 0, -1.32]}>
            <cylinderGeometry args={[0.0025, 0.0025, 0.72, 6]} />
            <meshStandardMaterial color="#252723" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[-0.7, 0.22, 0.02]}>
            <sphereGeometry args={[0.012, 10, 8]} />
            <meshStandardMaterial color="#d8cba8" metalness={0.2} roughness={0.5} />
          </mesh>
        </>
      )}

      {engines.map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.066, 0.082, 0.32, 24]} />
            <meshStandardMaterial color="#62634f" metalness={0.5} roughness={0.46} />
          </mesh>
          <mesh position={[0.16, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.067, 0.012, 8, 24]} />
            <meshStandardMaterial color="#31352f" metalness={0.7} roughness={0.34} />
          </mesh>
          <group
            ref={(node) => { if (node) propellers.current[i] = node; }}
            position={[0.19, 0, 0]}
          >
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.019, 0.026, 0.055, 16]} />
              <meshStandardMaterial color="#33342f" metalness={0.72} roughness={0.32} />
            </mesh>
            {[0, 1, 2].map((blade) => (
              <mesh key={blade} rotation={[blade * Math.PI * 2 / 3, 0, 0]} position={[0, 0, 0]}>
                <boxGeometry args={[0.012, 0.24, 0.024]} />
                <meshStandardMaterial color="#292b28" metalness={0.4} roughness={0.54} />
              </mesh>
            ))}
          </group>
        </group>
      ))}
      <StarMark position={[0.15, 0, 0.102]} rotation={[0, 0, 0]} />
    </group>
  );
}

function B17Model({ onReady }: { onReady?: () => void }) {
  const { scene } = useLoader(
    GLTFLoader,
    `${import.meta.env.BASE_URL}assets/models/b17/boeing-b-17-flying-fortress.glb`,
    (loader) => loader.setMeshoptDecoder(MeshoptDecoder)
  );
  const readyRef = useRef(false);
  useEffect(() => {
    if (readyRef.current) return;
    readyRef.current = true;
    onReady?.();
  }, [onReady]);
  const model = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      node.castShadow = true;
      node.receiveShadow = true;
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      for (const source of materials) {
        const material = source as THREE.MeshStandardMaterial;
        material.envMapIntensity = 1.15;
        material.needsUpdate = true;
      }
    });
    copy.updateMatrixWorld(true);
    const source = new THREE.Box3().setFromObject(copy);
    const size = source.getSize(new THREE.Vector3());
    copy.scale.setScalar(2.24 / Math.max(size.x, size.z));
    copy.rotation.y = -Math.PI / 2;
    copy.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(copy);
    const center = fitted.getCenter(new THREE.Vector3());
    copy.position.x -= center.x;
    copy.position.z -= center.z;
    copy.position.y -= fitted.min.y;
    return copy;
  }, [scene]);
  return <primitive object={model} />;
}

export default function Exhibit({ id, x, z, kind, kicker, titleLines, rotationY = 0, scale = 1, near, reducedMotion, quality, onSelect, onModelReady }: Props) {
  const ring = useRef<THREE.Mesh>(null);
  const marble = useLoader(THREE.TextureLoader, quality === "low" ? [marbleDiff1k, marbleNormal1k, marbleRough1k, marbleAo1k] : [marbleDiff, marbleNormal, marbleRough, marbleAo]);
  const contact = useMemo(() => createContactShadowTexture(), []);
  useMemo(() => {
    marble[0].colorSpace = THREE.SRGBColorSpace;
    marble.forEach((texture) => {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(0.72, 0.72);
      texture.anisotropy = 8;
    });
  }, [marble]);
  const plaqueTex = useMemo(
    () => createPlaqueTexture(kicker, titleLines, "轻触展品 · 进入历史档案"),
    [kicker, titleLines]
  );
  useEffect(() => () => { plaqueTex.dispose(); contact.dispose(); }, [plaqueTex, contact]);

  useFrame((state) => {
    if (!ring.current) return;
    const material = ring.current.material as THREE.MeshBasicMaterial;
    const pulse = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 2.2) * 0.08;
    material.opacity = near ? 0.5 + pulse : 0.12;
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.delta <= 8) onSelect(id);
  };

  return (
    <group
      position={[x, 0, z]}
      rotation={[0, rotationY, 0]}
      scale={scale}
      onClick={handleClick}
      onPointerOver={() => { document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { document.body.style.cursor = ""; }}
    >
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]}>
        <planeGeometry args={[4.1, 3.2]} />
        <meshBasicMaterial map={contact} transparent opacity={0.64} depthWrite={false} />
      </mesh>
      <mesh geometry={roundedBlock(2.92, 0.2, 2.08)} position={[0, 0.12, 0]} castShadow receiveShadow>
        <MarbleMaterial textures={marble} color="#6a5c4c" />
      </mesh>
      {quality !== "low" ? (
        <>
          <CarvedCabinet position={[-0.93, 0.22, -0.03]} />
          <CarvedCabinet position={[0.93, 0.22, -0.03]} />
          <mesh position={[0, 0.61, -0.02]} castShadow receiveShadow>
            <boxGeometry args={[1.25, 0.76, 0.82]} />
            <meshStandardMaterial color="#2b2119" roughness={0.54} metalness={0.1} />
          </mesh>
        </>
      ) : (
        <mesh position={[0, 0.59, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 0.82, 1.82]} />
          <meshStandardMaterial color="#302820" roughness={0.5} metalness={0.12} />
        </mesh>
      )}
      <mesh geometry={roundedBlock(2.82, 0.1, 2.0)} position={[0, 1.055, 0]} castShadow receiveShadow>
        <MarbleMaterial textures={marble} color="#a79580" />
      </mesh>
      {[0.24, 0.96].map((y) => (
        <mesh key={y} position={[0, y, 0.96]}>
          <boxGeometry args={[2.72, 0.022, 0.022]} />
          <meshStandardMaterial color={BRASS} metalness={0.92} roughness={0.2} envMapIntensity={1.8} />
        </mesh>
      ))}

      {/* Brass and glass vitrine: separate panes keep the artifacts visible. */}
      <group position={[0, 1.77, 0]}>
        {[[-1.28, -0.86], [1.28, -0.86], [-1.28, 0.86], [1.28, 0.86]].map(([px, pz], i) => (
          <mesh key={i} position={[px, 0, pz]} castShadow>
            <boxGeometry args={[0.035, 1.4, 0.035]} />
            <meshStandardMaterial color={BRASS} metalness={0.96} roughness={0.14} envMapIntensity={2.1} />
          </mesh>
        ))}
        {[-0.86, 0.86].map((pz) => (
          <mesh key={`top-z-${pz}`} position={[0, 0.71, pz]}>
            <boxGeometry args={[2.62, 0.035, 0.035]} />
            <meshStandardMaterial color={BRASS} metalness={0.96} roughness={0.14} envMapIntensity={2.1} />
          </mesh>
        ))}
        {[-1.28, 1.28].map((px) => (
          <mesh key={`top-x-${px}`} position={[px, 0.71, 0]}>
            <boxGeometry args={[0.035, 0.035, 1.75]} />
            <meshStandardMaterial color={BRASS} metalness={0.96} roughness={0.14} envMapIntensity={2.1} />
          </mesh>
        ))}
        <mesh position={[0, 0.7, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.55, 1.72]} />
          <GlassMaterial opacity={quality === "low" ? 0.03 : 0.065} />
        </mesh>
        <mesh position={[0, 0, 0.865]}>
          <planeGeometry args={[2.55, 1.38]} />
          <GlassMaterial opacity={quality === "low" ? 0.045 : 0.1} />
        </mesh>
        <mesh position={[0, 0, -0.865]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[2.55, 1.38]} />
          <GlassMaterial opacity={quality === "low" ? 0.028 : 0.055} />
        </mesh>
        {[-1.28, 1.28].map((px) => (
          <mesh key={px} position={[px, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.72, 1.38]} />
            <GlassMaterial opacity={quality === "low" ? 0.035 : 0.075} />
          </mesh>
        ))}
      </group>

      {kind === "poll" ? (
        <PollModel quality={quality} />
      ) : kind === "berkeley" ? (
        <Suspense fallback={null}>
          <BerkeleyModel quality={quality} />
        </Suspense>
      ) : kind === "semmelweis" ? (
        <Suspense fallback={null}>
          <SemmelweisModel quality={quality} />
        </Suspense>
      ) : quality === "low" ? (
        <PlaneModel reducedMotion={reducedMotion} quality={quality} />
      ) : (
        <group position={[0, 1.12, 0.04]}>
          <Suspense fallback={<PlaneModel reducedMotion={reducedMotion} quality={quality} />}>
            <B17Model onReady={onModelReady} />
          </Suspense>
        </group>
      )}

      {(kind === "berkeley" || kind === "semmelweis") && (
        <pointLight position={[0, 2.9, 0.32]} intensity={quality === "low" ? 0 : 1.2} distance={3.2} decay={2} color="#ffd7a3" />
      )}

      <mesh position={[0, 0.69, 0.93]} rotation={[-0.12, 0, 0]}>
        <planeGeometry args={[1.35, 0.675]} />
        <meshStandardMaterial map={plaqueTex} emissiveMap={plaqueTex} emissive="#ffffff" emissiveIntensity={near ? 0.1 : 0.035} color="#d7c8aa" roughness={0.82} />
      </mesh>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[1.8, 1.84, 80]} />
        <meshBasicMaterial color="#e6b96d" transparent opacity={0.12} depthWrite={false} />
      </mesh>
    </group>
  );
}
