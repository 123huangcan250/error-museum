import { Component, Suspense, useEffect, useMemo, type ReactNode } from "react";
import { useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as THREE from "three";
import velvetDiffUrl from "../assets/textures/velvet-diff.webp";
import velvetNorUrl from "../assets/textures/velvet-nor.webp";
import velvetRoughUrl from "../assets/textures/velvet-rough.webp";
import walnutDiffUrl from "../assets/textures/walnut-diff.webp";
import walnutNorUrl from "../assets/textures/walnut-nor.webp";
import walnutRoughUrl from "../assets/textures/walnut-rough.webp";
import linenNorUrl from "../assets/textures/linen-nor.webp";
import linenRoughUrl from "../assets/textures/linen-rough.webp";
import woolNorUrl from "../assets/textures/wool-nor.webp";
import woolRoughUrl from "../assets/textures/wool-rough.webp";
import terryNorUrl from "../assets/textures/terry-nor.webp";
import terryRoughUrl from "../assets/textures/terry-rough.webp";

/**
 * 展品 3–6 使用的 CC0 外部资产（Poly Haven）。
 * 1K 贴图；不做网格修改，只在场景中缩放、旋转与摆放。
 * 许可与作者见 ASSET_LICENSES.md。
 */
const ARMCHAIR_URL = `${import.meta.env.BASE_URL}assets/models/arm-chair-01/ArmChair_01_1k.gltf`;
const CHAIR_URL = `${import.meta.env.BASE_URL}assets/models/polyhaven/SchoolChair_01/SchoolChair_01_1k.gltf`;
const LAMP_URL = `${import.meta.env.BASE_URL}assets/models/polyhaven/desk_lamp_arm_01/desk_lamp_arm_01_1k.gltf`;
const BINDER_URL = `${import.meta.env.BASE_URL}assets/models/polyhaven/binder_notebook/binder_notebook_1k.gltf`;
const BOWL_URL = `${import.meta.env.BASE_URL}assets/models/polyhaven/wooden_bowl_01/wooden_bowl_01_1k.gltf`;

type Vec3 = [number, number, number];

const EMPTY_HIDE: string[] = [];

interface AssetProps {
  position?: Vec3;
  rotation?: Vec3;
  scale?: number | Vec3;
  hide?: string[];
  envIntensity?: number;
  fallback: ReactNode;
}

class AssetBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn("[museum] CC0 展品资产加载失败，使用简化替代物", error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function GltfInstance({
  url,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  hide = EMPTY_HIDE,
  envIntensity = 1.15,
  shadow = true,
}: Omit<AssetProps, "fallback"> & { url: string; shadow?: boolean }) {
  const { scene } = useLoader(GLTFLoader, url);
  const object = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = shadow;
      mesh.receiveShadow = shadow;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        if (!material) continue;
        const standard = material as THREE.MeshStandardMaterial;
        if ("envMapIntensity" in standard) standard.envMapIntensity = envIntensity;
        standard.needsUpdate = true;
      }
    });
    for (const name of hide) {
      const node = copy.getObjectByName(name);
      if (node) node.visible = false;
    }
    return copy;
  }, [scene, hide, envIntensity, shadow]);

  return <primitive object={object} position={position} rotation={rotation} scale={scale} />;
}

function Asset({ url, fallback, ...props }: AssetProps & { url: string }) {
  return (
    <AssetBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <GltfInstance url={url} {...props} />
      </Suspense>
    </AssetBoundary>
  );
}

/**
 * 把真实模型与依附其上的织物/器物放在同一个 Suspense 里：
 * 模型加载完成前或加载失败时，整组回退到简化物，避免出现“模型回退 + 精修附件”叠在一起。
 * children 使用调用方坐标系，不受模型自身缩放影响。
 */
export function CcoModel({
  url,
  fallback,
  children,
  ...props
}: AssetProps & { url: string; children?: ReactNode }) {
  return (
    <AssetBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <GltfInstance url={url} {...props} />
        {children}
      </Suspense>
    </AssetBoundary>
  );
}

/** Poly Haven 的 1K velour velvet，用于实验隔间幕布。 */
export function useVelvetMaps() {
  const [map, normalMap, roughnessMap] = useLoader(THREE.TextureLoader, [
    velvetDiffUrl,
    velvetNorUrl,
    velvetRoughUrl,
  ]);
  useMemo(() => {
    map.colorSpace = THREE.SRGBColorSpace;
    for (const tex of [map, normalMap, roughnessMap]) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1.8, 1.8);
      tex.anisotropy = 4;
      tex.needsUpdate = true;
    }
  }, [map, normalMap, roughnessMap]);
  return { map, normalMap, roughnessMap };
}

/** Poly Haven 的 1K《Wood Table Worn》磨损木桌面 PBR，代码中按胡桃色着色，用于实验台、阅片桌与柜台。 */
export function useWalnutMaps() {
  const [map, normalMap, roughnessMap] = useLoader(THREE.TextureLoader, [
    walnutDiffUrl,
    walnutNorUrl,
    walnutRoughUrl,
  ]);
  useMemo(() => {
    map.colorSpace = THREE.SRGBColorSpace;
    for (const tex of [map, normalMap, roughnessMap]) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1, 1);
      tex.anisotropy = 4;
      tex.needsUpdate = true;
    }
  }, [map, normalMap, roughnessMap]);
  return { map, normalMap, roughnessMap };
}

function configureFabric(tex: THREE.Texture, repeat: number) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
}

/** Poly Haven CC0 粗亚麻 PBR，用于病床床垫、床单与枕头。 */
export function useLinenMaps() {
  const [normalMap, roughnessMap] = useLoader(THREE.TextureLoader, [
    linenNorUrl,
    linenRoughUrl,
  ]);
  useMemo(() => {
    for (const tex of [normalMap, roughnessMap]) configureFabric(tex, 2.4);
  }, [normalMap, roughnessMap]);
  return { normalMap, roughnessMap };
}

/** Poly Haven CC0 人字呢羊毛 PBR，用于病床毛毯。 */
export function useWoolMaps() {
  const [normalMap, roughnessMap] = useLoader(THREE.TextureLoader, [
    woolNorUrl,
    woolRoughUrl,
  ]);
  useMemo(() => {
    for (const tex of [normalMap, roughnessMap]) configureFabric(tex, 3);
  }, [normalMap, roughnessMap]);
  return { normalMap, roughnessMap };
}

/** Poly Haven CC0 毛巾布 PBR，用于洗手台毛巾。 */
export function useTerryMaps() {
  const [normalMap, roughnessMap] = useLoader(THREE.TextureLoader, [
    terryNorUrl,
    terryRoughUrl,
  ]);
  useMemo(() => {
    for (const tex of [normalMap, roughnessMap]) configureFabric(tex, 4);
  }, [normalMap, roughnessMap]);
  return { normalMap, roughnessMap };
}

export function SchoolChair(props: AssetProps) {
  return <Asset url={CHAIR_URL} {...props} />;
}

/** Poly Haven CC0 复古扶手椅，用于伯克利招生办公室场景。 */
export function ArmChair(props: AssetProps) {
  return <Asset url={ARMCHAIR_URL} {...props} />;
}

export function DeskLamp(props: AssetProps) {
  return <Asset url={LAMP_URL} {...props} />;
}

const HIDE_CLOSED = ["binder_notebook_closed"];
const HIDE_OPEN = ["binder_notebook"];

export function OpenBinder(props: AssetProps) {
  return <Asset url={BINDER_URL} hide={HIDE_CLOSED} {...props} />;
}

export function ClosedBinder(props: AssetProps) {
  return <Asset url={BINDER_URL} hide={HIDE_OPEN} {...props} />;
}

export function WoodenBowl(props: AssetProps) {
  return <Asset url={BOWL_URL} {...props} />;
}

/** 低画质或资产不可用时的简化座椅，轮廓与蓝色学校椅一致。 */
export function SimpleChair({ position = [0, 0, 0], rotation = [0, 0, 0] }: { position?: Vec3; rotation?: Vec3 }) {
  return (
    <group position={position} rotation={rotation}>
      {[
        [-0.2, 0.22, -0.17],
        [0.2, 0.22, -0.17],
        [-0.2, 0.22, 0.17],
        [0.2, 0.22, 0.17],
      ].map((p, i) => (
        <mesh key={i} position={p as Vec3} castShadow>
          <cylinderGeometry args={[0.013, 0.013, 0.44, 8]} />
          <meshStandardMaterial color="#7c8288" metalness={0.7} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.44, 0.045, 0.4]} />
        <meshStandardMaterial color="#2f5f8e" roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.72, -0.19]} rotation={[-0.12, 0, 0]} castShadow>
        <boxGeometry args={[0.42, 0.42, 0.045]} />
        <meshStandardMaterial color="#2f5f8e" roughness={0.62} />
      </mesh>
    </group>
  );
}

/** 低画质或资产不可用时的简化台灯。 */
export function SimpleLamp({ position = [0, 0, 0], rotation = [0, 0, 0] }: { position?: Vec3; rotation?: Vec3 }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.015, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.1, 0.03, 20]} />
        <meshStandardMaterial color="#33383c" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.012, 0.012, 0.45, 8]} />
        <meshStandardMaterial color="#b45a24" metalness={0.5} roughness={0.42} />
      </mesh>
      <mesh position={[0, 0.5, 0.09]} rotation={[0.6, 0, 0]} castShadow>
        <coneGeometry args={[0.11, 0.14, 20, 1, true]} />
        <meshStandardMaterial color="#b45a24" metalness={0.45} roughness={0.44} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/** 低画质或资产不可用时的简化档案夹（摊开）。 */
export function SimpleBinder({ position = [0, 0, 0], rotation = [0, 0, 0] }: { position?: Vec3; rotation?: Vec3 }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[-0.09, 0.02, 0]} castShadow>
        <boxGeometry args={[0.17, 0.018, 0.24]} />
        <meshStandardMaterial color="#4a2c1c" roughness={0.55} />
      </mesh>
      <mesh position={[0.09, 0.02, 0]} castShadow>
        <boxGeometry args={[0.17, 0.018, 0.24]} />
        <meshStandardMaterial color="#4a2c1c" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.032, 0]} castShadow>
        <boxGeometry args={[0.32, 0.006, 0.22]} />
        <meshStandardMaterial color="#e7ddc6" roughness={0.88} />
      </mesh>
    </group>
  );
}

/** 低画质或资产不可用时的简化木碗。 */
export function SimpleBowl({ position = [0, 0, 0] }: { position?: Vec3 }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <latheGeometry
        args={[
          [
            new THREE.Vector2(0.0, 0),
            new THREE.Vector2(0.09, 0.004),
            new THREE.Vector2(0.14, 0.035),
            new THREE.Vector2(0.15, 0.08),
            new THREE.Vector2(0.138, 0.082),
            new THREE.Vector2(0.124, 0.045),
            new THREE.Vector2(0.08, 0.02),
            new THREE.Vector2(0.0, 0.016),
          ],
          24,
        ]}
      />
      <meshStandardMaterial color="#5b3a22" roughness={0.72} />
    </mesh>
  );
}

/** 共享的柔边接触阴影贴图，避免重复生成。 */
export function useSoftShadowTexture() {
  const texture = useMemo(() => {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas unavailable");
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(0,0,0,0.55)");
    gradient.addColorStop(0.45, "rgba(0,0,0,0.28)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}
