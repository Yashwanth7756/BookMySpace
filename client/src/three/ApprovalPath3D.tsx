import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';
import { BookingStatus, Approval } from '../types';

function ConfirmationTicket3D({ venueName }: { venueName: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.9) * 0.45;
      ref.current.position.y = 2.6 + Math.sin(state.clock.elapsedTime * 1.4) * 0.1;
    }
  });

  return (
    <group ref={ref} position={[0, 2.6, 0.8]}>
      <RoundedBox args={[2.8, 1.15, 0.12]} radius={0.1}>
        <meshStandardMaterial color="#1F1F1F" roughness={0.35} metalness={0.25} />
      </RoundedBox>
      <mesh position={[0, 0.36, 0.08]}>
        <boxGeometry args={[2.4, 0.1, 0.02]} />
        <meshBasicMaterial color="#22C55E" />
      </mesh>
      <Text position={[0, 0.08, 0.08]} fontSize={0.2} color="#FFFFFF" anchorX="center">
        CONFIRMED · {venueName}
      </Text>
      <Text position={[0, -0.24, 0.08]} fontSize={0.13} color="#9B9B9B" anchorX="center">
        HOD · Principal · Venue Incharge Approved
      </Text>
    </group>
  );
}

export function ApprovalPath3D({
  status,
  venueName,
  history,
}: {
  status: BookingStatus;
  venueName: string;
  history: Approval[];
}) {
  const rejectedRole = history.find((h) => h.decision === 'REJECTED')?.role;
  const approvedRoles = new Set(history.filter((h) => h.decision === 'APPROVED').map((h) => h.role));

  const towers = [
    { role: 'HOD', label: 'HOD', x: -2.4, activeStatus: 'PENDING_HOD' },
    { role: 'PRINCIPAL', label: 'Principal', x: 0, activeStatus: 'PENDING_PRINCIPAL' },
    { role: 'VENUE_INCHARGE', label: 'Venue Incharge', x: 2.4, activeStatus: 'PENDING_INCHARGE' },
  ];

  const planeX =
    status === 'PENDING_HOD'
      ? -2.4
      : status === 'PENDING_PRINCIPAL'
      ? 0
      : status === 'PENDING_INCHARGE'
      ? 2.4
      : status === 'CONFIRMED'
      ? 3.2
      : towers.find((t) => t.role === rejectedRole)?.x ?? -2.4;

  return (
    <div className="w-full h-[300px] rounded-2xl glass overflow-hidden">
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 3.2, 6.8], fov: 42 }}>
        <color attach="background" args={['#000000']} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[4, 8, 5]} intensity={1.1} />

        {/* Ground & glowing path */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[18, 12]} />
          <meshStandardMaterial color="#0b0b0b" />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[5.4, 0.05, 0.2]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>

        {towers.map((t) => {
          const isRejected = rejectedRole === t.role;
          const isApproved = approvedRoles.has(t.role as Approval['role']);
          const isCurrent = status === t.activeStatus;
          const color = isRejected
            ? '#EF4444'
            : isApproved
            ? '#22C55E'
            : isCurrent
            ? '#F2B134'
            : '#313131';

          return (
            <group key={t.role} position={[t.x, 0, 0]}>
              <RoundedBox args={[0.8, 1.5, 0.8]} radius={0.08} position={[0, 0.75, 0]}>
                <meshStandardMaterial color="#1F1F1F" emissive={color} emissiveIntensity={0.45} />
              </RoundedBox>
              <mesh position={[0, 1.62, 0]}>
                <boxGeometry args={[0.45, 0.16, 0.45]} />
                <meshBasicMaterial color={color} />
              </mesh>
              <Text position={[0, 2.05, 0]} fontSize={0.22} color="#FFFFFF" anchorX="center">
                {t.label}
              </Text>
            </group>
          );
        })}

        {/* Parked glowing paper plane */}
        {status !== 'CONFIRMED' && (
          <mesh position={[planeX, 2.55, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.22, 0.75, 4]} />
            <meshBasicMaterial color={status === 'REJECTED' ? '#EF4444' : '#FFFFFF'} />
          </mesh>
        )}

        {/* Confirmed spinning 3D ticket */}
        {status === 'CONFIRMED' && <ConfirmationTicket3D venueName={venueName} />}
      </Canvas>
    </div>
  );
}
