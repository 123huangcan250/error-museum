import { useEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  CcoModel,
  useLinenMaps,
  useSoftShadowTexture,
  useTerryMaps,
  useVelvetMaps,
  useWalnutMaps,
  useWoolMaps,
} from "./gallery";
import type { QualityLevel } from "./state";

const BRASS = "#c9a25c";
const IRON = "#3a3e44";
const WALNUT = "#3b2518";

type Vec3 = [number, number, number];

/** 桌面图上用的胡桃色，统一展品 7–8 的木作观感。 */
const WALNUT_TINT = "#7f5638";

const METAL_DESK_URL = `${import.meta.env.BASE_URL}assets/models/polyhaven/metal_office_desk/metal_office_desk_1k.gltf`;
const IRON_BED_URL = `${import.meta.env.BASE_URL}assets/models/polyhaven/old_bed_frame/old_bed_frame_1k.gltf`;
const PAINTED_CHAIR_URL = `${import.meta.env.BASE_URL}assets/models/polyhaven/painted_wooden_chair_02/painted_wooden_chair_02_1k.gltf`;
const WASH_CABINET_URL = `${import.meta.env.BASE_URL}assets/models/polyhaven/vintage_wooden_drawer_01/vintage_wooden_drawer_01_1k.gltf`;
const WASH_JUG_URL = `${import.meta.env.BASE_URL}assets/models/polyhaven/jug_01/jug_01_1k.gltf`;

function walnutMaterialProps(walnut: ReturnType<typeof useWalnutMaps>) {
  return {
    map: walnut.map,
    normalMap: walnut.normalMap,
    roughnessMap: walnut.roughnessMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    color: WALNUT_TINT,
    roughness: 0.56,
    metalness: 0.04,
  } as const;
}

/** 展品 7：带车木桌腿、抽屉与黄铜拉手的档案办公桌。 */
export function BerkeleyDesk() {
  const walnut = useWalnutMaps();
  const legGeometry = useMemo(() => {
    // 车木桌腿轮廓：柱础—收腰—鼓腹—收口，避免四方柱的塑料感。
    const profile: THREE.Vector2[] = [
      new THREE.Vector2(0.03, 0.0),
      new THREE.Vector2(0.038, 0.012),
      new THREE.Vector2(0.03, 0.04),
      new THREE.Vector2(0.026, 0.14),
      new THREE.Vector2(0.032, 0.2),
      new THREE.Vector2(0.024, 0.28),
      new THREE.Vector2(0.03, 0.36),
      new THREE.Vector2(0.026, 0.44),
      new THREE.Vector2(0.034, 0.47),
    ];
    return new THREE.LatheGeometry(profile, 20);
  }, []);
  useEffect(() => () => legGeometry.dispose(), [legGeometry]);

  const wood = walnutMaterialProps(walnut);

  return (
    <group>
      <mesh position={[0, 0.5, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[1.74, 0.055, 0.94]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      {/* 前缘线脚，让桌面有厚度与层次 */}
      <mesh position={[0, 0.468, 0.49]} castShadow>
        <boxGeometry args={[1.74, 0.028, 0.04]} />
        <meshStandardMaterial {...wood} color="#543722" />
      </mesh>
      <mesh position={[0, 0.43, 0.02]} castShadow>
        <boxGeometry args={[1.5, 0.14, 0.72]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      {[-0.36, 0.36].map((x) => (
        <group key={x} position={[x, 0.43, 0.385]}>
          <mesh castShadow>
            <boxGeometry args={[0.56, 0.1, 0.02]} />
            <meshStandardMaterial {...wood} color="#5c3d26" />
          </mesh>
          <mesh position={[0, 0, 0.022]} castShadow>
            <sphereGeometry args={[0.018, 12, 10]} />
            <meshStandardMaterial color={BRASS} metalness={0.92} roughness={0.22} envMapIntensity={1.6} />
          </mesh>
        </group>
      ))}
      {[
        [-0.7, -0.36],
        [0.7, -0.36],
        [-0.7, 0.36],
        [0.7, 0.36],
      ].map(([x, z], i) => (
        <mesh key={i} geometry={legGeometry} position={[x, 0, z]} castShadow>
          <meshStandardMaterial {...wood} color="#4a2f1c" />
        </mesh>
      ))}
      {/* 黄铜桌脚垫 */}
      {[
        [-0.7, -0.36],
        [0.7, -0.36],
        [-0.7, 0.36],
        [0.7, 0.36],
      ].map(([x, z], i) => (
        <mesh key={`cap${i}`} position={[x, 0.012, z]} castShadow>
          <cylinderGeometry args={[0.034, 0.04, 0.022, 12]} />
          <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.28} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * 展品 7：优先使用 Poly Haven CC0 的 1973 年前后钢制办公桌实物模型
 * （抽屉、锁孔、镀铬拉手、磨损漆面与可调脚），低画质/加载失败回退为程序化木桌。
 */
export function BerkeleyDeskAsset({ quality }: { quality: QualityLevel }) {
  if (quality === "low") return <BerkeleyDesk />;
  return (
    <CcoModel
      url={METAL_DESK_URL}
      position={[0, 0, -0.02]}
      scale={0.74}
      envIntensity={1.05}
      fallback={<BerkeleyDesk />}
    />
  );
}

/** 展品 7：木框黄铜包边的图表展板，版面由 Canvas 绘制（非几何柱块）。 */
export function ChartBoard({
  texture,
  position,
  rotation = [0, 0, 0],
  width = 0.66,
  height = 0.44,
}: {
  texture: THREE.Texture;
  position: Vec3;
  rotation?: Vec3;
  width?: number;
  height?: number;
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width + 0.06, height + 0.06, 0.024]} />
        <meshStandardMaterial color={WALNUT} roughness={0.55} metalness={0.06} />
      </mesh>
      <mesh position={[0, 0, 0.014]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={texture} roughness={0.9} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * (width + 0.06)) / 2, 0, 0.016]}>
          <boxGeometry args={[0.012, height + 0.06, 0.012]} />
          <meshStandardMaterial color={BRASS} metalness={0.88} roughness={0.3} />
        </mesh>
      ))}
      {/* 支脚，让展板立在桌面上而不是悬空 */}
      {[-1, 1].map((s) => (
        <mesh key={`foot${s}`} position={[(s * width) / 3, -height / 2 - 0.012, -0.05]} rotation={[0.35, 0, 0]} castShadow>
          <cylinderGeometry args={[0.008, 0.01, 0.09, 8]} />
          <meshStandardMaterial color={BRASS} metalness={0.86} roughness={0.32} />
        </mesh>
      ))}
    </group>
  );
}

/** 展品 8：19 世纪样式的实木靠背椅（车木前腿、直背立柱、横档与拉档），替代现代钢管椅。 */
export function PeriodChair({
  position,
  rotation = [0, 0, 0],
  scale = 1,
}: {
  position: Vec3;
  rotation?: Vec3;
  scale?: number;
}) {
  const walnut = useWalnutMaps();
  const frontLeg = useMemo(() => {
    const profile: THREE.Vector2[] = [
      new THREE.Vector2(0.024, 0),
      new THREE.Vector2(0.03, 0.012),
      new THREE.Vector2(0.022, 0.05),
      new THREE.Vector2(0.019, 0.16),
      new THREE.Vector2(0.025, 0.24),
      new THREE.Vector2(0.018, 0.32),
      new THREE.Vector2(0.024, 0.4),
      new THREE.Vector2(0.018, 0.44),
    ];
    return new THREE.LatheGeometry(profile, 14);
  }, []);
  useEffect(() => () => frontLeg.dispose(), [frontLeg]);
  const wood = walnutMaterialProps(walnut);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* 座面与座框 */}
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.44, 0.038, 0.42]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={`apron-z${s}`} position={[0, 0.405, (s * 0.19)]} castShadow>
          <boxGeometry args={[0.4, 0.075, 0.022]} />
          <meshStandardMaterial {...wood} color="#5c3d26" />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`apron-x${s}`} position={[(s * 0.19), 0.405, 0]} castShadow>
          <boxGeometry args={[0.022, 0.075, 0.4]} />
          <meshStandardMaterial {...wood} color="#5c3d26" />
        </mesh>
      ))}
      {/* 两条车木前腿 */}
      {[-1, 1].map((s) => (
        <mesh key={`leg${s}`} geometry={frontLeg} position={[(s * 0.18), 0, 0.17]} castShadow>
          <meshStandardMaterial {...wood} color="#5a3a24" />
        </mesh>
      ))}
      {/* 后腿延伸为靠背立柱，顶部以小球收口 */}
      {[-1, 1].map((s) => (
        <group key={`post${s}`} position={[(s * 0.18), 0, -0.17]}>
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.017, 0.021, 1.0, 10]} />
            <meshStandardMaterial {...wood} color="#5a3a24" />
          </mesh>
          <mesh position={[0, 1.01, 0]} castShadow>
            <sphereGeometry args={[0.024, 12, 10]} />
            <meshStandardMaterial {...wood} color="#6b4a30" />
          </mesh>
        </group>
      ))}
      {/* 靠背横档：顶档、中档与两条下档 */}
      {[
        [0.97, 0.062, 0.036],
        [0.84, 0.05, 0.028],
        [0.7, 0.038, 0.024],
        [0.58, 0.032, 0.022],
      ].map(([y, h, d], i) => (
        <mesh key={`rail${i}`} position={[0, y, -0.17]} castShadow>
          <boxGeometry args={[0.4, h, d]} />
          <meshStandardMaterial {...wood} color={i === 0 ? "#6b4a30" : "#5c3d26"} />
        </mesh>
      ))}
      {/* 拉档：前后与两侧，形成稳定的 H 形结构 */}
      <mesh position={[0, 0.16, 0.17]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.009, 0.009, 0.36, 8]} />
        <meshStandardMaterial {...wood} color="#5a3a24" />
      </mesh>
      <mesh position={[0, 0.2, -0.17]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.009, 0.009, 0.36, 8]} />
        <meshStandardMaterial {...wood} color="#5a3a24" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={`side${s}`} position={[(s * 0.18), 0.18, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.008, 0.008, 0.34, 8]} />
          <meshStandardMaterial {...wood} color="#5a3a24" />
        </mesh>
      ))}
    </group>
  );
}

/** 展品 8：铸铁床架 + 亚麻床垫 + 绒布毯的产科病床。 */
export function PeriodBed({
  position,
  rotation = [0, 0, 0],
  blanketColor,
}: {
  position: Vec3;
  rotation?: Vec3;
  blanketColor: string;
}) {
  const velvet = useVelvetMaps();
  const w = 0.6;
  const len = 1.02;

  return (
    <group position={position} rotation={rotation}>
      {/* 床侧横杆 */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * w) / 2, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.011, 0.011, len, 10]} />
          <meshStandardMaterial color={IRON} metalness={0.8} roughness={0.42} />
        </mesh>
      ))}
      {/* 四角立柱与黄铜球饰 */}
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz], i) => (
        <group key={i} position={[(sx * w) / 2, 0, (sz * len) / 2]}>
          <mesh position={[0, 0.3, 0]} castShadow>
            <cylinderGeometry args={[0.016, 0.019, 0.6, 12]} />
            <meshStandardMaterial color={IRON} metalness={0.82} roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.62, 0]} castShadow>
            <sphereGeometry args={[0.027, 16, 12]} />
            <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.24} />
          </mesh>
          <mesh position={[0, 0.02, 0]} castShadow>
            <sphereGeometry args={[0.024, 12, 10]} />
            <meshStandardMaterial color="#26282b" metalness={0.5} roughness={0.6} />
          </mesh>
        </group>
      ))}
      {/* 床头竖栏与弧形横杆 */}
      {[-0.21, -0.105, 0, 0.105, 0.21].map((x) => (
        <mesh key={x} position={[x, 0.48, -len / 2]} castShadow>
          <cylinderGeometry args={[0.008, 0.008, 0.32, 8]} />
          <meshStandardMaterial color={IRON} metalness={0.82} roughness={0.38} />
        </mesh>
      ))}
      <mesh position={[0, 0.645, -len / 2]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.014, 0.014, w, 12]} />
        <meshStandardMaterial color={IRON} metalness={0.82} roughness={0.38} />
      </mesh>
      {/* 床尾较低的两根横杆 */}
      {[-0.22, 0.22].map((x) => (
        <mesh key={`f${x}`} position={[x, 0.4, len / 2]} castShadow>
          <cylinderGeometry args={[0.008, 0.008, 0.16, 8]} />
          <meshStandardMaterial color={IRON} metalness={0.82} roughness={0.38} />
        </mesh>
      ))}
      <mesh position={[0, 0.485, len / 2]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.012, 0.012, w, 12]} />
        <meshStandardMaterial color={IRON} metalness={0.82} roughness={0.38} />
      </mesh>
      {/* 床板与床垫 */}
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.02, 0.05, len - 0.04]} />
        <meshStandardMaterial color="#6a5238" roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.385, 0]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.01, 0.12, len - 0.04]} />
        <meshStandardMaterial color="#efe8d8" roughness={0.96} />
      </mesh>
      {/* 枕头 */}
      <mesh position={[0, 0.48, -len / 2 + 0.17]} rotation={[0.09, 0, 0]} castShadow>
        <boxGeometry args={[0.4, 0.1, 0.22]} />
        <meshStandardMaterial color="#f6f1e4" roughness={0.98} />
      </mesh>
      {/* 折叠绒毯 */}
      <mesh position={[0, 0.472, 0.2]} castShadow>
        <boxGeometry args={[w + 0.012, 0.045, 0.48]} />
        <meshStandardMaterial
          map={velvet.map}
          normalMap={velvet.normalMap}
          roughnessMap={velvet.roughnessMap}
          color={blanketColor}
          roughness={0.9}
          metalness={0.02}
        />
      </mesh>
      <mesh position={[0, 0.5, -0.04]} rotation={[0.22, 0, 0]} castShadow>
        <boxGeometry args={[w + 0.012, 0.04, 0.1]} />
        <meshStandardMaterial
          map={velvet.map}
          normalMap={velvet.normalMap}
          roughnessMap={velvet.roughnessMap}
          color={blanketColor}
          roughness={0.9}
        />
      </mesh>
    </group>
  );
}

/** 展品 8：带陶瓷面盆、铜制水嘴与毛巾的胡桃木洗手台。 */
export function WashStand({ position }: { position: Vec3 }) {
  const walnut = useWalnutMaps();
  const basinGeometry = useMemo(() => {
    const profile = [
      new THREE.Vector2(0.016, 0),
      new THREE.Vector2(0.088, 0),
      new THREE.Vector2(0.114, 0.026),
      new THREE.Vector2(0.12, 0.072),
      new THREE.Vector2(0.1165, 0.1),
      new THREE.Vector2(0.1085, 0.1),
      new THREE.Vector2(0.104, 0.072),
      new THREE.Vector2(0.0845, 0.022),
      new THREE.Vector2(0.016, 0.006),
    ];
    return new THREE.LatheGeometry(profile, 32);
  }, []);
  const pitcherGeometry = useMemo(() => {
    const profile = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.058, 0.006),
      new THREE.Vector2(0.072, 0.03),
      new THREE.Vector2(0.068, 0.09),
      new THREE.Vector2(0.05, 0.135),
      new THREE.Vector2(0.04, 0.165),
      new THREE.Vector2(0.044, 0.178),
      new THREE.Vector2(0.033, 0.178),
      new THREE.Vector2(0.029, 0.15),
      new THREE.Vector2(0.052, 0.09),
      new THREE.Vector2(0.056, 0.03),
      new THREE.Vector2(0.001, 0.02),
    ];
    return new THREE.LatheGeometry(profile, 28);
  }, []);
  useEffect(
    () => () => {
      basinGeometry.dispose();
      pitcherGeometry.dispose();
    },
    [basinGeometry, pitcherGeometry]
  );

  const wood = walnutMaterialProps(walnut);

  return (
    <group position={position}>
      {/* 加宽台面，让面盆、水壶与药瓶并排而不是相互遮挡 */}
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.035, 0.34]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[0.4, 0.08, 0.28]} />
        <meshStandardMaterial {...wood} color="#543722" />
      </mesh>
      {[
        [-0.19, -0.13],
        [0.19, -0.13],
        [-0.19, 0.13],
        [0.19, 0.13],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.25, z]} castShadow>
          <cylinderGeometry args={[0.012, 0.016, 0.5, 10]} />
          <meshStandardMaterial {...wood} color="#4a2f1c" />
        </mesh>
      ))}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.022, 0.3]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      {/* 陶瓷面盆：略偏左，碗口完整可见 */}
      <mesh position={[-0.075, 0.575, 0]} castShadow receiveShadow>
        <primitive attach="geometry" object={basinGeometry} />
        <meshPhysicalMaterial color="#f1ece0" roughness={0.16} clearcoat={0.85} clearcoatRoughness={0.15} envMapIntensity={1.5} />
      </mesh>
      {/* 铜制水嘴：立在面盆后沿外，弯头伸向盆心 */}
      <mesh position={[-0.075, 0.66, -0.145]} castShadow>
        <cylinderGeometry args={[0.012, 0.014, 0.16, 12]} />
        <meshStandardMaterial color={BRASS} metalness={0.92} roughness={0.22} />
      </mesh>
      <mesh position={[-0.075, 0.73, -0.105]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.01, 0.01, 0.09, 12]} />
        <meshStandardMaterial color={BRASS} metalness={0.92} roughness={0.22} />
      </mesh>
      {/* 陶瓷水壶：台面右后侧，瓶身不被药瓶完全挡住 */}
      <group position={[0.155, 0.578, -0.03]} scale={0.85}>
        <mesh castShadow>
          <primitive attach="geometry" object={pitcherGeometry} />
          <meshPhysicalMaterial color="#e4ded0" roughness={0.2} clearcoat={0.7} clearcoatRoughness={0.2} envMapIntensity={1.3} />
        </mesh>
        <mesh position={[0.062, 0.1, 0]} rotation={[0, Math.PI / 2, 0.5]} castShadow>
          <torusGeometry args={[0.052, 0.008, 8, 20, Math.PI]} />
          <meshStandardMaterial color="#e4ded0" roughness={0.24} />
        </mesh>
      </group>
      {/* 毛巾杆与叠放的毛巾，挂在台面前沿下方 */}
      <mesh position={[0, 0.43, 0.175]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.008, 0.008, 0.4, 10]} />
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.26} />
      </mesh>
      <mesh position={[0.1, 0.36, 0.175]} castShadow>
        <boxGeometry args={[0.16, 0.13, 0.02]} />
        <meshStandardMaterial color="#f3eee2" roughness={0.97} />
      </mesh>
      {/* 含氯石灰溶液瓶：台面前沿偏右放大陈列，青绿玻璃 + 米色纸质标签 + 软木塞 */}
      <group position={[0.09, 0, 0.095]}>
        <mesh position={[0, 0.6425, 0]} castShadow>
          <cylinderGeometry args={[0.036, 0.043, 0.15, 20]} />
          <meshPhysicalMaterial
            color="#8fb8a3"
            roughness={0.12}
            metalness={0.02}
            transparent
            opacity={0.9}
            clearcoat={1}
            clearcoatRoughness={0.08}
            envMapIntensity={1.6}
          />
        </mesh>
        {/* 纸质标签环，正面可读的米色标签带 */}
        <mesh position={[0, 0.625, 0]}>
          <cylinderGeometry args={[0.0435, 0.0435, 0.06, 24, 1, true]} />
          <meshStandardMaterial color="#ece2c9" roughness={0.92} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.7325, 0]} castShadow>
          <cylinderGeometry args={[0.022, 0.03, 0.03, 16]} />
          <meshPhysicalMaterial color="#8fb8a3" roughness={0.14} transparent opacity={0.9} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0.7575, 0]} castShadow>
          <cylinderGeometry args={[0.019, 0.022, 0.025, 12]} />
          <meshStandardMaterial color="#9a7444" roughness={0.85} />
        </mesh>
      </group>
      {/* 皂碟挪到台面左前角，避开面盆 */}
      <mesh position={[-0.16, 0.582, 0.115]} castShadow>
        <cylinderGeometry args={[0.034, 0.03, 0.012, 16]} />
        <meshStandardMaterial color="#d8d2c4" roughness={0.5} />
      </mesh>
    </group>
  );
}

/** 圆角盒：床垫、床单、毛毯、枕头与毛巾共用，用圆角与分段替代硬邦邦的方块。 */
function SoftBox({
  position,
  rotation,
  size,
  radius = 0.012,
  segments = 2,
  children,
}: {
  position?: Vec3;
  rotation?: Vec3;
  size: Vec3;
  radius?: number;
  segments?: number;
  children: ReactNode;
}) {
  const [w, h, d] = size;
  const geometry = useMemo(() => {
    const r = Math.min(radius, Math.min(w, h, d) / 2 - 1e-4);
    return new RoundedBoxGeometry(w, h, d, segments, r);
  }, [w, h, d, radius, segments]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh position={position} rotation={rotation} geometry={geometry} castShadow receiveShadow>
      {children}
    </mesh>
  );
}

/** 接触阴影：一张带径向渐变的薄平面，让床、柜、椅真正“落地”，不依赖额外实时阴影开销。 */
function ContactShadow({
  position = [0, 0, 0],
  size = [0.7, 1.1],
  opacity = 0.5,
}: {
  position?: Vec3;
  size?: [number, number];
  opacity?: number;
}) {
  const texture = useSoftShadowTexture();
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={texture} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** 床上织物：亚麻床垫、上覆床单、翻折床单、羊毛毯、毯子翻边与枕头，全部使用 PBR 织物法线／粗糙度。 */
function BedLinens({ blanketColor }: { blanketColor: string }) {
  const linen = useLinenMaps();
  const wool = useWoolMaps();
  return (
    <group>
      <SoftBox position={[0, 0.32, 0.02]} size={[0.43, 0.12, 0.95]} radius={0.03} segments={3}>
        <meshStandardMaterial
          color="#e9e1cf"
          normalMap={linen.normalMap}
          roughnessMap={linen.roughnessMap}
          roughness={0.96}
          metalness={0}
        />
      </SoftBox>
      <SoftBox position={[0, 0.383, 0.0]} size={[0.452, 0.022, 0.9]} radius={0.01}>
        <meshStandardMaterial
          color="#f6f1e4"
          normalMap={linen.normalMap}
          roughnessMap={linen.roughnessMap}
          roughness={0.97}
        />
      </SoftBox>
      <SoftBox position={[0, 0.398, 0.4]} rotation={[0.02, 0, 0]} size={[0.454, 0.045, 0.13]} radius={0.014}>
        <meshStandardMaterial
          color="#efe7d5"
          normalMap={linen.normalMap}
          roughnessMap={linen.roughnessMap}
          roughness={0.97}
        />
      </SoftBox>
      <SoftBox position={[0, 0.415, 0.16]} size={[0.455, 0.05, 0.6]} radius={0.024} segments={3}>
        <meshStandardMaterial
          color={blanketColor}
          normalMap={wool.normalMap}
          roughnessMap={wool.roughnessMap}
          roughness={0.94}
          metalness={0.01}
        />
      </SoftBox>
      <SoftBox position={[-0.02, 0.448, -0.12]} rotation={[0.18, 0, 0]} size={[0.43, 0.05, 0.12]} radius={0.02}>
        <meshStandardMaterial
          color={blanketColor}
          normalMap={wool.normalMap}
          roughnessMap={wool.roughnessMap}
          roughness={0.94}
        />
      </SoftBox>
      <SoftBox position={[0, 0.442, -0.35]} rotation={[0.06, 0, 0.03]} size={[0.34, 0.1, 0.19]} radius={0.045} segments={3}>
        <meshStandardMaterial
          color="#f7f2e6"
          normalMap={linen.normalMap}
          roughnessMap={linen.roughnessMap}
          roughness={0.98}
        />
      </SoftBox>
    </group>
  );
}

/** 展品 8：Poly Haven CC0 铸铁床架 + 精修织物；低画质或加载失败回退为程序化铁床。 */
export function WardBed({
  position,
  blanketColor,
  quality,
}: {
  position: Vec3;
  blanketColor: string;
  quality: QualityLevel;
}) {
  return (
    <group position={position}>
      <ContactShadow position={[0, 0.012, 0]} size={[0.62, 1.12]} opacity={0.55} />
      {quality === "low" ? (
        <PeriodBed position={[0, 0, 0]} blanketColor={blanketColor} />
      ) : (
        <CcoModel
          url={IRON_BED_URL}
          scale={0.5}
          envIntensity={1.1}
          fallback={<PeriodBed position={[0, 0, 0]} blanketColor={blanketColor} />}
        >
          <BedLinens blanketColor={blanketColor} />
        </CcoModel>
      )}
    </group>
  );
}

/** 精修白瓷面盆：带底足、收腰腹壁、外翻唇口与盆内浅水。 */
function PorcelainBasin({ position }: { position: Vec3 }) {
  const geometry = useMemo(() => {
    const profile = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.05, 0),
      new THREE.Vector2(0.055, 0.012),
      new THREE.Vector2(0.061, 0.03),
      new THREE.Vector2(0.07, 0.05),
      new THREE.Vector2(0.1, 0.1),
      new THREE.Vector2(0.118, 0.126),
      new THREE.Vector2(0.123, 0.134),
      new THREE.Vector2(0.113, 0.135),
      new THREE.Vector2(0.101, 0.121),
      new THREE.Vector2(0.086, 0.09),
      new THREE.Vector2(0.05, 0.04),
      new THREE.Vector2(0.022, 0.022),
      new THREE.Vector2(0.001, 0.018),
    ];
    return new THREE.LatheGeometry(profile, 40);
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group position={position}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#f3eee3"
          roughness={0.14}
          clearcoat={0.9}
          clearcoatRoughness={0.14}
          envMapIntensity={1.5}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* 盆内浅水：低透明度、深色，避免像白盘 */}
      <mesh position={[0, 0.088, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.083, 32]} />
        <meshPhysicalMaterial
          color="#aebfbe"
          transparent
          opacity={0.55}
          roughness={0.08}
          clearcoat={1}
          clearcoatRoughness={0.06}
          envMapIntensity={1.6}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/** 药瓶纸质标签的 CanvasTexture，正面朝向观众。 */
function useApothecaryLabel() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas unavailable");
    ctx.fillStyle = "#ece2c9";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "#8a6a3a";
    ctx.lineWidth = 5;
    ctx.strokeRect(9, 9, 238, 110);
    ctx.fillStyle = "#3a2a18";
    ctx.textAlign = "center";
    ctx.font = "bold 30px Georgia, serif";
    ctx.fillText("LIQ. CALCIS", 128, 54);
    ctx.font = "24px Georgia, serif";
    ctx.fillText("CHLORAT.", 128, 92);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/** 含氯石灰溶液药瓶：绿玻璃瓶身 + 软木塞 + 正面可读的纸质标签。 */
function ApothecaryBottle({ position, rotation = [0, 0, 0] }: { position: Vec3; rotation?: Vec3 }) {
  const label = useApothecaryLabel();
  const geometry = useMemo(() => {
    const profile = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.04, 0),
      new THREE.Vector2(0.044, 0.012),
      new THREE.Vector2(0.045, 0.1),
      new THREE.Vector2(0.037, 0.142),
      new THREE.Vector2(0.024, 0.162),
      new THREE.Vector2(0.021, 0.178),
      new THREE.Vector2(0.024, 0.184),
      new THREE.Vector2(0.017, 0.184),
      new THREE.Vector2(0.015, 0.16),
      new THREE.Vector2(0.03, 0.14),
      new THREE.Vector2(0.036, 0.1),
      new THREE.Vector2(0.034, 0.012),
      new THREE.Vector2(0.001, 0.006),
    ];
    return new THREE.LatheGeometry(profile, 32);
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geometry} castShadow>
        <meshPhysicalMaterial
          color="#7fa892"
          roughness={0.1}
          metalness={0.02}
          transparent
          opacity={0.62}
          clearcoat={1}
          clearcoatRoughness={0.08}
          envMapIntensity={1.7}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* 标签：只包住正面约 80% 弧面，避免背面镜像文字 */}
      <mesh position={[0, 0.062, 0]} rotation={[0, -Math.PI * 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.0455, 0.0455, 0.058, 28, 1, true, 0, Math.PI * 0.84]} />
        <meshStandardMaterial map={label} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {/* 软木塞 */}
      <mesh position={[0, 0.19, 0]} castShadow>
        <cylinderGeometry args={[0.015, 0.017, 0.026, 14]} />
        <meshStandardMaterial color="#a9814f" roughness={0.85} />
      </mesh>
      {/* 瓶底接触暗影 */}
      <mesh position={[0, 0.0015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.048, 20]} />
        <meshBasicMaterial color="#3a3a30" transparent opacity={0.25} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** 可复用的折叠亚麻织物块，用于右床叠放布草与洗手台毛巾。 */
export function FoldedLinen({
  position,
  rotation = [0, 0, 0],
  size = [0.3, 0.035, 0.2],
  color = "#f4efe2",
}: {
  position: Vec3;
  rotation?: Vec3;
  size?: Vec3;
  color?: string;
}) {
  const linen = useLinenMaps();
  return (
    <SoftBox position={position} rotation={rotation} size={size} radius={0.01}>
      <meshStandardMaterial
        color={color}
        normalMap={linen.normalMap}
        roughnessMap={linen.roughnessMap}
        roughness={0.96}
      />
    </SoftBox>
  );
}

/**
 * 展品 8：洗手台台面器物。柜体由 CC0 六屉木柜承担，这里精修白瓷面盆、水壶、药瓶、
 * 皂碟与毛巾，并让面盆与药瓶在正面各自清楚可辨。
 */
function WashStandTop() {
  const towel = useTerryMaps();
  return (
    <group position={[0, 0.545, 0]}>
      <PorcelainBasin position={[-0.2, 0, 0.01]} />
      <CcoModel
        url={WASH_JUG_URL}
        position={[0.2, 0, -0.09]}
        rotation={[0, 0.4, 0]}
        scale={0.72}
        envIntensity={1.35}
        fallback={<SimplePitcher position={[0.2, 0, -0.09]} />}
      />
      <ApothecaryBottle position={[0.32, 0, 0.13]} rotation={[0, 0.2, 0]} />
      {/* 皂碟 + 香皂 */}
      <group position={[-0.27, 0, 0.16]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.036, 0.032, 0.012, 20]} />
          <meshStandardMaterial color="#d8d2c4" roughness={0.45} />
        </mesh>
        <SoftBox position={[0, 0.018, 0]} size={[0.045, 0.02, 0.032]} radius={0.008}>
          <meshStandardMaterial color="#e8dfc4" roughness={0.7} />
        </SoftBox>
      </group>
      {/* 叠放毛巾 */}
      <group position={[0.35, 0, -0.15]}>
        <FoldedLinen position={[0, 0.018, 0]} size={[0.12, 0.03, 0.15]} color="#efe9dc" rotation={[0, 0.1, 0]} />
        <FoldedLinen position={[0, 0.046, 0]} size={[0.12, 0.028, 0.15]} color="#f6f2e7" rotation={[0, -0.06, 0]} />
      </group>
      {/* 搭在柜体右前缘的毛巾：上沿翻折 + 垂布，用毛巾布 PBR 表现织物质感 */}
      <group position={[0.31, 0, 0.221]}>
        <SoftBox position={[0, 0.006, -0.055]} size={[0.15, 0.026, 0.11]} radius={0.01}>
          <meshStandardMaterial
            color="#e8e0cf"
            normalMap={towel.normalMap}
            roughnessMap={towel.roughnessMap}
            roughness={0.97}
          />
        </SoftBox>
        <SoftBox position={[0, -0.095, 0.014]} size={[0.15, 0.19, 0.026]} radius={0.011}>
          <meshStandardMaterial
            color="#e8e0cf"
            normalMap={towel.normalMap}
            roughnessMap={towel.roughnessMap}
            roughness={0.97}
          />
        </SoftBox>
      </group>
    </group>
  );
}

/** 展品 8：Poly Haven CC0 复古六屉木柜作为洗手台柜体 + 精修台面器物；低画质或失败回退为程序化洗手台。 */
export function WardWashStand({ position, quality }: { position: Vec3; quality: QualityLevel }) {
  return (
    <group position={position}>
      <ContactShadow position={[0, 0.012, 0]} size={[0.98, 0.58]} opacity={0.5} />
      {quality === "low" ? (
        <WashStand position={[0, 0, 0]} />
      ) : (
        <CcoModel
          url={WASH_CABINET_URL}
          scale={0.5}
          envIntensity={1.0}
          fallback={<WashStand position={[0, 0, 0]} />}
        >
          <WashStandTop />
        </CcoModel>
      )}
    </group>
  );
}

/** 展品 8：Poly Haven CC0 19 世纪梯背木椅；低画质或加载失败回退为程序化木椅。 */
export function WardChair({
  position,
  rotation = [0, 0, 0],
  quality,
}: {
  position: Vec3;
  rotation?: Vec3;
  quality: QualityLevel;
}) {
  return (
    <group position={position} rotation={rotation}>
      <ContactShadow position={[0, 0.012, 0]} size={[0.52, 0.52]} opacity={0.45} />
      {quality === "low" ? (
        <PeriodChair position={[0, 0, 0]} scale={0.72} />
      ) : (
        <CcoModel
          url={PAINTED_CHAIR_URL}
          scale={0.6}
          envIntensity={1.15}
          fallback={<PeriodChair position={[0, 0, 0]} scale={0.6} />}
        />
      )}
    </group>
  );
}

/** 程序化陶水壶，仅用于水壶 CC0 模型加载失败时的回退。 */
function SimplePitcher({ position }: { position: Vec3 }) {
  const geometry = useMemo(() => {
    const profile = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.058, 0.006),
      new THREE.Vector2(0.072, 0.03),
      new THREE.Vector2(0.068, 0.09),
      new THREE.Vector2(0.05, 0.135),
      new THREE.Vector2(0.04, 0.165),
      new THREE.Vector2(0.044, 0.178),
      new THREE.Vector2(0.033, 0.178),
      new THREE.Vector2(0.029, 0.15),
      new THREE.Vector2(0.052, 0.09),
      new THREE.Vector2(0.056, 0.03),
      new THREE.Vector2(0.001, 0.02),
    ];
    return new THREE.LatheGeometry(profile, 28);
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group position={position} scale={0.9}>
      <mesh geometry={geometry} castShadow>
        <meshPhysicalMaterial color="#e4ded0" roughness={0.2} clearcoat={0.7} clearcoatRoughness={0.2} envMapIntensity={1.3} />
      </mesh>
      <mesh position={[0.062, 0.1, 0]} rotation={[0, Math.PI / 2, 0.5]} castShadow>
        <torusGeometry args={[0.052, 0.008, 8, 20, Math.PI]} />
        <meshStandardMaterial color="#e4ded0" roughness={0.24} />
      </mesh>
    </group>
  );
}
