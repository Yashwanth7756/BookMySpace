import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';

function SeatGrid({ capacity, accent }: { capacity: number; accent: string }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const startTimeRef = useRef<number | null>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const cols = capacity >= 500 ? 40 : capacity >= 120 ? 15 : 10;
  const rows = Math.ceil(capacity / cols);

  const coords = useMemo(() => {
    const arr: { x: number; z: number; row: number; col: number }[] = [];
    const spacingX = capacity >= 500 ? 0.16 : 0.34;
    const spacingZ = capacity >= 500 ? 0.18 : 0.36;
    for (let i = 0; i < capacity; i++) {
      const row = Math.floor(i / cols);
      const col = i % cols;
      const x = (col - (cols - 1) / 2) * spacingX;
      const z = 0.6 + (row - rows / 2) * spacingZ;
      arr.push({ x, z, row, col });
    }
    return arr;
  }, [capacity, cols, rows]);

  useEffect(() => {
    startTimeRef.current = null;
  }, [capacity]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    if (startTimeRef.current === null) {
      startTimeRef.current = state.clock.elapsedTime;
    }
    const elapsed = state.clock.elapsedTime - startTimeRef.current;
    const seatScale = capacity >= 500 ? 0.1 : 0.22;

    coords.forEach((c, i) => {
      const dropStart = c.row * 0.05;
      const dropT = Math.max(0, Math.min(1, (elapsed - dropStart) * 3.2));
      const dropY = (1 - dropT) * 2.5;
      const wave = dropT >= 1 ? Math.sin(elapsed * 3.0 - c.row * 0.45 - c.col * 0.15) * 0.06 : 0;

      dummy.position.set(c.x, 0.2 + c.row * 0.02 + dropY + wave, c.z);
      dummy.scale.setScalar(dropT > 0.01 ? seatScale : 0.0001);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, capacity]}>
      <boxGeometry args={[1, 0.9, 1]} />
      <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.25} />
    </instancedMesh>
  );
}

export function VenueHall3D({
  venueName,
  capacity,
  accent,
}: {
  venueName: string;
  capacity: number;
  accent: string;
}) {
  return (
    <div className="w-full h-[340px] rounded-2xl glass overflow-hidden">
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 4.2, 7.2], fov: 42 }}>
        <color attach="background" args={['#000000']} />
        <ambientLight intensity={0.65} />
        <directionalLight position={[4, 8, 5]} intensity={1.1} />

        {/* Hall floor */}
        <RoundedBox args={[7.8, 0.2, 6.2]} radius={0.08} position={[0, -0.05, 0.4]}>
          <meshStandardMaterial color="#181818" />
        </RoundedBox>

        {/* Stage & Screen */}
        <RoundedBox args={[4.4, 0.35, 1.4]} radius={0.06} position={[0, 0.2, -2.0]}>
          <meshStandardMaterial color="#272727" />
        </RoundedBox>
        <mesh position={[0, 1.25, -2.5]}>
          <planeGeometry args={[3.6, 1.5]} />
          <meshBasicMaterial color={accent} />
        </mesh>
        <Text position={[0, 1.25, -2.45]} fontSize={0.22} color="#FFFFFF" anchorX="center">
          {venueName} · {capacity} seats
        </Text>

        {/* Instanced seats: 1 per unit of capacity */}
        <SeatGrid capacity={capacity} accent={accent} />

        <OrbitControls enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2.1} />
      </Canvas>
    </div>
  );
}

export function BookingBuilding3D({
  accent,
  windowsLit,
  launched,
}: {
  accent: string;
  windowsLit: boolean;
  launched: boolean;
}) {
  return (
    <div className="w-full h-[260px] rounded-2xl glass overflow-hidden">
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 2.8, 5.2], fov: 42 }}>
        <color attach="background" args={['#000000']} />
        <ambientLight intensity={0.55} />
        <directionalLight position={[4, 6, 4]} intensity={1.1} />

        <BookingRig accent={accent} windowsLit={windowsLit} launched={launched} />
      </Canvas>
    </div>
  );
}

function BookingRig({
  accent,
  windowsLit,
  launched,
}: {
  accent: string;
  windowsLit: boolean;
  launched: boolean;
}) {
  const planeRef = useRef<THREE.Mesh>(null);
  const progressRef = useRef(0);

  useFrame((_, delta) => {
    if (!planeRef.current) return;
    if (launched) {
      progressRef.current = Math.min(1, progressRef.current + delta * 1.4);
      const t = progressRef.current;
      planeRef.current.position.set(t * 4.5, 1.4 + Math.sin(t * Math.PI) * 1.6, -t * 2);
      planeRef.current.visible = true;
    } else {
      progressRef.current = 0;
      planeRef.current.visible = false;
    }
  });

  return (
    <group>
      <RoundedBox args={[2.4, 1.3, 2.0]} radius={0.12} position={[0, 0.65, 0]}>
        <meshStandardMaterial color="#1F1F1F" />
      </RoundedBox>
      <mesh position={[0, 0.7, 1.02]}>
        <boxGeometry args={[1.8, 0.3, 0.04]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={windowsLit ? 1.4 : 0.15}
        />
      </mesh>
      <mesh ref={planeRef} visible={false} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.2, 0.7, 4]} />
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
    </group>
  );
}
