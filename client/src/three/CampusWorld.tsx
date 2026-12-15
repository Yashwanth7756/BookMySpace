import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, RoundedBox, Text } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';

export interface VenueBuildingDef {
  id: string;
  name: string;
  capacity: number;
  color: string;
  position: [number, number, number];
  photoFile: string;
}

export const DARK_VENUES: VenueBuildingDef[] = [
  {
    id: 'auditorium',
    name: 'Main Auditorium',
    capacity: 1000,
    color: '#E4572E',
    position: [-4.2, 0, -1.6],
    photoFile: '/venues/auditorium.jpg',
  },
  {
    id: 'seminar1',
    name: 'Seminar Hall 1',
    capacity: 150,
    color: '#17A2A2',
    position: [3.8, 0, -2.0],
    photoFile: '/venues/hall1.jpg',
  },
  {
    id: 'seminar2',
    name: 'Seminar Hall 2',
    capacity: 100,
    color: '#F2B134',
    position: [-3.4, 0, 3.2],
    photoFile: '/venues/hall2.jpg',
  },
  {
    id: 'conference',
    name: 'Conference Hall',
    capacity: 50,
    color: '#6C4AB6',
    position: [3.6, 0, 2.9],
    photoFile: '/venues/conference.jpg',
  },
];

const TREE_POSITIONS: [number, number, number][] = [
  [-7.2, 0, -4.5],
  [-6.8, 0, 1.2],
  [-6.4, 0, 5.4],
  [6.8, 0, -4.2],
  [7.1, 0, 0.8],
  [6.3, 0, 5.2],
  [-1.2, 0, -6.4],
  [1.6, 0, -6.2],
  [-1.5, 0, 6.4],
  [1.8, 0, 6.2],
];

const LAMP_POSITIONS: [number, number, number][] = [
  [-2.1, 0, -3.5],
  [1.9, 0, -3.5],
  [-2.0, 0, 1.2],
  [1.9, 0, 1.2],
  [0, 0, 4.6],
];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const slice = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));

function MainAuditorium({
  position,
  rise,
  celebrating,
  hovered,
  selected,
  onHover,
  onClick,
}: {
  position: [number, number, number];
  rise: number;
  celebrating: boolean;
  hovered: boolean;
  selected: boolean;
  onHover: (v: boolean) => void;
  onClick: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const beamRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (groupRef.current) {
      const lift = hovered || selected ? 0.35 : 0;
      const targetY = position[1] - (1 - rise) * 4.5 + lift;
      groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, targetY, 6, delta);
    }
    if (beamRef.current) {
      beamRef.current.rotation.y = state.clock.elapsedTime * 0.55;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[position[0], position[1], position[2]]}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(true);
      }}
      onPointerOut={() => onHover(false)}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <RoundedBox args={[3.0, 1.4, 2.6]} radius={0.14} position={[0, 0.7, 0]}>
        <meshStandardMaterial color="#1F1F1F" roughness={0.5} metalness={0.2} />
      </RoundedBox>
      <mesh position={[0, 1.45, 0]}>
        <sphereGeometry args={[1.15, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color="#E4572E"
          emissive="#E4572E"
          emissiveIntensity={celebrating || selected ? 1.15 : 0.45}
          roughness={0.35}
        />
      </mesh>
      <mesh position={[0, 0.75, 1.31]}>
        <boxGeometry args={[2.3, 0.22, 0.04]} />
        <meshBasicMaterial color="#E4572E" toneMapped={false} />
      </mesh>
      <Text position={[0, 2.95, 0]} fontSize={0.32} color="#FFFFFF" anchorX="center">
        Main Auditorium
      </Text>

      {/* Scene 4 light beams */}
      {celebrating && (
        <group ref={beamRef} position={[0, 2.4, 0]}>
          <mesh position={[-0.7, 1.4, 0]} rotation={[0, 0, -0.28]}>
            <coneGeometry args={[0.85, 3.2, 16, 1, true]} />
            <meshBasicMaterial color="#E4572E" transparent opacity={0.22} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0.7, 1.4, 0]} rotation={[0, 0, 0.28]}>
            <coneGeometry args={[0.85, 3.2, 16, 1, true]} />
            <meshBasicMaterial color="#F2B134" transparent opacity={0.22} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function SeminarHall1({
  position,
  rise,
  hovered,
  selected,
  onHover,
  onClick,
}: {
  position: [number, number, number];
  rise: number;
  hovered: boolean;
  selected: boolean;
  onHover: (v: boolean) => void;
  onClick: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (groupRef.current) {
      const lift = hovered || selected ? 0.35 : 0;
      const targetY = position[1] - (1 - rise) * 4.5 + lift;
      groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, targetY, 6, delta);
    }
  });

  return (
    <group
      ref={groupRef}
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(true);
      }}
      onPointerOut={() => onHover(false)}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <RoundedBox args={[2.2, 0.75, 1.8]} radius={0.1} position={[0, 0.375, 0]}>
        <meshStandardMaterial color="#1F1F1F" roughness={0.5} metalness={0.2} />
      </RoundedBox>
      <RoundedBox args={[1.7, 0.7, 1.4]} radius={0.1} position={[0, 1.05, 0]}>
        <meshStandardMaterial color="#272727" roughness={0.45} metalness={0.2} />
      </RoundedBox>
      <RoundedBox args={[1.15, 0.65, 1.0]} radius={0.1} position={[0, 1.7, 0]}>
        <meshStandardMaterial
          color="#17A2A2"
          emissive="#17A2A2"
          emissiveIntensity={selected ? 0.95 : 0.35}
        />
      </RoundedBox>
      <mesh position={[0, 1.05, 0.72]}>
        <boxGeometry args={[1.3, 0.16, 0.04]} />
        <meshBasicMaterial color="#17A2A2" toneMapped={false} />
      </mesh>
      <Text position={[0, 2.45, 0]} fontSize={0.28} color="#FFFFFF" anchorX="center">
        Seminar Hall 1
      </Text>
    </group>
  );
}

function SeminarHall2({
  position,
  rise,
  hovered,
  selected,
  onHover,
  onClick,
}: {
  position: [number, number, number];
  rise: number;
  hovered: boolean;
  selected: boolean;
  onHover: (v: boolean) => void;
  onClick: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (groupRef.current) {
      const lift = hovered || selected ? 0.35 : 0;
      const targetY = position[1] - (1 - rise) * 4.5 + lift;
      groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, targetY, 6, delta);
    }
  });

  return (
    <group
      ref={groupRef}
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(true);
      }}
      onPointerOut={() => onHover(false)}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <group position={[-0.55, 0.85, 0]} rotation={[0, 0, 0.1]}>
        <RoundedBox args={[0.9, 1.7, 1.1]} radius={0.1}>
          <meshStandardMaterial color="#1F1F1F" roughness={0.5} metalness={0.2} />
        </RoundedBox>
        <mesh position={[0, 0.25, 0.56]}>
          <boxGeometry args={[0.6, 0.9, 0.04]} />
          <meshBasicMaterial color="#F2B134" toneMapped={false} />
        </mesh>
      </group>
      <group position={[0.55, 0.75, 0]} rotation={[0, 0, -0.1]}>
        <RoundedBox args={[0.9, 1.5, 1.1]} radius={0.1}>
          <meshStandardMaterial color="#272727" roughness={0.45} metalness={0.2} />
        </RoundedBox>
        <mesh position={[0, 0.2, 0.56]}>
          <boxGeometry args={[0.6, 0.75, 0.04]} />
          <meshBasicMaterial color="#F2B134" toneMapped={false} />
        </mesh>
      </group>
      <Text position={[0, 2.25, 0]} fontSize={0.28} color="#FFFFFF" anchorX="center">
        Seminar Hall 2
      </Text>
    </group>
  );
}

function ConferenceHall({
  position,
  rise,
  hovered,
  selected,
  onHover,
  onClick,
}: {
  position: [number, number, number];
  rise: number;
  hovered: boolean;
  selected: boolean;
  onHover: (v: boolean) => void;
  onClick: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.y += delta * 0.6;
    }
    if (groupRef.current) {
      const lift = hovered || selected ? 0.35 : 0;
      const targetY = position[1] - (1 - rise) * 4.5 + lift;
      groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, targetY, 6, delta);
    }
  });

  return (
    <group
      ref={groupRef}
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(true);
      }}
      onPointerOut={() => onHover(false)}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <RoundedBox args={[1.6, 0.7, 1.4]} radius={0.12} position={[0, 0.35, 0]}>
        <meshStandardMaterial color="#1F1F1F" roughness={0.5} metalness={0.2} />
      </RoundedBox>
      <mesh ref={ringRef} position={[0, 1.35, 0]} rotation={[Math.PI / 2.6, 0, 0]}>
        <torusGeometry args={[0.72, 0.14, 16, 36]} />
        <meshBasicMaterial color="#6C4AB6" toneMapped={false} />
      </mesh>
      <Text position={[0, 2.35, 0]} fontSize={0.26} color="#FFFFFF" anchorX="center">
        Conference Hall
      </Text>
    </group>
  );
}

function ApprovalTowers({ journeyProgress }: { journeyProgress: number }) {
  const towers: { label: string; pos: [number, number, number]; color: string; threshold: number }[] = [
    { label: 'HOD', pos: [-2.2, 0, 0.4], color: '#17A2A2', threshold: 0.2 },
    { label: 'Principal', pos: [0, 0, 0.4], color: '#F2B134', threshold: 0.55 },
    { label: 'Venue Incharge', pos: [2.2, 0, 0.4], color: '#E4572E', threshold: 0.85 },
  ];

  const pathScale = Math.max(0.02, journeyProgress);

  return (
    <group>
      {/* Dim base track */}
      <mesh position={[0, 0.02, 0.4]}>
        <boxGeometry args={[4.8, 0.03, 0.18]} />
        <meshStandardMaterial color="#272727" />
      </mesh>
      {/* Self-drawing glowing path */}
      <mesh position={[-2.4 + 2.4 * pathScale, 0.04, 0.4]} scale={[pathScale, 1, 1]}>
        <boxGeometry args={[4.8, 0.06, 0.2]} />
        <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
      </mesh>

      {towers.map((t) => {
        const stamped = journeyProgress >= t.threshold;
        return (
          <group key={t.label} position={t.pos}>
            <RoundedBox args={[0.65, 1.4, 0.65]} radius={0.08} position={[0, 0.7, 0]}>
              <meshStandardMaterial
                color={stamped ? '#313131' : '#272727'}
                emissive={stamped ? t.color : '#000000'}
                emissiveIntensity={stamped ? 0.45 : 0}
              />
            </RoundedBox>
            <mesh position={[0, 1.52, 0]}>
              <boxGeometry args={[0.42, 0.16, 0.42]} />
              <meshBasicMaterial color={t.color} toneMapped={false} />
            </mesh>
            <Text position={[0, 2.0, 0]} fontSize={0.24} color="#FFFFFF" anchorX="center">
              {t.label}
            </Text>
            {stamped && (
              <group position={[0, 1.05, 0.42]}>
                <RoundedBox args={[0.92, 0.28, 0.08]} radius={0.05}>
                  <meshBasicMaterial color="#22C55E" toneMapped={false} />
                </RoundedBox>
                <Text position={[0, 0, 0.06]} fontSize={0.14} color="#000000" anchorX="center">
                  Approved
                </Text>
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
}

function PaperStormAndPlane({
  scrollRef,
}: {
  scrollRef: React.MutableRefObject<number>;
}) {
  const stormRef = useRef<THREE.InstancedMesh>(null);
  const planeRef = useRef<THREE.Group>(null);
  const sheetCount = 24;

  const seeds = useMemo(
    () =>
      Array.from({ length: sheetCount }, (_, i) => ({
        angle: (i / sheetCount) * Math.PI * 2,
        radius: 1.5 + (i % 4) * 0.9,
        y: 1.2 + (i % 5) * 0.6,
      })),
    []
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    const p = scrollRef.current;
    const stormActive = slice(p, 0.16, 0.36);
    const foldToPlane = slice(p, 0.32, 0.42);
    const journey = slice(p, 0.42, 0.72);
    const landing = slice(p, 0.72, 0.84);

    // Instanced swirling paper letters
    if (stormRef.current) {
      const visible = stormActive > 0.01 && foldToPlane < 0.98;
      stormRef.current.visible = visible;
      if (visible) {
        const t = state.clock.elapsedTime;
        const shrink = 1 - foldToPlane;
        seeds.forEach((s, i) => {
          const r = s.radius * shrink;
          const a = s.angle + t * 1.4 + p * 8;
          dummy.position.set(
            Math.cos(a) * r,
            THREE.MathUtils.lerp(2.2, s.y, shrink),
            Math.sin(a) * r
          );
          dummy.rotation.set(t + i, a, i * 0.3);
          dummy.scale.setScalar(0.35 * shrink);
          dummy.updateMatrix();
          stormRef.current!.setMatrixAt(i, dummy.matrix);
        });
        stormRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // Glowing paper plane
    if (planeRef.current) {
      const showPlane = p >= 0.33 && p <= 0.86;
      planeRef.current.visible = showPlane;
      if (showPlane) {
        if (landing > 0) {
          // Fly from Venue Incharge tower (2.2, 2.5, 0.4) to Main Auditorium (-4.2, 2.7, -1.6)
          planeRef.current.position.set(
            THREE.MathUtils.lerp(2.2, -4.2, landing),
            THREE.MathUtils.lerp(2.5, 2.75, landing) + Math.sin(landing * Math.PI) * 1.1,
            THREE.MathUtils.lerp(0.4, -1.6, landing)
          );
          planeRef.current.rotation.set(0, Math.PI * 0.85, 0);
        } else {
          // Fly across HOD -> Principal -> Venue Incharge
          const x = THREE.MathUtils.lerp(-2.5, 2.2, journey);
          planeRef.current.position.set(x, 2.5 + Math.sin(journey * Math.PI * 2) * 0.25, 0.4);
          planeRef.current.rotation.set(0, 0, Math.sin(journey * 6) * 0.12);
        }
      }
    }
  });

  return (
    <>
      <instancedMesh ref={stormRef} args={[undefined, undefined, sheetCount]}>
        <boxGeometry args={[0.9, 0.04, 1.2]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.25} />
      </instancedMesh>

      <group ref={planeRef} visible={false}>
        <mesh rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.26, 0.9, 4]} />
          <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
        </mesh>
      </group>
    </>
  );
}

function ConfettiBurst({ active }: { active: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = 40;
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: -4.2 + (Math.random() - 0.5) * 3.5,
        y: 2.2 + Math.random() * 2.4,
        z: -1.6 + (Math.random() - 0.5) * 3.5,
        color: ['#E4572E', '#17A2A2', '#F2B134', '#6C4AB6'][i % 4],
      })),
    []
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    if (!ref.current) return;
    ref.current.visible = active;
    if (!active) return;
    const t = state.clock.elapsedTime;
    seeds.forEach((s, i) => {
      dummy.position.set(s.x, s.y + Math.sin(t * 2 + i) * 0.35, s.z);
      dummy.rotation.set(t * 2 + i, t + i, 0);
      dummy.scale.setScalar(0.11);
      dummy.updateMatrix();
      ref.current!.setMatrixAt(i, dummy.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} visible={false}>
      <boxGeometry args={[1, 1, 0.2]} />
      <meshBasicMaterial color="#F2B134" toneMapped={false} />
    </instancedMesh>
  );
}

function InstancedTrees() {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    TREE_POSITIONS.forEach(([x, y, z], i) => {
      dummy.position.set(x, y + 0.35, z);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, y + 1.05, z);
      dummy.updateMatrix();
      crownRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (crownRef.current) crownRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, TREE_POSITIONS.length]}>
        <cylinderGeometry args={[0.08, 0.1, 0.7, 8]} />
        <meshStandardMaterial color="#313131" />
      </instancedMesh>
      <instancedMesh ref={crownRef} args={[undefined, undefined, TREE_POSITIONS.length]}>
        <coneGeometry args={[0.45, 1.1, 8]} />
        <meshStandardMaterial color="#181818" roughness={0.8} />
      </instancedMesh>
    </>
  );
}

function StreetLamps() {
  return (
    <>
      {LAMP_POSITIONS.map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh position={[0, 0.65, 0]}>
            <cylinderGeometry args={[0.03, 0.04, 1.3, 8]} />
            <meshStandardMaterial color="#313131" />
          </mesh>
          <mesh position={[0, 1.35, 0]}>
            <sphereGeometry args={[0.09, 12, 12]} />
            <meshBasicMaterial color="#F2B134" toneMapped={false} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function DriftingParticles() {
  const count = 70;
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 18;
      arr[i * 3 + 1] = 0.5 + Math.random() * 5.5;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (pointsRef.current) pointsRef.current.rotation.y += delta * 0.025;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.06} color="#9B9B9B" transparent opacity={0.6} />
    </points>
  );
}

function SceneRig({
  scrollRef,
  exploreMode,
  autoOrbit,
  dive,
  selectedVenue,
  onSelectVenue,
}: {
  scrollRef: React.MutableRefObject<number>;
  exploreMode: boolean;
  autoOrbit: boolean;
  dive: boolean;
  selectedVenue: VenueBuildingDef | null;
  onSelectVenue?: (v: VenueBuildingDef | null) => void;
}) {
  const { camera } = useThree();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [phaseState, setPhaseState] = useState({
    rise: 1,
    journey: 0,
    celebrating: false,
  });

  const targetLook = useMemo(() => new THREE.Vector3(0, 0.8, 0), []);
  const currentLook = useMemo(() => new THREE.Vector3(0, 0.8, 0), []);

  useEffect(() => {
    document.body.style.cursor = hoveredId && exploreMode ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredId, exploreMode]);

  useFrame((state, delta) => {
    if (dive) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, 0, 5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 1.4, 5, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, 1.2, 5, delta);
      camera.lookAt(0, 1.0, 0);
      return;
    }

    if (autoOrbit) {
      const a = state.clock.elapsedTime * 0.14;
      camera.position.x = Math.sin(a) * 13.5;
      camera.position.z = Math.cos(a) * 13.5;
      camera.position.y = 7.2;
      camera.lookAt(0, 0.8, 0);
      return;
    }

    const p = scrollRef.current;

    const rise = exploreMode ? 1 : slice(p, 0.0, 0.16);
    const journey = exploreMode ? 1 : slice(p, 0.42, 0.72);
    const celebrating = !exploreMode && p >= 0.72 && p <= 0.88;

    if (
      Math.abs(rise - phaseState.rise) > 0.02 ||
      Math.abs(journey - phaseState.journey) > 0.02 ||
      celebrating !== phaseState.celebrating
    ) {
      setPhaseState({ rise, journey, celebrating });
    }

    if (exploreMode && selectedVenue) {
      const [vx, , vz] = selectedVenue.position;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, vx + 3.8, 4.5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 3.8, 4.5, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, vz + 4.8, 4.5, delta);
      targetLook.set(vx, 1.0, vz);
      currentLook.lerp(targetLook, 0.1);
      camera.lookAt(currentLook);
      return;
    }

    if (exploreMode) return;

    // 5-scene camera spline driven by scroll progress
    let tx = 0;
    let ty = 7.5;
    let tz = 13.5;
    let lx = 0;
    let ly = 0.8;
    let lz = 0;

    if (p < 0.2) {
      const k = slice(p, 0, 0.2);
      tx = 0;
      ty = THREE.MathUtils.lerp(15, 7.2, k);
      tz = THREE.MathUtils.lerp(18, 12.5, k);
    } else if (p < 0.42) {
      const k = slice(p, 0.2, 0.42);
      tx = THREE.MathUtils.lerp(0, -1.5, k);
      ty = THREE.MathUtils.lerp(7.2, 5.2, k);
      tz = THREE.MathUtils.lerp(12.5, 9.2, k);
      ly = 1.6;
    } else if (p < 0.68) {
      const k = slice(p, 0.42, 0.68);
      tx = THREE.MathUtils.lerp(-2.5, 2.2, k);
      ty = 3.8;
      tz = 6.2;
      lx = tx;
      ly = 1.4;
      lz = 0.4;
    } else if (p < 0.85) {
      const k = slice(p, 0.68, 0.85);
      tx = THREE.MathUtils.lerp(2.2, -1.6, k);
      ty = THREE.MathUtils.lerp(4.2, 5.4, k);
      tz = THREE.MathUtils.lerp(6.2, 5.8, k);
      lx = THREE.MathUtils.lerp(0, -4.2, k);
      ly = 1.6;
      lz = THREE.MathUtils.lerp(0.4, -1.6, k);
    } else {
      const k = slice(p, 0.85, 1.0);
      tx = THREE.MathUtils.lerp(-1.6, 0, k);
      ty = THREE.MathUtils.lerp(5.4, 7.5, k);
      tz = THREE.MathUtils.lerp(5.8, 13.5, k);
      lx = THREE.MathUtils.lerp(-4.2, 0, k);
      ly = 0.8;
      lz = THREE.MathUtils.lerp(-1.6, 0, k);
    }

    camera.position.x = THREE.MathUtils.damp(camera.position.x, tx, 5, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, ty, 5, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, tz, 5, delta);
    targetLook.set(lx, ly, lz);
    currentLook.lerp(targetLook, 0.12);
    camera.lookAt(currentLook);
  });

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[48, 48]} />
        <meshStandardMaterial color="#0b0b0b" roughness={0.95} />
      </mesh>

      <MainAuditorium
        position={DARK_VENUES[0].position}
        rise={phaseState.rise}
        celebrating={phaseState.celebrating}
        hovered={exploreMode && hoveredId === 'auditorium'}
        selected={selectedVenue?.id === 'auditorium'}
        onHover={(v) => setHoveredId(v ? 'auditorium' : null)}
        onClick={() => exploreMode && onSelectVenue?.(DARK_VENUES[0])}
      />
      <SeminarHall1
        position={DARK_VENUES[1].position}
        rise={phaseState.rise}
        hovered={exploreMode && hoveredId === 'seminar1'}
        selected={selectedVenue?.id === 'seminar1'}
        onHover={(v) => setHoveredId(v ? 'seminar1' : null)}
        onClick={() => exploreMode && onSelectVenue?.(DARK_VENUES[1])}
      />
      <SeminarHall2
        position={DARK_VENUES[2].position}
        rise={phaseState.rise}
        hovered={exploreMode && hoveredId === 'seminar2'}
        selected={selectedVenue?.id === 'seminar2'}
        onHover={(v) => setHoveredId(v ? 'seminar2' : null)}
        onClick={() => exploreMode && onSelectVenue?.(DARK_VENUES[2])}
      />
      <ConferenceHall
        position={DARK_VENUES[3].position}
        rise={phaseState.rise}
        hovered={exploreMode && hoveredId === 'conference'}
        selected={selectedVenue?.id === 'conference'}
        onHover={(v) => setHoveredId(v ? 'conference' : null)}
        onClick={() => exploreMode && onSelectVenue?.(DARK_VENUES[3])}
      />

      <ApprovalTowers journeyProgress={phaseState.journey} />
      <PaperStormAndPlane scrollRef={scrollRef} />
      <ConfettiBurst active={phaseState.celebrating} />
      <InstancedTrees />
      <StreetLamps />
      <DriftingParticles />

      {exploreMode && !selectedVenue && (
        <OrbitControls
          enableDamping
          dampingFactor={0.06}
          maxPolarAngle={Math.PI / 2.15}
          minDistance={5}
          maxDistance={24}
        />
      )}
    </>
  );
}

export default function CampusWorld({
  scrollRef,
  exploreMode = true,
  autoOrbit = false,
  dive = false,
  selectedVenue = null,
  onSelectVenue,
}: {
  scrollRef?: React.MutableRefObject<number>;
  exploreMode?: boolean;
  autoOrbit?: boolean;
  dive?: boolean;
  selectedVenue?: VenueBuildingDef | null;
  onSelectVenue?: (v: VenueBuildingDef | null) => void;
}) {
  const defaultScroll = useRef(0);
  const activeScrollRef = scrollRef || defaultScroll;
  const [hidden, setHidden] = useState(
    typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false
  );

  useEffect(() => {
    const onVis = () => setHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={hidden ? 'never' : 'always'}
      camera={{ position: [0, 7.5, 13.5], fov: 42 }}
      onPointerMissed={() => exploreMode && onSelectVenue?.(null)}
      className="w-full h-full"
    >
      <color attach="background" args={['#000000']} />
      <fog attach="fog" args={['#000000', 14, 34]} />

      <ambientLight intensity={0.45} />
      <directionalLight position={[6, 12, 8]} intensity={1.1} />
      <pointLight position={[0, 4, 2]} intensity={0.8} color="#ffffff" />

      <SceneRig
        scrollRef={activeScrollRef}
        exploreMode={exploreMode}
        autoOrbit={autoOrbit}
        dive={dive}
        selectedVenue={selectedVenue}
        onSelectVenue={onSelectVenue}
      />

      <EffectComposer>
        <Bloom luminanceThreshold={0.85} mipmapBlur intensity={0.7} />
      </EffectComposer>
    </Canvas>
  );
}
