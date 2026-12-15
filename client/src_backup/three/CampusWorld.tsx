import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, RoundedBox, Text } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';

interface VenueBuildingDef {
  id: string;
  name: string;
  capacity: number;
  color: string;
  position: [number, number, number];
}

export const DARK_VENUES: VenueBuildingDef[] = [
  { id: 'auditorium', name: 'Main Auditorium', capacity: 1000, color: '#E4572E', position: [-4.2, 0, -1.6] },
  { id: 'seminar1', name: 'Seminar Hall 1', capacity: 150, color: '#17A2A2', position: [3.8, 0, -2.0] },
  { id: 'seminar2', name: 'Seminar Hall 2', capacity: 100, color: '#F2B134', position: [-3.4, 0, 3.2] },
  { id: 'conference', name: 'Conference Hall', capacity: 50, color: '#6C4AB6', position: [3.6, 0, 2.9] },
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

function MainAuditorium({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <RoundedBox args={[3.0, 1.4, 2.6]} radius={0.14} position={[0, 0.7, 0]}>
        <meshStandardMaterial color="#1F1F1F" roughness={0.5} metalness={0.2} />
      </RoundedBox>
      {/* Large dome */}
      <mesh position={[0, 1.45, 0]}>
        <sphereGeometry args={[1.15, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color="#E4572E"
          emissive="#E4572E"
          emissiveIntensity={0.45}
          roughness={0.35}
        />
      </mesh>
      {/* Lit neon window band */}
      <mesh position={[0, 0.75, 1.31]}>
        <boxGeometry args={[2.3, 0.22, 0.04]} />
        <meshBasicMaterial color="#E4572E" toneMapped={false} />
      </mesh>
      <Text position={[0, 2.95, 0]} fontSize={0.32} color="#FFFFFF" anchorX="center">
        Main Auditorium
      </Text>
    </group>
  );
}

function SeminarHall1({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Stepped block */}
      <RoundedBox args={[2.2, 0.75, 1.8]} radius={0.1} position={[0, 0.375, 0]}>
        <meshStandardMaterial color="#1F1F1F" roughness={0.5} metalness={0.2} />
      </RoundedBox>
      <RoundedBox args={[1.7, 0.7, 1.4]} radius={0.1} position={[0, 1.05, 0]}>
        <meshStandardMaterial color="#272727" roughness={0.45} metalness={0.2} />
      </RoundedBox>
      <RoundedBox args={[1.15, 0.65, 1.0]} radius={0.1} position={[0, 1.7, 0]}>
        <meshStandardMaterial color="#17A2A2" emissive="#17A2A2" emissiveIntensity={0.35} />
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

function SeminarHall2({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Tilted twin blocks */}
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

function ConferenceHall({ position }: { position: [number, number, number] }) {
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.y += delta * 0.6;
    }
  });

  return (
    <group position={position}>
      <RoundedBox args={[1.6, 0.7, 1.4]} radius={0.12} position={[0, 0.35, 0]}>
        <meshStandardMaterial color="#1F1F1F" roughness={0.5} metalness={0.2} />
      </RoundedBox>
      {/* Floating ring */}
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

function ApprovalTowers() {
  const towers: { label: string; pos: [number, number, number]; color: string }[] = [
    { label: 'HOD', pos: [-2.2, 0, 0.4], color: '#17A2A2' },
    { label: 'Principal', pos: [0, 0, 0.4], color: '#F2B134' },
    { label: 'Venue Incharge', pos: [2.2, 0, 0.4], color: '#E4572E' },
  ];

  return (
    <group>
      {/* Glowing connecting path */}
      <mesh position={[0, 0.03, 0.4]}>
        <boxGeometry args={[4.8, 0.06, 0.22]} />
        <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
      </mesh>

      {towers.map((t) => (
        <group key={t.label} position={t.pos}>
          <RoundedBox args={[0.65, 1.4, 0.65]} radius={0.08} position={[0, 0.7, 0]}>
            <meshStandardMaterial color="#272727" roughness={0.4} metalness={0.25} />
          </RoundedBox>
          <mesh position={[0, 1.52, 0]}>
            <boxGeometry args={[0.42, 0.16, 0.42]} />
            <meshBasicMaterial color={t.color} toneMapped={false} />
          </mesh>
          <Text position={[0, 2.0, 0]} fontSize={0.24} color="#FFFFFF" anchorX="center">
            {t.label}
          </Text>
        </group>
      ))}
    </group>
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

function FloatingCalendarTiles() {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.children.forEach((child, i) => {
      child.position.y = 3.1 + Math.sin(t * 1.1 + i * 1.3) * 0.22;
      child.rotation.y = Math.sin(t * 0.5 + i) * 0.3;
    });
  });

  return (
    <group ref={groupRef}>
      <RoundedBox args={[0.85, 0.85, 0.08]} radius={0.08} position={[-3.2, 3.1, -3.4]}>
        <meshStandardMaterial color="#272727" />
      </RoundedBox>
      <RoundedBox args={[0.75, 0.75, 0.08]} radius={0.08} position={[3.2, 3.1, 0.8]}>
        <meshStandardMaterial color="#313131" />
      </RoundedBox>
    </group>
  );
}

function DriftingParticles() {
  const count = 80;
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
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.03;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.06} color="#9B9B9B" transparent opacity={0.65} />
    </points>
  );
}

export default function CampusWorld() {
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
      className="w-full h-full"
    >
      <color attach="background" args={['#000000']} />
      <fog attach="fog" args={['#000000', 14, 34]} />

      <ambientLight intensity={0.45} />
      <directionalLight position={[6, 12, 8]} intensity={1.1} />
      <pointLight position={[0, 4, 2]} intensity={0.8} color="#ffffff" />

      {/* Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[48, 48]} />
        <meshStandardMaterial color="#0b0b0b" roughness={0.95} />
      </mesh>

      <MainAuditorium position={DARK_VENUES[0].position} />
      <SeminarHall1 position={DARK_VENUES[1].position} />
      <SeminarHall2 position={DARK_VENUES[2].position} />
      <ConferenceHall position={DARK_VENUES[3].position} />

      <ApprovalTowers />
      <InstancedTrees />
      <StreetLamps />
      <FloatingCalendarTiles />
      <DriftingParticles />

      <OrbitControls
        enableDamping
        dampingFactor={0.06}
        maxPolarAngle={Math.PI / 2.15}
        minDistance={5}
        maxDistance={24}
      />

      <EffectComposer>
        <Bloom luminanceThreshold={0.8} mipmapBlur intensity={0.75} />
      </EffectComposer>
    </Canvas>
  );
}
