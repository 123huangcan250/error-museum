import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

/**
 * 关掉实时阴影后的“假阴影”：在落地的物体（展台、柱子、长椅、隔墙、雕像底座、墙脚……）
 * 脚下各铺一块柔和的暗色贴片，全部用一个 InstancedMesh 一次绘制。
 * 只有一个 MeshBasicMaterial 着色器、没有阴影贴图，几乎不增加编译和渲染负担。
 *
 * 物体来源两类：
 * 1. 场景里独立的网格，向上合并到占地不超过 MAX_GROUP_SPAN 的最高父级；
 * 2. 大厅 GLB 合并前记下的构件占地框（userData.contactFootprints），柱子和墙段都在里面。
 */

const MAX_SHADOWS = 384;
const FLOOR_TOUCH = 0.12; // 物体底部离地面（地板表面）不超过这个高度才算“落地”
const MIN_HEIGHT = 0.25; // 太矮的东西（地砖、地贴）不需要
const MAX_GROUP_SPAN = 3.2; // 向上合并父级时，父级占地不能超过这个尺寸
const WALL_THICKNESS = 0.7; // 超长但很薄的物体当作墙，铺一条墙脚阴影
const OPACITY = 0.75;

function createSoftRectTexture(): THREE.CanvasTexture {
  const S = 128;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  const image = ctx.createImageData(S, S);
  // 每个轴：中心 40% 最暗，往外平滑淡出到边缘为 0；两轴相乘得到圆角矩形的柔边。
  const fall = (i: number) => {
    const t = Math.abs((i + 0.5) / S - 0.5) * 2;
    const k = Math.min(1, Math.max(0, (t - 0.4) / 0.6));
    return 1 - k * k * (3 - 2 * k);
  };
  for (let y = 0; y < S; y += 1) {
    for (let x = 0; x < S; x += 1) {
      const a = fall(x) * fall(y);
      image.data[(y * S + x) * 4 + 3] = Math.round(a * a * 255);
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function firstMaterial(mesh: THREE.Mesh): THREE.Material | undefined {
  return Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
}

/** 已有的接触阴影贴片：贴地、扁平、透明、不写深度的 MeshBasicMaterial。 */
function isContactDecal(mesh: THREE.Mesh, box: THREE.Box3) {
  const material = firstMaterial(mesh) as THREE.MeshBasicMaterial | undefined;
  return (
    !!material &&
    material.type === "MeshBasicMaterial" &&
    material.transparent &&
    !material.depthWrite &&
    box.max.y - box.min.y < 0.01
  );
}

type Layout = { floorY: number; footprints: { cx: number; cz: number; sx: number; sz: number }[] };

function layoutShadows(scene: THREE.Scene, self: THREE.Object3D | null): Layout {
  scene.updateMatrixWorld();
  const boxes = new Map<THREE.Object3D, THREE.Box3>();
  const boxOf = (object: THREE.Object3D) => {
    let box = boxes.get(object);
    if (!box) {
      box = new THREE.Box3().setFromObject(object);
      boxes.set(object, box);
    }
    return box;
  };

  const decals: THREE.Box3[] = [];
  const meshes: THREE.Mesh[] = [];
  const recorded: THREE.Box3[] = [];
  const flats: { area: number; top: number }[] = [];
  scene.traverse((node) => {
    const stored = node.userData.contactFootprints as THREE.Box3[] | undefined;
    if (stored) for (const box of stored) recorded.push(box.clone().applyMatrix4(node.matrixWorld));
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh || node === self) return;
    const box = boxOf(mesh);
    if (box.isEmpty()) return;
    const area = (box.max.x - box.min.x) * (box.max.z - box.min.z);
    if (box.max.y - box.min.y < 0.2) flats.push({ area, top: box.max.y });
    if (isContactDecal(mesh, box)) decals.push(box);
    else meshes.push(mesh);
  });
  // 地板 = 面积最大的薄平面（连同和它差不多大的地砖缝线层取最高表面）。
  // 不能简单取“所有大平面里最高的”：展台台面也很大很薄，会把阴影抬到半空。
  const maxArea = Math.max(0, ...flats.map((f) => f.area));
  const floorY = Math.max(0, ...flats.filter((f) => f.area > maxArea * 0.8).map((f) => f.top));
  // 埋在地板下面的旧贴片看不见，不能拿来排除物体。
  const visibleDecals = decals.filter((d) => d.max.y >= floorY - 0.005);

  const picked = new Map<THREE.Object3D | THREE.Box3, THREE.Box3>();
  for (const mesh of meshes) {
    const material = firstMaterial(mesh);
    if (!material || (material.transparent && material.opacity < 0.6)) continue; // 玻璃
    const box = boxOf(mesh);
    if (box.min.y > floorY + FLOOR_TOUCH || box.max.y - box.min.y < MIN_HEIGHT) continue;

    let target: THREE.Object3D = mesh;
    let targetBox = box;
    while (target.parent && target.parent !== scene) {
      const parentBox = boxOf(target.parent);
      const span = Math.max(parentBox.max.x - parentBox.min.x, parentBox.max.z - parentBox.min.z);
      if (span > MAX_GROUP_SPAN || parentBox.min.y > floorY + FLOOR_TOUCH) break;
      target = target.parent;
      targetBox = parentBox;
    }
    picked.set(target, targetBox);
  }
  for (const box of recorded) picked.set(box, box);

  const footprints: Layout["footprints"] = [];
  for (const [object, box] of picked) {
    if (object instanceof THREE.Object3D) {
      // 祖先已经入选的子物体不再重复铺
      let ancestor = object.parent;
      let nested = false;
      while (ancestor) {
        if (picked.has(ancestor)) { nested = true; break; }
        ancestor = ancestor.parent;
      }
      if (nested) continue;
    }

    const sx = box.max.x - box.min.x;
    const sz = box.max.z - box.min.z;
    const cx = (box.min.x + box.max.x) / 2;
    const cz = (box.min.z + box.max.z) / 2;
    if (Math.max(sx, sz) > MAX_GROUP_SPAN && Math.min(sx, sz) > WALL_THICKNESS) continue; // 大平台、整层地面
    if (visibleDecals.some((d) => cx > d.min.x && cx < d.max.x && cz > d.min.z && cz < d.max.z)) continue;

    const height = box.max.y - box.min.y;
    const margin = Math.min(0.42, 0.14 + height * 0.09);
    footprints.push({ cx, cz, sx: sx + margin * 2.6, sz: sz + margin * 2.6 });
    if (footprints.length >= MAX_SHADOWS) break;
  }
  return { floorY, footprints };
}

function meshCount(scene: THREE.Scene) {
  let count = 0;
  scene.traverse((node) => { if ((node as THREE.Mesh).isMesh) count += 1; });
  return count;
}

export default function AutoContactShadows({ active }: { active: boolean }) {
  const scene = useThree((state) => state.scene);
  const ref = useRef<THREE.InstancedMesh>(null);
  const lastCount = useRef(-1);
  const sinceCheck = useRef(0);
  const texture = useMemo(() => createSoftRectTexture(), []);
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), []);
  useEffect(() => () => { texture.dispose(); geometry.dispose(); }, [texture, geometry]);

  // 场景里的模型会陆续加载进来（大厅 GLB、B-17 等），每秒数一次网格数，有变化就重铺。
  useFrame((_, delta) => {
    const mesh = ref.current;
    if (!active || !mesh) return;
    sinceCheck.current += delta;
    if (sinceCheck.current < 1 && lastCount.current >= 0) return;
    sinceCheck.current = 0;
    const count = meshCount(scene);
    if (count === lastCount.current) return;
    lastCount.current = count;

    const { floorY, footprints } = layoutShadows(scene, mesh);
    const matrix = new THREE.Matrix4();
    footprints.forEach((f, i) => {
      matrix.makeScale(f.sx, 1, f.sz).setPosition(f.cx, floorY + 0.004, f.cz);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.count = footprints.length;
    (window as unknown as { __museumLoad?: { events: { name: string; t: number }[] } }).__museumLoad?.events.push({
      name: `fake-shadows-${footprints.length}@y${floorY.toFixed(3)}`,
      t: performance.now(),
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (!active) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, undefined, MAX_SHADOWS]}
      count={0}
      frustumCulled={false}
      renderOrder={-1}
      raycast={() => null}
    >
      <meshBasicMaterial
        color="#000000"
        map={texture}
        transparent
        opacity={OPACITY}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-2}
        polygonOffsetUnits={-2}
        toneMapped={false}
      />
    </instancedMesh>
  );
}
