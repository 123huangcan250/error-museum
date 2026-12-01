import { Suspense, useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as THREE from "three";
import { EXHIBITS, type QualityLevel } from "./state";
import { createHallTitleTexture } from "./textures";
import marbleDiff from "../assets/textures/marble_01_diff_2k.webp";
import marbleNormal from "../assets/textures/marble_01_nor_gl_2k.webp";
import marbleRough from "../assets/textures/marble_01_rough_2k.webp";
import marbleAo from "../assets/textures/marble_01_ao_2k.webp";
import brickDiff2k from "../assets/textures/brick_wall_001_diffuse_2k.webp";
import brickNormal2k from "../assets/textures/brick_wall_001_nor_gl_2k.webp";
import brickRough2k from "../assets/textures/brick_wall_001_rough_2k.webp";
import floorDiff2k from "../assets/textures/concrete_floor_02_diff_2k.webp";
import floorNormal2k from "../assets/textures/concrete_floor_02_nor_gl_2k.webp";
import floorRough2k from "../assets/textures/concrete_floor_02_rough_2k.webp";
import brickDiff1k from "../assets/textures/brick_wall_001_diffuse_1k.webp";
import brickNormal1k from "../assets/textures/brick_wall_001_nor_gl_1k.webp";
import brickRough1k from "../assets/textures/brick_wall_001_rough_1k.webp";
import floorDiff1k from "../assets/textures/concrete_floor_02_diff_1k.webp";
import floorNormal1k from "../assets/textures/concrete_floor_02_nor_gl_1k.webp";
import floorRough1k from "../assets/textures/concrete_floor_02_rough_1k.webp";

type Vec3 = [number, number, number];
const HALL_SCALE = 1.42;
const BRASS = "#a98b53";

/**
 * 场景内的投影体（展厅、展台、展品）都是静态的，只有尘埃粒子缓慢自转且不投影，
 * 因此阴影贴图只需在资源就绪后烘焙一次，无需每帧重绘。
 * 这样保留了全部暖色重点光与它们的静态投影，只去掉「动态」重绘成本。
 * 冷启动时模型/着色器可能晚于首帧就绪，这里按场景网格数量变化自适应补烘焙，
 * 不依赖固定超时。若以后加入会移动的投影体，需要在移动时把
 * gl.shadowMap.needsUpdate 置为 true（或恢复 autoUpdate）。
 */
function StaticShadowBake({ quality }: { quality: QualityLevel }) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const elapsed = useRef(0);
  const meshCount = useRef(-1);

  useEffect(() => {
    if (quality === "low") return;
    const { shadowMap } = gl;
    shadowMap.autoUpdate = false;
    shadowMap.needsUpdate = true;
    return () => {
      shadowMap.autoUpdate = true;
      shadowMap.needsUpdate = true;
    };
  }, [gl, quality]);

  useFrame((_, delta) => {
    if (quality === "low") return;
    elapsed.current += delta;
    if (elapsed.current < 1) return;
    elapsed.current = 0;
    let count = 0;
    scene.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) count += 1;
    });
    if (count !== meshCount.current) {
      meshCount.current = count;
      gl.shadowMap.needsUpdate = true;
    }
  });

  return null;
}

function Spot({
  from,
  to,
  intensity,
  color = "#ffe0ae",
  angle = 0.48,
  shadow = false,
}: {
  from: Vec3;
  to: Vec3;
  intensity: number;
  color?: string;
  angle?: number;
  shadow?: boolean;
}) {
  const light = useRef<THREE.SpotLight>(null);
  const target = useRef<THREE.Object3D>(null);
  useEffect(() => {
    if (light.current && target.current) light.current.target = target.current;
  }, []);
  return (
    <>
      <spotLight
        ref={light}
        position={from}
        angle={angle}
        penumbra={0.82}
        intensity={intensity}
        distance={18}
        decay={2}
        color={color}
        castShadow={shadow}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0002}
        shadow-normalBias={0.025}
      />
      <object3D ref={target} position={to} />
    </>
  );
}

function Daylight({ quality }: { quality: QualityLevel }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const target = useRef<THREE.Object3D>(null);
  useEffect(() => {
    if (light.current && target.current) light.current.target = target.current;
  }, []);
  return (
    <>
      <directionalLight
        ref={light}
        position={[-7.5, 14, 6.5]}
        color="#fff4de"
        intensity={3.4}
        castShadow={quality !== "low"}
        shadow-mapSize-width={quality === "high" ? 2048 : 1024}
        shadow-mapSize-height={quality === "high" ? 2048 : 1024}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={13}
        shadow-camera-bottom={-12}
        shadow-camera-near={0.5}
        shadow-camera-far={34}
        shadow-bias={-0.00022}
        shadow-normalBias={0.03}
      />
      <object3D ref={target} position={[1.5, 0, -3.5]} />
    </>
  );
}

function SkylightShafts({ quality }: { quality: QualityLevel }) {
  const shafts: { x: number; z: number; intensity: number }[] = [
    { x: -4.6, z: -3.2, intensity: 150 },
  ];
  return (
    <>
      {shafts.map((shaft) => (
        <Shaft key={`${shaft.x}-${shaft.z}`} quality={quality} {...shaft} />
      ))}
    </>
  );
}

function Shaft({ x, z, intensity, quality }: { x: number; z: number; intensity: number; quality: QualityLevel }) {
  const light = useRef<THREE.SpotLight>(null);
  const target = useRef<THREE.Object3D>(null);
  useEffect(() => {
    if (light.current && target.current) light.current.target = target.current;
  }, []);
  return (
    <>
      <spotLight
        ref={light}
        position={[x, 9.6, z]}
        angle={0.62}
        penumbra={0.95}
        intensity={quality === "low" ? intensity * 0.4 : intensity}
        distance={24}
        decay={1.7}
        color="#fff8e6"
      />
      <object3D ref={target} position={[x + 0.8, 0, z - 1.5]} />
    </>
  );
}

const architecturePattern = /market-hall-floor-bay|service-door-module|brick-wall-module|clerestory-wall-module|entrance-arch-module|cast-iron-column-module|roof-truss-bay/;
const furniturePattern = /124-market-bench|125-market-bench|126-market-bench|122-planter|123-planter|139-hall-clock/;

function floatAttribute(attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) {
  const values = new Float32Array(attribute.count * attribute.itemSize);
  for (let i = 0; i < attribute.count; i++) {
    for (let c = 0; c < attribute.itemSize; c++) {
      const value = c === 0 ? attribute.getX(i) : c === 1 ? attribute.getY(i) : c === 2 ? attribute.getZ(i) : attribute.getW(i);
      values[i * attribute.itemSize + c] = value;
    }
  }
  return new THREE.Float32BufferAttribute(values, attribute.itemSize);
}

function applyBoxUV(geometry: THREE.BufferGeometry, scale: number) {
  const positions = geometry.getAttribute("position");
  const normals = geometry.getAttribute("normal");
  const uv = new Float32Array(positions.count * 2);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const nx = Math.abs(normals.getX(i));
    const ny = Math.abs(normals.getY(i));
    const nz = Math.abs(normals.getZ(i));
    if (ny >= nx && ny >= nz) {
      uv[i * 2] = x / scale;
      uv[i * 2 + 1] = z / scale;
    } else if (nx >= nz) {
      uv[i * 2] = z / scale;
      uv[i * 2 + 1] = y / scale;
    } else {
      uv[i * 2] = x / scale;
      uv[i * 2 + 1] = y / scale;
    }
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

// 合并前记下落地构件（柱子、长椅、花箱、墙段）的占地框，供关掉实时阴影时铺假接触阴影用。
const groundedPattern = /cast-iron-column-module|market-bench|planter|brick-wall-module|service-door-module|entrance-arch-module/;

function batchHall(root: THREE.Group) {
  root.updateMatrixWorld(true);
  const footprints: THREE.Box3[] = [];
  const collectGrounded = (node: THREE.Object3D) => {
    if (groundedPattern.test(node.name)) {
      const box = new THREE.Box3().setFromObject(node);
      if (!box.isEmpty()) footprints.push(box);
      return;
    }
    node.children.forEach(collectGrounded);
  };
  collectGrounded(root);
  const buckets = new Map<string, { material: THREE.Material; cast: boolean; geometries: THREE.BufferGeometry[] }>();
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh) || Array.isArray(node.material)) return;
    const geometry = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
    for (const name of Object.keys(geometry.attributes)) {
      if (!["position", "normal", "uv"].includes(name)) geometry.deleteAttribute(name);
      else geometry.setAttribute(name, floatAttribute(geometry.getAttribute(name)));
    }
    if (!geometry.getAttribute("uv")) geometry.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(geometry.getAttribute("position").count * 2), 2));
    geometry.applyMatrix4(node.matrixWorld);
    const key = `${node.material.uuid}|${node.castShadow}`;
    const bucket: { material: THREE.Material; cast: boolean; geometries: THREE.BufferGeometry[] } = buckets.get(key) ?? { material: node.material, cast: node.castShadow, geometries: [] };
    bucket.geometries.push(geometry);
    buckets.set(key, bucket);
  });
  const result = new THREE.Group();
  for (const { material, cast, geometries } of buckets.values()) {
    const geometry = geometries.length === 1 ? geometries[0] : mergeGeometries(geometries, false);
    if (!geometry) continue;
    if (geometries.length > 1) geometries.forEach((item) => item.dispose());
    const boxScale = material.userData.boxUV as number | undefined;
    if (boxScale) applyBoxUV(geometry, boxScale);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    result.add(mesh);
  }
  result.userData.contactFootprints = footprints;
  return result;
}

/** 大厅 GLB 仍在下载时先显示的轻量骨架，避免等待大型建筑模型才撤掉首屏遮罩。 */
export function HallQuickProxy({ onReady }: { onReady?: () => void }) {
  useEffect(() => { onReady?.(); }, [onReady]);
  return (
    <group>
      <mesh position={[0, -0.12, 0]} receiveShadow>
        <boxGeometry args={[17.2, 0.24, 25.5]} />
        <meshStandardMaterial color="#766b5b" roughness={0.82} />
      </mesh>
      {[-8.45, 8.45].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 3.15, 0]} receiveShadow>
            <boxGeometry args={[0.24, 6.3, 25]} />
            <meshStandardMaterial color="#62594f" roughness={0.88} />
          </mesh>
          {[-10, -5, 0, 5, 10].map((z) => (
            <mesh key={z} position={[-Math.sign(x) * 0.18, 3.05, z]} castShadow receiveShadow>
              <cylinderGeometry args={[0.23, 0.31, 6.1, 8]} />
              <meshStandardMaterial color="#92816b" metalness={0.18} roughness={0.62} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 3.2, -12.25]} receiveShadow>
        <boxGeometry args={[17, 6.4, 0.28]} />
        <meshStandardMaterial color="#665b50" roughness={0.86} />
      </mesh>
      {[-7, -3.5, 0, 3.5, 7].map((x) => (
        <mesh key={x} position={[x, 6.1, 0]} castShadow>
          <boxGeometry args={[0.2, 0.24, 24.5]} />
          <meshStandardMaterial color="#3b4240" metalness={0.32} roughness={0.56} />
        </mesh>
      ))}
      {[-9, -4.5, 0, 4.5, 9].map((z) => (
        <mesh key={z} position={[0, 5.82, z]} castShadow>
          <boxGeometry args={[16.6, 0.2, 0.22]} />
          <meshStandardMaterial color="#4b504b" metalness={0.24} roughness={0.62} />
        </mesh>
      ))}
    </group>
  );
}

function VictorianHall({ quality, onReady, onModelReady }: { quality: QualityLevel; onReady?: () => void; onModelReady?: () => void }) {
  const { scene } = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}assets/models/victorian-hall/market-hall.glb`);
  const cutaway = useMemo(
    () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("cut") === "1",
    []
  );
  const surfaces = useLoader(THREE.TextureLoader, quality === "low"
    ? [brickDiff1k, brickNormal1k, brickRough1k, floorDiff1k, floorNormal1k, floorRough1k]
    : [brickDiff2k, brickNormal2k, brickRough2k, floorDiff2k, floorNormal2k, floorRough2k]);
  useMemo(() => {
    surfaces[0].colorSpace = THREE.SRGBColorSpace;
    surfaces[3].colorSpace = THREE.SRGBColorSpace;
    surfaces.forEach((texture) => {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = quality === "low" ? 4 : 8;
    });
  }, [surfaces, quality]);
  const model = useMemo(() => {
    const copy = scene.clone(true);
    const hall = copy.children[0];
    if (hall) {
      for (const child of [...hall.children]) {
        if (!architecturePattern.test(child.name) && !furniturePattern.test(child.name)) child.removeFromParent();
        else if (cutaway && /roof|clerestory/i.test(child.name)) child.removeFromParent();
        else if (child.name.startsWith("124-market-bench")) {
          child.position.set(4.8, 0.05, 1.8);
          child.rotation.y = Math.PI / 2;
        } else if (child.name.startsWith("122-planter")) {
          child.position.set(5.1, 0.05, 0.4);
        } else if (child.name.startsWith("123-planter")) {
          // 原位置（5.6, 6.8）正落在 08 号展柜右后方，正视时会透过玻璃与床铺重叠；
          // 移到后墙中央（原 122 花箱位置），既保留大厅绿植层次，又不进入 07/08 近景构图。
          child.position.set(2.3, 0.05, 6.6);
        }
      }
    }
    const variants = new Map<string, THREE.MeshStandardMaterial>();
    copy.traverse((node) => {
      if (!(node instanceof THREE.Mesh) || Array.isArray(node.material)) return;
      const isFloor = node.name.includes("floor");
      const isRoof = node.name.includes("roof-truss");
      const isGlass = node.material.name === "glass";
      node.castShadow = quality !== "low" && !isGlass && !isFloor;
      node.receiveShadow = true;
      let material = node.material as THREE.MeshStandardMaterial;
      const variant = isFloor && material.name === "stone" ? "floor" : isRoof && material.name === "dark" ? "roof" : node.name.includes("wall-module") && material.name === "stone" ? "masonry" : "base";
      if (variant !== "base") {
        const key = `${material.uuid}-${variant}`;
        if (!variants.has(key)) variants.set(key, material.clone());
        material = variants.get(key)!;
        node.material = material;
      }
      if (material.name === "iron") {
        material.color.set("#29443e");
        material.metalness = 0.62;
        material.roughness = 0.38;
      } else if (material.name === "brick") {
        material.color.set("#bfa592");
        material.map = surfaces[0];
        material.normalMap = surfaces[1];
        material.normalScale.set(0.58, 0.58);
        material.roughnessMap = surfaces[2];
        material.roughness = 0.9;
        material.userData.boxUV = 4.6;
      } else if (material.name === "stone") {
        material.color.set(variant === "floor" ? "#c2baab" : variant === "masonry" ? "#5e584f" : "#989184");
        material.roughness = 0.78;
        if (variant === "floor") {
          material.map = surfaces[3];
          material.normalMap = surfaces[4];
          material.normalScale.set(0.6, 0.6);
          material.roughnessMap = surfaces[5];
          material.userData.boxUV = 2.6;
        }
      } else if (material.name === "dark") {
        material.color.set(variant === "roof" ? "#3f4b4e" : "#303536");
        material.metalness = variant === "roof" ? 0.18 : 0;
        material.roughness = 0.7;
        if (variant === "roof") {
          material.emissive.set("#263134");
          material.emissiveIntensity = 0.08;
        }
      } else if (material.name === "timber") {
        material.color.set("#7e5d3d");
        material.roughness = 0.68;
      } else if (material.name === "metal") {
        material.metalness = 0.8;
        material.roughness = 0.28;
      } else if (material.name === "glass") {
        material.color.set("#e4efec");
        material.transparent = true;
        material.opacity = 0.34;
        material.depthWrite = false;
        material.roughness = 0.06;
        material.metalness = 0.08;
        material.emissive.set("#cfe2e4");
        material.emissiveIntensity = 0.68;
        material.envMapIntensity = 1.4;
        material.side = THREE.DoubleSide;
      }
      material.needsUpdate = true;
    });
    return batchHall(copy);
  }, [scene, quality, surfaces]);
  // 展厅建筑（GLB + 贴图）解析完成、即将参与首帧渲染时通知加载态。
  const readyRef = useRef(false);
  useEffect(() => {
    if (readyRef.current) return;
    readyRef.current = true;
    onReady?.();
  }, [onReady]);
  // 真实 hall GLB 与当前画质所需贴图都已挂入场景图：在本帧绘制前单独通知。
  // 这个信号只能由 VictorianHall 发出，HallQuickProxy 永远不会触发。
  const modelReadyRef = useRef(false);
  useFrame(() => {
    if (modelReadyRef.current) return;
    modelReadyRef.current = true;
    onModelReady?.();
  });
  return <primitive object={model} scale={HALL_SCALE} />;
}

function DecorativeFrame() {
  const { scene } = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}assets/models/fancy_picture_frame_02/fancy_picture_frame_02_2k.gltf`);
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
  return <primitive object={model} scale={2.65} />;
}

function MuseumStatue() {
  const { scene } = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}assets/models/gothic_statue/gothic_statue_2k.gltf`);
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
  return <primitive object={model} scale={1.35} />;
}

function StatuePlinth() {
  const textures = useLoader(THREE.TextureLoader, [marbleDiff, marbleNormal, marbleRough, marbleAo]);
  useMemo(() => {
    textures[0].colorSpace = THREE.SRGBColorSpace;
    textures.forEach((texture) => {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(0.7, 0.7);
      texture.anisotropy = 8;
    });
  }, [textures]);
  return (
    <mesh position={[-0.6, 0.3, -10.4]} castShadow receiveShadow>
      <boxGeometry args={[1.5, 0.6, 1.25, 3, 2, 3]} />
      <meshStandardMaterial map={textures[0]} normalMap={textures[1]} roughnessMap={textures[2]} aoMap={textures[3]} color="#756c60" roughness={0.62} />
    </mesh>
  );
}

function ExhibitBay({ x, z, quality }: { x: number; z: number; quality: QualityLevel }) {
  return (
    <group>
      <group position={[x, 0, z - 2.3]}>
        <mesh position={[0, 2.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.5, 3.85, 0.13]} />
          <meshStandardMaterial color="#2d413a" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.18, 0.04]} castShadow>
          <boxGeometry args={[4.68, 0.3, 0.25]} />
          <meshStandardMaterial color="#18231f" roughness={0.72} />
        </mesh>
        <mesh position={[0, 4.0, 0.01]} castShadow>
          <boxGeometry args={[4.72, 0.13, 0.26]} />
          <meshStandardMaterial color={BRASS} metalness={0.52} roughness={0.4} />
        </mesh>
        {[-2.18, 2.18].map((offset) => (
          <mesh key={offset} position={[offset, 2.06, 0.095]}>
            <boxGeometry args={[0.045, 3.62, 0.035]} />
            <meshStandardMaterial color={BRASS} metalness={0.62} roughness={0.34} />
          </mesh>
        ))}
      </group>
      <group position={[x - 1.05, 5.45, z + 1.25]} rotation={[0, 0, -0.22]}>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.016, 0.016, 0.65, 10]} />
          <meshStandardMaterial color="#242a28" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.1, 0.17, 0.32, 20]} />
          <meshStandardMaterial color="#202522" metalness={0.76} roughness={0.28} />
        </mesh>
        <mesh position={[0, -0.165, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.1, 20]} />
          <meshBasicMaterial color="#ffe1ad" toneMapped={false} />
        </mesh>
      </group>
      <Spot from={[x - 1.05, 5.25, z + 1.25]} to={[x, 2.08, z]} intensity={430} shadow={quality !== "low"} angle={0.5} color="#ffcf94" />
    </group>
  );
}

function Dust({ reducedMotion, quality }: { reducedMotion: boolean; quality: QualityLevel }) {
  const ref = useRef<THREE.Points>(null);
  const count = quality === "high" ? 110 : quality === "balanced" ? 55 : 0;
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = -7.5 + Math.random() * 15;
      arr[i * 3 + 1] = 0.8 + Math.random() * 6.5;
      arr[i * 3 + 2] = -10 + Math.random() * 20;
    }
    return arr;
  }, [count]);
  useFrame((_, delta) => {
    if (ref.current && !reducedMotion) ref.current.rotation.y += delta * 0.003;
  });
  if (!count) return null;
  return (
    <points ref={ref}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
      <pointsMaterial size={0.015} color="#f5dfb8" transparent opacity={0.24} depthWrite={false} />
    </points>
  );
}

export default function Room({ reducedMotion, quality, onHallReady, onHallModelReady }: { reducedMotion: boolean; quality: QualityLevel; onHallReady?: () => void; onHallModelReady?: () => void }) {
  const title = useMemo(() => createHallTitleTexture(), []);
  useEffect(() => () => title.dispose(), [title]);
  return (
    <group>
      <color attach="background" args={["#9db2bc"]} />
      <fog attach="fog" args={["#87989c", 26, 48]} />
      <ambientLight intensity={0.05} color="#cfdce0" />
      <hemisphereLight args={["#b9ced8", "#2b2118", 0.36]} />
      <StaticShadowBake quality={quality} />
      <Daylight quality={quality} />
      <SkylightShafts quality={quality} />
      {/* 真实大厅未就绪时先显示 proxy 骨架；proxy 只维持普通 sceneReady，不参与开场交接。 */}
      <Suspense fallback={<HallQuickProxy onReady={onHallReady} />}>
        <VictorianHall quality={quality} onReady={onHallReady} onModelReady={onHallModelReady} />
      </Suspense>

      {/* 1、2 号展品沿用原有墙面展龛；3–6 号是独立岛式展台，自带背板与灯光。 */}
      {EXHIBITS.filter((ex) => ex.imageId).map((ex) => (
        <ExhibitBay key={ex.id} x={ex.x} z={ex.z} quality={quality} />
      ))}

      {quality !== "low" && [-6.1, 3.8].map((z) => (
        <Suspense key={`wall-art-${z}`} fallback={null}>
          <group position={[8.5, 2.0, z]} rotation={[0, -Math.PI / 2, 0]}><DecorativeFrame /></group>
        </Suspense>
      ))}

      <mesh position={[-0.6, 3.45, -11.47]}>
        <planeGeometry args={[7.1, 1.78]} />
        <meshBasicMaterial map={title} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {quality !== "low" && (
        <Suspense fallback={null}>
          <StatuePlinth />
          <group position={[-0.6, 0.58, -10.4]}><MuseumStatue /></group>
        </Suspense>
      )}
      <Spot from={[-3.4, 6.3, -7.8]} to={[-0.6, 1.8, -10.4]} intensity={95} color="#f4dfbc" angle={0.38} />
      <Dust reducedMotion={reducedMotion} quality={quality} />
    </group>
  );
}
