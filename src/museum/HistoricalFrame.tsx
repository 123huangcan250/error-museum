import { useEffect, useMemo, useState } from "react";
import { useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as THREE from "three";
import imagesData from "../data/images.json";
import { IMAGE_URLS } from "../data/imageAssets";
import { createFrameCaptionTexture, createUnavailableTexture } from "./textures";

interface Props {
  imageId: string;
  x: number;
  z: number;
  rotationY?: number;
  scale?: number;
  quality: "high" | "balanced" | "low";
}

function useHistoricalTexture(imageId: string) {
  const url = IMAGE_URLS[imageId];
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [failed, setFailed] = useState(!url);

  useEffect(() => {
    if (!url) {
      setFailed(true);
      return;
    }
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    const tex = loader.load(
      url,
      (loaded) => {
        if (cancelled) return;
        // 画框 GLB 的“artwork”面采用 glTF 的 UV 约定（v 轴向下）。
        // TextureLoader 默认 flipY=true 会与它叠加成上下颠倒；
        // 这里显式关闭翻转，让历史照片保持原文方向。
        loaded.flipY = false;
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.anisotropy = 8;
        loaded.needsUpdate = true;
        setTexture(loaded);
      },
      undefined,
      () => { if (!cancelled) setFailed(true); }
    );
    return () => {
      cancelled = true;
      tex.dispose();
    };
  }, [url]);
  return { texture, failed };
}

export default function HistoricalFrame({ imageId, x, z, rotationY = 0, scale = 1, quality }: Props) {
  const meta = imagesData.images.find((img) => img.id === imageId);
  const { scene } = useLoader(GLTFLoader, quality === "low" ? `${import.meta.env.BASE_URL}assets/models/hanging_picture_frame_02/hanging_picture_frame_02_1k.gltf` : `${import.meta.env.BASE_URL}assets/models/hanging_picture_frame_02/hanging_picture_frame_02_2k.gltf`);
  const { texture, failed } = useHistoricalTexture(imageId);
  const unavailable = useMemo(() => createUnavailableTexture(), []);
  useEffect(() => () => unavailable.dispose(), [unavailable]);

  const frame = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      node.castShadow = true;
      node.receiveShadow = true;
      const originals = Array.isArray(node.material) ? node.material : [node.material];
      const materials = originals.map((source) => {
        const material = source.clone();
        if (material.name.includes("artwork")) {
          material.map = texture ?? (failed ? unavailable : null);
          material.color.set(texture || failed ? "#ffffff" : "#29251f");
          material.roughness = 0.82;
          material.metalness = 0;
          material.needsUpdate = true;
        } else if (material.name.includes("glass")) {
          material.transparent = true;
          material.opacity = 0.045;
          material.depthWrite = false;
          material.roughness = 0.08;
        } else {
          material.color.set("#b89a62");
          material.metalness = 0.52;
          material.roughness = 0.38;
        }
        return material;
      });
      node.material = Array.isArray(node.material) ? materials : materials[0];
    });
    return copy;
  }, [scene, texture, failed, unavailable]);

  const caption = useMemo(() => {
    if (!meta) return null;
    // 画框铭牌只有一行，长 subject 会超出画布；有 plateLabel 时用更短的准确标签。
    return createFrameCaptionTexture(meta.plateLabel ?? meta.subject, `${meta.author} · ${meta.license}`);
  }, [meta]);
  useEffect(() => () => caption?.dispose(), [caption]);

  return (
    <group position={[x, 2.18, z]} rotation={[0, rotationY, 0]} scale={scale}>
      <primitive object={frame} position={[0, 0.1, 0]} scale={3.48} />
      {caption && (
        <mesh position={[0, -1.04, 0.055]}>
          <planeGeometry args={[2.3, 0.431]} />
          <meshStandardMaterial map={caption} emissiveMap={caption} emissive="#ffffff" emissiveIntensity={0.055} roughness={0.9} />
        </mesh>
      )}
      <mesh position={[0, 1.04, 0.22]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 0.92, 16]} />
        <meshStandardMaterial color="#9b7b48" metalness={0.82} roughness={0.27} />
      </mesh>
      <mesh position={[0, 0.98, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.86, 0.12]} />
        <meshBasicMaterial color="#ffdca8" transparent opacity={0.68} toneMapped={false} />
      </mesh>

    </group>
  );
}
