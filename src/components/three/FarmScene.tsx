import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stars, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom, ChromaticAberration } from '@react-three/postprocessing';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Plot, CropType } from '../../shared/types';
import { CROPS } from '../../shared/types';
import { useGameStore } from '../../store/gameStore';
import { sendPlant, sendHarvest } from '../../net/ws';

function Ground() {
  return (
    <group>
      {/* 主要地面 */}
      <mesh receiveShadow rotation-x={-Math.PI / 2} position={[0, 0, 0]}>
        <circleGeometry args={[30, 64]} />
        <meshStandardMaterial color="#2d5a2b" roughness={0.95} metalness={0.02} />
      </mesh>
      {/* 泥土圆圈 —— 农场地块区域 */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, 0]}>
        <circleGeometry args={[8.5, 48]} />
        <meshStandardMaterial color="#5c3a1e" roughness={1} />
      </mesh>
      {/* 远处风景山 */}
      {[
        { x: -15, z: -18, s: 6, h: 3.5, c: '#1b3a22' },
        { x: 18, z: -15, s: 5, h: 4, c: '#1f3f28' },
        { x: -22, z: 10, s: 4, h: 2.5, c: '#234a2e' },
        { x: 14, z: 18, s: 5, h: 3, c: '#264e31' },
        { x: 0, z: -25, s: 7, h: 5, c: '#18331f' },
      ].map((m, i) => (
        <mesh key={i} position={[m.x, m.h / 2 - 0.1, m.z]} castShadow receiveShadow>
          <coneGeometry args={[m.s, m.h, 6]} />
          <meshStandardMaterial color={m.c} flatShading roughness={1} />
        </mesh>
      ))}
      {/* 随机小树 */}
      {Array.from({ length: 14 }).map((_, i) => {
        const angle = (i / 14) * Math.PI * 2 + (i % 2) * 0.4;
        const r = 11 + (i % 3) * 1.8;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh castShadow position={[0, 0.6, 0]}>
              <cylinderGeometry args={[0.12, 0.2, 1.2, 6]} />
              <meshStandardMaterial color="#4b2d17" />
            </mesh>
            <mesh castShadow position={[0, 1.6, 0]}>
              <coneGeometry args={[0.9, 1.8, 6]} />
              <meshStandardMaterial color="#2f7a3a" flatShading />
            </mesh>
            <mesh castShadow position={[0, 2.4, 0]}>
              <coneGeometry args={[0.7, 1.4, 6]} />
              <meshStandardMaterial color="#3a8f45" flatShading />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Cabin() {
  return (
    <group position={[0, 0, -4.2]}>
      {/* 主体 */}
      <mesh castShadow receiveShadow position={[0, 0.8, 0]}>
        <boxGeometry args={[3, 1.6, 2.2]} />
        <meshStandardMaterial color="#8b5a2b" />
      </mesh>
      {/* 屋顶 */}
      <mesh castShadow position={[0, 2.1, 0]} rotation-y={Math.PI / 2}>
        <coneGeometry args={[1.5, 1.2, 4]} />
        <meshStandardMaterial color="#5b2a86" />
      </mesh>
      {/* 门窗 */}
      <mesh position={[0, 0.7, 1.12]}>
        <boxGeometry args={[0.6, 1.1, 0.05]} />
        <meshStandardMaterial color="#3b1e0e" />
      </mesh>
      {/* 烟囱炊烟 */}
      <mesh position={[0.6, 2.4, -0.4]} castShadow>
        <boxGeometry args={[0.25, 0.5, 0.25]} />
        <meshStandardMaterial color="#4b2d17" />
      </mesh>
      {/* 光晕灯 */}
      <pointLight position={[0, 3, 1.5]} color="#ffd27a" intensity={0.8} distance={8} />
    </group>
  );
}

interface CropProps {
  cropType: CropType;
  plantedAt: number;
  duration: number;
  ripe: boolean;
}

function CropMesh({ cropType, plantedAt, duration, ripe }: CropProps) {
  const ref = useRef<THREE.Group>(null);
  const cfg = CROPS[cropType];
  const growProgress = Math.min(1, (Date.now() - plantedAt) / duration);

  useFrame((_state, delta) => {
    if (!ref.current) return;
    // 微风摇摆
    const t = _state.clock.elapsedTime;
    ref.current.rotation.z = Math.sin(t * 1.6 + ref.current.position.x) * 0.05;
    ref.current.rotation.x = Math.cos(t * 1.3 + ref.current.position.z) * 0.04;
    // 生长缩放
    const currentScale = ref.current.scale.x;
    const targetScale = 0.35 + growProgress * 0.85;
    const next = currentScale + (targetScale - currentScale) * Math.min(1, delta * 4);
    ref.current.scale.setScalar(next);
  });

  const height = 0.3 + growProgress * 0.9;

  // 根据作物类型选造型
  let body;
  if (cropType === 'wheat') {
    body = (
      <group>
        <mesh position={[0, height / 2, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.08, height, 8]} />
          <meshStandardMaterial color="#a06a2a" />
        </mesh>
        <mesh position={[0, height + 0.15, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.04, 0.35, 8]} />
          <meshStandardMaterial color={ripe ? '#f4c95d' : '#c0a04a'} emissive={ripe ? cfg.color : '#000'} emissiveIntensity={ripe ? 0.35 : 0} />
        </mesh>
      </group>
    );
  } else if (cropType === 'tomato') {
    body = (
      <group>
        <mesh position={[0, height / 2, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.12, height, 8]} />
          <meshStandardMaterial color="#2f6b35" />
        </mesh>
        <mesh position={[0.2, height - 0.05, 0.1]} castShadow>
          <sphereGeometry args={[0.18, 12, 12]} />
          <meshStandardMaterial color={ripe ? '#d9534f' : '#f0a080'} emissive={ripe ? '#d9534f' : '#000'} emissiveIntensity={ripe ? 0.3 : 0} />
        </mesh>
        <mesh position={[-0.15, height - 0.2, -0.1]} castShadow>
          <sphereGeometry args={[0.15, 12, 12]} />
          <meshStandardMaterial color={ripe ? '#e85c5a' : '#f0a080'} emissive={ripe ? '#e85c5a' : '#000'} emissiveIntensity={ripe ? 0.3 : 0} />
        </mesh>
      </group>
    );
  } else if (cropType === 'carrot') {
    body = (
      <group>
        <mesh position={[0, -0.05, 0]} castShadow rotation={[0, 0, 0]}>
          <coneGeometry args={[0.2, 0.9, 8]} />
          <meshStandardMaterial color={ripe ? '#e07a2b' : '#c79258'} emissive={ripe ? '#e07a2b' : '#000'} emissiveIntensity={ripe ? 0.25 : 0} />
        </mesh>
        <mesh position={[0, 0.5, 0]} castShadow>
          <coneGeometry args={[0.1, 0.4, 6]} />
          <meshStandardMaterial color="#4b8f3a" />
        </mesh>
      </group>
    );
  } else if (cropType === 'pumpkin') {
    body = (
      <group>
        <mesh position={[0, 0.35, 0]} castShadow>
          <sphereGeometry args={[0.5, 16, 12]} />
          <meshStandardMaterial color={ripe ? '#e28743' : '#c8966a'} emissive={ripe ? '#e28743' : '#000'} emissiveIntensity={ripe ? 0.35 : 0} />
        </mesh>
        <mesh position={[0, 0.75, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 0.2, 6]} />
          <meshStandardMaterial color="#4b2d17" />
        </mesh>
      </group>
    );
  } else {
    // gold apple
    body = (
      <group>
        <mesh position={[0, height / 2, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.1, height, 8]} />
          <meshStandardMaterial color="#3a5a2b" />
        </mesh>
        <mesh position={[0, height + 0.2, 0]} castShadow>
          <sphereGeometry args={[0.35, 16, 16]} />
          <meshStandardMaterial color="#ffd700" emissive="#ffd700" emissiveIntensity={ripe ? 0.8 : 0.25} metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  return (
    <group ref={ref} scale={[0.35, 0.35, 0.35]} position={[0, 0.05, 0]}>
      {body}
    </group>
  );
}

interface PlotTileProps {
  plot: Plot;
  onClick: () => void;
  selected: boolean;
}

function PlotTile({ plot, onClick, selected }: PlotTileProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const flash = useGameStore((s) => s.harvestFlash);
  const isFlash = flash && flash.plotId === plot.id;

  useFrame((_state, delta) => {
    if (!meshRef.current) return;
    const targetY = selected ? 0.06 : hovered ? 0.035 : 0;
    meshRef.current.position.y += (targetY - meshRef.current.position.y) * Math.min(1, delta * 8);
  });

  const cfg = plot.cropType ? CROPS[plot.cropType] : null;
  const isRipe = plot.status === 'ripe';
  const isGrowing = plot.status === 'growing';

  const soilColor = selected ? '#7a4a2a' : isRipe ? '#8a5a2a' : '#6b4226';
  const ringColor = selected ? '#f4c95d' : isRipe ? '#f4c95d' : '#8b5a2b';

  return (
    <group position={[plot.x, 0, plot.z]}>
      <mesh
        ref={meshRef}
        position-y={0}
        receiveShadow
        castShadow
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = '';
        }}
      >
        <boxGeometry args={[1.85, 0.15, 1.85]} />
        <meshStandardMaterial color={soilColor} emissive={isRipe ? '#3a2a10' : '#000'} emissiveIntensity={isRipe ? 0.2 : 0} roughness={0.9} />
      </mesh>
      {/* 发光圆环 */}
      {(selected || isRipe || isFlash) && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.09}>
          <ringGeometry args={[0.85, 1.05, 32]} />
          <meshBasicMaterial color={ringColor} transparent opacity={selected || isFlash ? 0.95 : 0.55} />
        </mesh>
      )}

      {plot.cropType && plot.plantedAt && cfg && (
        <CropMesh cropType={plot.cropType} plantedAt={plot.plantedAt} duration={plot.growDurationMs} ripe={isRipe} />
      )}
      {/* 成熟小提示 */}
      {isRipe && (
        <mesh position={[0, 1.4, 0]}>
          <sphereGeometry args={[0.12, 10, 10]} />
          <meshBasicMaterial color="#f4c95d" transparent opacity={0.9} />
        </mesh>
      )}
    </group>
  );
}

function CameraRig() {
  const { camera } = useThree();
  const ref = useRef(camera);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // 相机极轻微摇摆，带来生命感
    camera.position.x += (Math.sin(t * 0.2) * 0.01 - (camera.position.x - camera.position.x)) * 0;
    void ref;
  });
  return null;
}

interface SceneProps {
  plots: Plot[];
  onPlotClick: (plot: Plot) => void;
  selectedPlotId: string | null;
}

function InnerScene({ plots, onPlotClick, selectedPlotId }: SceneProps) {
  return (
    <>
      <color attach="background" args={['#12261a']} />
      <fog attach="fog" args={['#0a1128', 18, 45]} />
      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#bde0a8', '#2b1b10', 0.5]} />
      <directionalLight
        position={[8, 12, 5]}
        intensity={1.2}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />
      <pointLight position={[-6, 5, -6]} color="#f4c95d" intensity={0.6} distance={15} />

      <CameraRig />
      <Stars radius={60} depth={40} count={1500} factor={3} saturation={0} fade speed={0.5} />
      <Sparkles count={60} scale={[22, 8, 22]} size={2} speed={0.35} color="#f4c95d" opacity={0.45} />

      <Ground />
      <Cabin />

      {plots.map((plot) => (
        <PlotTile key={plot.id} plot={plot} onClick={() => onPlotClick(plot)} selected={selectedPlotId === plot.id} />
      ))}

      <OrbitControls
        enablePan={false}
        minDistance={6}
        maxDistance={18}
        minPolarAngle={Math.PI / 5}
        maxPolarAngle={Math.PI / 2.1}
        autoRotate={false}
        makeDefault
      />

      <EffectComposer>
        <Bloom luminanceThreshold={0.15} luminanceSmoothing={0.9} height={300} intensity={0.8} mipmapBlur />
        <ChromaticAberration offset={new THREE.Vector2(0.0005, 0.0012)} radialModulation={false} modulationOffset={0} />
      </EffectComposer>
    </>
  );
}

export default function FarmScene({ plots, onPlotClick, selectedPlotId }: SceneProps) {
  // 强制每 1s 刷新一次 —— 让作物基于当前时间生长
  const [, force] = useState(0);
  useMemo(() => {
    const id = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 9, 10], fov: 55 }}>
      <InnerScene plots={plots} onPlotClick={onPlotClick} selectedPlotId={selectedPlotId} />
    </Canvas>
  );
}

// 暴露给页面的便捷 API
export function plantFromUI(plotId: string, cropType: CropType) {
  sendPlant(plotId, cropType);
}
export function harvestFromUI(plotId: string) {
  sendHarvest(plotId);
}
