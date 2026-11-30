import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  EXHIBITS,
  EYE,
  OBSTACLES,
  ROOM,
  SPAWN,
  isExhibitInRange,
  pickExhibitTarget,
  readQueryPose,
  readSavedPose,
  writeSavedPose,
  type MuseumInputState,
} from "./state";

interface Props {
  input: React.RefObject<MuseumInputState>;
  onNear: (id: string | null) => void;
  onEnter: (id: string) => void;
  reducedMotion: boolean;
  initialYaw?: number;
}

const lookDummy = new THREE.Object3D();

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

export default function PlayerController({
  input,
  onNear,
  onEnter,
  reducedMotion,
  initialYaw = 0,
}: Props) {
  const { camera } = useThree();
  const queryPose = useRef(readQueryPose());
  const saved = useRef(queryPose.current ?? readSavedPose());
  const pos = useRef(new THREE.Vector3(...(saved.current?.pos ?? SPAWN)));
  const yaw = useRef(saved.current?.yaw ?? initialYaw);
  const pitch = useRef(saved.current?.pitch ?? 0);
  const bobPhase = useRef(0);
  const near = useRef<string | null>(null);
  const lastPush = useRef(0);
  const transition = useRef<{
    id: string;
    t: number;
    dur: number;
    fromPos: THREE.Vector3;
    fromQuat: THREE.Quaternion;
    toPos: THREE.Vector3;
    toQuat: THREE.Quaternion;
  } | null>(null);

  useEffect(() => {
    camera.rotation.order = "YXZ";
    camera.position.copy(pos.current);
    camera.rotation.set(pitch.current, yaw.current, 0);
  }, [camera]);

  const fixedHeight = useRef(queryPose.current?.height);

  useEffect(() => {
    input.current.requestActivate = (id: string) => {
      if (transition.current) return;
      const ex = EXHIBITS.find((item) => item.id === id);
      if (!ex) return;

      writeSavedPose({
        pos: [pos.current.x, EYE, pos.current.z],
        yaw: yaw.current,
        pitch: pitch.current,
      });

      const fromPos = camera.position.clone();
      const fromQuat = camera.quaternion.clone();
      // 展品朝向决定进入机位：从展品正面走近，而不是一律从 +Z 方向。
      const front = new THREE.Vector3(Math.sin(ex.rotationY), 0, Math.cos(ex.rotationY));
      const toPos = new THREE.Vector3(ex.x, EYE + 0.02, ex.z).addScaledVector(front, 3.15);
      lookDummy.position.copy(toPos);
      lookDummy.lookAt(ex.x, 1.35, ex.z);
      lookDummy.updateMatrixWorld();

      transition.current = {
        id,
        t: 0,
        dur: reducedMotion ? 0.05 : 0.75,
        fromPos,
        fromQuat,
        toPos,
        toQuat: lookDummy.quaternion.clone(),
      };
    };
    return () => {
      input.current.requestActivate = undefined;
    };
  }, [camera, input, reducedMotion]);

  // 提示卡、E 键、点击共用同一判定：激活前用当前机位复核目标是否仍可交互。
  useEffect(() => {
    input.current.resolveTarget = (id: string) =>
      isExhibitInRange(id, pos.current.x, pos.current.z);
    return () => {
      input.current.resolveTarget = undefined;
    };
  }, [input]);

  useEffect(() => {
    return () => {
      writeSavedPose({
        pos: [pos.current.x, EYE, pos.current.z],
        yaw: yaw.current,
        pitch: pitch.current,
      });
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1);
    const st = input.current;

    if (transition.current) {
      const tr = transition.current;
      tr.t += dt;
      const k = Math.min(1, tr.t / tr.dur);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      camera.position.lerpVectors(tr.fromPos, tr.toPos, e);
      camera.quaternion.slerpQuaternions(tr.fromQuat, tr.toQuat, e);
      if (k >= 1) {
        const id = tr.id;
        transition.current = null;
        onEnter(id);
      }
      return;
    }

    const look = st.lookDelta;
    if (look.x !== 0 || look.y !== 0) {
      yaw.current -= look.x * 0.0034;
      pitch.current = clamp(pitch.current - look.y * 0.0028, -1.05, 1.05);
      look.x = 0;
      look.y = 0;
    }

    let f = 0;
    let s = 0;
    const keys = st.keys;
    if (keys.has("KeyW") || keys.has("ArrowUp")) f += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) f -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) s += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) s -= 1;
    f += -st.joystick.y;
    s += st.joystick.x;

    const len = Math.hypot(f, s);
    let moving = false;
    if (len > 0.01) {
      const nf = f / len;
      const ns = s / len;
      const run = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 1.6 : 1;
      const speed = 2.3 * run;
      const sin = Math.sin(yaw.current);
      const cos = Math.cos(yaw.current);
      pos.current.x += (-sin * nf + cos * ns) * speed * dt;
      pos.current.z += (-cos * nf - sin * ns) * speed * dt;
      moving = true;
    }

    pos.current.x = clamp(pos.current.x, ROOM.minX, ROOM.maxX);
    pos.current.z = clamp(pos.current.z, ROOM.minZ, ROOM.maxZ);

    const radius = 0.42;
    for (const o of OBSTACLES) {
      const dx = pos.current.x - o.x;
      const dz = pos.current.z - o.z;
      const overlapX = o.hw + radius - Math.abs(dx);
      const overlapZ = o.hd + radius - Math.abs(dz);
      if (overlapX > 0 && overlapZ > 0) {
        if (overlapX < overlapZ) {
          pos.current.x = o.x + Math.sign(dx || 1) * (o.hw + radius);
        } else {
          pos.current.z = o.z + Math.sign(dz || 1) * (o.hd + radius);
        }
      }
    }

    if (moving && !reducedMotion) {
      bobPhase.current += dt * 7.5;
    }
    const bobY = moving && !reducedMotion ? Math.sin(bobPhase.current) * 0.018 : 0;

    camera.position.set(pos.current.x, (fixedHeight.current ?? EYE) + bobY, pos.current.z);
    camera.rotation.set(pitch.current, yaw.current, 0);

    // 统一判定：距离 + 视线夹角 + 隔墙遮挡，提示卡与 E 键共用这一结果。
    const target = pickExhibitTarget(pos.current.x, pos.current.z, yaw.current);
    if (target !== near.current) {
      near.current = target;
      onNear(target);
    }

    const now = performance.now();
    if (now - lastPush.current > 150) {
      lastPush.current = now;
      window.__museumDebug = {
        ...window.__museumDebug,
        pos: [camera.position.x, camera.position.y, camera.position.z],
        yaw: yaw.current,
        pitch: pitch.current,
        near: near.current,
        quality: window.__museumDebug?.quality ?? "low",
        fps: window.__museumDebug?.fps ?? 0,
        calls: window.__museumDebug?.calls ?? 0,
        triangles: window.__museumDebug?.triangles ?? 0,
        textures: window.__museumDebug?.textures ?? 0,
        geometries: window.__museumDebug?.geometries ?? 0,
      };
    }
  });

  return null;
}
