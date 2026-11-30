import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

type DoorProps = {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  height?: number;
  initialOpenAngle?: number;
  hingeSide?: 'left' | 'right';
  isExterior?: boolean;
};

export function InteractiveDoor({
  position,
  rotationY = 0,
  width = 0.88,
  height = 2.1,
  initialOpenAngle = -0.85,
  hingeSide = 'left',
  isExterior = false,
}: DoorProps) {
  const [isOpen, setIsOpen] = useState(true);
  const pivotRef = useRef<THREE.Group>(null);
  const currentAngle = useRef(initialOpenAngle);

  useFrame((_, delta) => {
    const target = isOpen ? initialOpenAngle : 0;
    currentAngle.current = THREE.MathUtils.lerp(currentAngle.current, target, 1 - Math.exp(-9 * delta));
    if (pivotRef.current) pivotRef.current.rotation.y = currentAngle.current;
  });

  const hingeOffset = hingeSide === 'left' ? -width / 2 : width / 2;
  const leafOffset = hingeSide === 'left' ? width / 2 : -width / 2;
  const frameColor = isExterior ? '#3c3631' : '#6e543d';
  const leafColor = isExterior ? '#5a3d29' : '#8c6b4f';

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Frame jambs & lintel */}
      <mesh position={[-width / 2 - 0.025, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.05, height, 0.16]} />
        <meshStandardMaterial color={frameColor} roughness={0.55} />
      </mesh>
      <mesh position={[width / 2 + 0.025, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.05, height, 0.16]} />
        <meshStandardMaterial color={frameColor} roughness={0.55} />
      </mesh>
      <mesh position={[0, height + 0.025, 0]} castShadow receiveShadow>
        <boxGeometry args={[width + 0.1, 0.05, 0.16]} />
        <meshStandardMaterial color={frameColor} roughness={0.55} />
      </mesh>

      {/* Threshold sill for exterior entry */}
      {isExterior && (
        <mesh position={[0, 0.01, 0]} receiveShadow>
          <boxGeometry args={[width + 0.06, 0.02, 0.2]} />
          <meshStandardMaterial color="#8f8980" roughness={0.5} metalness={0.25} />
        </mesh>
      )}

      {/* Hinged door leaf (click to open/close) */}
      <group
        ref={pivotRef}
        position={[hingeOffset, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((v) => !v);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh position={[leafOffset, height / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[width - 0.02, height - 0.02, isExterior ? 0.055 : 0.042]} />
          <meshStandardMaterial color={leafColor} roughness={0.5} />
        </mesh>
        {/* Decorative door panel inset */}
        <mesh position={[leafOffset, height * 0.56, isExterior ? 0.03 : 0.023]}>
          <boxGeometry args={[width * 0.62, height * 0.56, 0.008]} />
          <meshStandardMaterial color={isExterior ? '#4a3121' : '#7a5c42'} roughness={0.6} />
        </mesh>
        {/* Brushed brass handles on both sides */}
        <mesh position={[leafOffset + (hingeSide === 'left' ? width * 0.38 : -width * 0.38), 1.0, 0.036]} castShadow>
          <boxGeometry args={[0.11, 0.022, 0.04]} />
          <meshStandardMaterial color="#d4b375" roughness={0.25} metalness={0.8} />
        </mesh>
        <mesh position={[leafOffset + (hingeSide === 'left' ? width * 0.38 : -width * 0.38), 1.0, -0.036]} castShadow>
          <boxGeometry args={[0.11, 0.022, 0.04]} />
          <meshStandardMaterial color="#d4b375" roughness={0.25} metalness={0.8} />
        </mesh>
      </group>
    </group>
  );
}

type WindowProps = {
  position: [number, number, number];
  rotationY?: number;
  width: number;
  height: number;
  frosted?: boolean;
  isSlidingDoor?: boolean;
  hasRadiator?: boolean;
};

export function ArchitecturalWindow({
  position,
  rotationY = 0,
  width,
  height,
  frosted = false,
  isSlidingDoor = false,
  hasRadiator = false,
}: WindowProps) {
  const frameColor = isSlidingDoor ? '#3a3d42' : '#f2efe9';
  const panes = isSlidingDoor ? 3 : 2;
  const paneW = (width - 0.08) / panes;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Perimeter frame */}
      <mesh position={[0, height / 2 - 0.025, 0]} castShadow>
        <boxGeometry args={[width, 0.055, 0.16]} />
        <meshStandardMaterial color={frameColor} roughness={0.38} metalness={isSlidingDoor ? 0.4 : 0.08} />
      </mesh>
      <mesh position={[0, -height / 2 + 0.025, 0]} castShadow>
        <boxGeometry args={[width + 0.06, 0.055, 0.2]} />
        <meshStandardMaterial color={frameColor} roughness={0.38} metalness={isSlidingDoor ? 0.4 : 0.08} />
      </mesh>
      <mesh position={[-width / 2 + 0.025, 0, 0]} castShadow>
        <boxGeometry args={[0.055, height, 0.16]} />
        <meshStandardMaterial color={frameColor} roughness={0.38} metalness={isSlidingDoor ? 0.4 : 0.08} />
      </mesh>
      <mesh position={[width / 2 - 0.025, 0, 0]} castShadow>
        <boxGeometry args={[0.055, height, 0.16]} />
        <meshStandardMaterial color={frameColor} roughness={0.38} metalness={isSlidingDoor ? 0.4 : 0.08} />
      </mesh>

      {/* Vertical mullions */}
      {Array.from({ length: panes - 1 }).map((_, idx) => {
        const mx = -width / 2 + 0.04 + paneW * (idx + 1);
        return (
          <mesh key={idx} position={[mx, 0, 0]}>
            <boxGeometry args={[0.04, height - 0.06, 0.08]} />
            <meshStandardMaterial color={frameColor} roughness={0.38} />
          </mesh>
        );
      })}

      {/* Horizontal 4-pane transom bar for crisp architectural windows */}
      {!isSlidingDoor && (
        <mesh position={[0, 0.04, 0]}>
          <boxGeometry args={[width - 0.06, 0.036, 0.08]} />
          <meshStandardMaterial color={frameColor} roughness={0.38} />
        </mesh>
      )}

      {/* Glass pane */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[width - 0.06, height - 0.06, 0.02]} />
        <meshPhysicalMaterial
          color={frosted ? '#e6eef2' : '#cde4f0'}
          transparent
          opacity={frosted ? 0.65 : 0.25}
          roughness={frosted ? 0.65 : 0.08}
          metalness={0.05}
        />
      </mesh>

      {/* Optional under-window radiator like in reference image */}
      {hasRadiator && (
        <mesh position={[0, -height / 2 - 0.34, 0.12]} castShadow>
          <boxGeometry args={[Math.min(width * 0.72, 1.05), 0.44, 0.07]} />
          <meshStandardMaterial color="#e8e6e1" roughness={0.35} metalness={0.25} />
        </mesh>
      )}

      {/* Soft linen curtain panels flanking balcony sliding doors */}
      {isSlidingDoor && (
        <>
          <mesh position={[-width / 2 + 0.16, 0.02, 0.14]} castShadow>
            <boxGeometry args={[0.28, height + 0.08, 0.08]} />
            <meshStandardMaterial color="#e7e1d5" roughness={0.92} />
          </mesh>
          <mesh position={[width / 2 - 0.16, 0.02, 0.14]} castShadow>
            <boxGeometry args={[0.28, height + 0.08, 0.08]} />
            <meshStandardMaterial color="#e7e1d5" roughness={0.92} />
          </mesh>
        </>
      )}
    </group>
  );
}

export function WallArtFrame({
  position,
  rotationY = 0,
  width = 0.95,
  height = 0.65,
  accentColor = '#8c694a',
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  height?: number;
  accentColor?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow>
        <boxGeometry args={[width, height, 0.035]} />
        <meshStandardMaterial color="#3c3229" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0, 0.015]}>
        <boxGeometry args={[width - 0.07, height - 0.07, 0.015]} />
        <meshStandardMaterial color="#f2ece2" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0, 0.022]}>
        <boxGeometry args={[width * 0.56, height * 0.54, 0.01]} />
        <meshStandardMaterial color={accentColor} roughness={0.75} />
      </mesh>
    </group>
  );
}

export function PlantPot({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.13, 0.4, 16]} />
        <meshStandardMaterial color="#b97b56" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.48, 0]} castShadow>
        <dodecahedronGeometry args={[0.24, 1]} />
        <meshStandardMaterial color="#4e6f4a" roughness={0.82} />
      </mesh>
      <mesh position={[0.1, 0.68, 0.05]} castShadow>
        <dodecahedronGeometry args={[0.18, 1]} />
        <meshStandardMaterial color="#5c8256" roughness={0.82} />
      </mesh>
    </group>
  );
}

export function OutsidePorch({
  position,
  rotationY = 0,
  unitLabel,
  evening,
}: {
  position: [number, number, number];
  rotationY?: number;
  unitLabel: string;
  evening: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Exterior landing slab */}
      <mesh position={[0, -0.08, 0]} receiveShadow>
        <boxGeometry args={[1.9, 0.14, 1.3]} />
        <meshStandardMaterial color="#8f897e" roughness={0.82} />
      </mesh>
      {/* Welcome doormat */}
      <mesh position={[0, 0.008, -0.25]} receiveShadow>
        <boxGeometry args={[0.78, 0.016, 0.46]} />
        <meshStandardMaterial color="#6e5742" roughness={0.95} />
      </mesh>
      {/* Low safety boundary rail (walkable landing perimeter) */}
      <mesh position={[0, 0.48, 0.62]} castShadow userData={{ isCollider: true }}>
        <boxGeometry args={[1.9, 0.96, 0.04]} />
        <meshPhysicalMaterial color="#cfe3ec" transparent opacity={0.28} roughness={0.12} />
      </mesh>
      <mesh position={[0, 0.98, 0.62]} castShadow userData={{ isCollider: true }}>
        <boxGeometry args={[1.94, 0.045, 0.07]} />
        <meshStandardMaterial color="#343638" roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[-0.93, 0.48, 0]} castShadow userData={{ isCollider: true }}>
        <boxGeometry args={[0.04, 0.98, 1.3]} />
        <meshStandardMaterial color="#343638" roughness={0.4} metalness={0.5} />
      </mesh>
      {/* Exterior brass plaque & sconce light */}
      <mesh position={[0.68, 1.55, -0.58]}>
        <boxGeometry args={[0.24, 0.11, 0.02]} />
        <meshStandardMaterial color="#c8a96e" roughness={0.3} metalness={0.75} />
      </mesh>
      <mesh position={[-0.68, 1.82, -0.57]}>
        <boxGeometry args={[0.12, 0.22, 0.08]} />
        <meshStandardMaterial
          color="#2c2d2e"
          emissive="#ffd491"
          emissiveIntensity={evening ? 1.4 : 0.25}
          roughness={0.35}
        />
      </mesh>
      <pointLight position={[-0.68, 1.75, -0.4]} color="#ffd59a" intensity={evening ? 2.2 : 0.3} distance={4} decay={2} />
      <PlantPot position={[0.68, 0, 0.35]} scale={0.85} />
      <mesh position={[0.68, 1.55, -0.57]} name={`plaque_${unitLabel}`} visible={false}>
        <boxGeometry args={[0.01, 0.01, 0.01]} />
      </mesh>
    </group>
  );
}

export function BalconyDeck({
  position,
  width,
  depth = 1.25,
}: {
  position: [number, number, number];
  width: number;
  depth?: number;
}) {
  return (
    <group position={position}>
      <mesh position={[0, -0.08, 0]} receiveShadow>
        <boxGeometry args={[width, 0.14, depth]} />
        <meshStandardMaterial color="#9e9588" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.52, -depth / 2 + 0.02]} castShadow userData={{ isCollider: true }}>
        <boxGeometry args={[width, 1.04, 0.03]} />
        <meshPhysicalMaterial color="#cfe3ec" transparent opacity={0.28} roughness={0.1} />
      </mesh>
      <mesh position={[0, 1.05, -depth / 2 + 0.02]} castShadow userData={{ isCollider: true }}>
        <boxGeometry args={[width + 0.04, 0.045, 0.06]} />
        <meshStandardMaterial color="#343638" roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[-width / 2 + 0.02, 0.52, 0]} castShadow userData={{ isCollider: true }}>
        <boxGeometry args={[0.04, 1.05, depth]} />
        <meshStandardMaterial color="#343638" roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[width / 2 - 0.02, 0.52, 0]} castShadow userData={{ isCollider: true }}>
        <boxGeometry args={[0.04, 1.05, depth]} />
        <meshStandardMaterial color="#343638" roughness={0.4} metalness={0.5} />
      </mesh>
      <group position={[-width * 0.25, 0, 0]}>
        <mesh position={[0, 0.24, 0]} castShadow>
          <boxGeometry args={[0.6, 0.08, 0.6]} />
          <meshStandardMaterial color="#8b6948" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.52, -0.26]} castShadow>
          <boxGeometry args={[0.6, 0.48, 0.08]} />
          <meshStandardMaterial color="#8b6948" roughness={0.65} />
        </mesh>
      </group>
      <mesh position={[-width * 0.06, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.23, 0.23, 0.44, 18]} />
        <meshStandardMaterial color="#d9d2c5" roughness={0.5} />
      </mesh>
      <PlantPot position={[width * 0.34, 0, -0.2]} scale={1.05} />
    </group>
  );
}

export function FireplaceFeature({
  position,
  rotationY = 0,
  evening,
}: {
  position: [number, number, number];
  rotationY?: number;
  evening: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Mantel surround */}
      <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.38, 1.16, 0.36]} />
        <meshStandardMaterial color="#2f3136" roughness={0.65} />
      </mesh>
      {/* Chimney breast */}
      <mesh position={[0, 1.9, -0.04]} castShadow receiveShadow>
        <boxGeometry args={[1.1, 1.5, 0.26]} />
        <meshStandardMaterial color="#393c42" roughness={0.75} />
      </mesh>
      {/* Hearth & glowing fire */}
      <mesh position={[0, 0.46, 0.14]}>
        <boxGeometry args={[0.78, 0.54, 0.12]} />
        <meshStandardMaterial
          color="#1e1b18"
          emissive="#ff7b29"
          emissiveIntensity={evening ? 1.5 : 0.75}
          roughness={0.8}
        />
      </mesh>
      <pointLight position={[0, 0.52, 0.42]} color="#ff9944" intensity={evening ? 2.4 : 0.5} distance={4.5} decay={2} />
    </group>
  );
}

export function SofaLoungeSet({
  position,
  rotationY = 0,
  rugColor = '#7d2f2b',
  evening,
}: {
  position: [number, number, number];
  rotationY?: number;
  rugColor?: string;
  evening: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Patterned medallion area rug */}
      <mesh position={[0.9, 0.008, 0]} receiveShadow>
        <boxGeometry args={[2.75, 0.016, 2.25]} />
        <meshStandardMaterial color={rugColor} roughness={0.94} />
      </mesh>
      <mesh position={[0.9, 0.017, 0]} receiveShadow>
        <boxGeometry args={[2.1, 0.004, 1.65]} />
        <meshStandardMaterial color="#b48f5a" roughness={0.95} transparent opacity={0.35} />
      </mesh>

      {/* Sectional Sofa */}
      <group position={[-0.35, 0, 0]}>
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.24, 2.25]} />
          <meshStandardMaterial color="#b4a38f" roughness={0.85} />
        </mesh>
        <mesh position={[0.55, 0.2, -0.72]} castShadow receiveShadow>
          <boxGeometry args={[0.75, 0.24, 0.8]} />
          <meshStandardMaterial color="#b4a38f" roughness={0.85} />
        </mesh>
        <mesh position={[-0.36, 0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.2, 0.52, 2.25]} />
          <meshStandardMaterial color="#a6947f" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.44, 1.04]} castShadow>
          <boxGeometry args={[0.92, 0.36, 0.16]} />
          <meshStandardMaterial color="#a6947f" roughness={0.85} />
        </mesh>
        <mesh position={[0.25, 0.44, -1.04]} castShadow>
          <boxGeometry args={[1.4, 0.36, 0.16]} />
          <meshStandardMaterial color="#a6947f" roughness={0.85} />
        </mesh>
        {[-0.62, 0, 0.62].map((pz, idx) => (
          <group key={idx}>
            <mesh position={[-0.18, 0.55, pz]} castShadow>
              <boxGeometry args={[0.16, 0.4, 0.58]} />
              <meshStandardMaterial color="#c4b5a3" roughness={0.9} />
            </mesh>
            {idx !== 1 && (
              <mesh position={[0.02, 0.46, pz]} rotation={[0.15, 0.2, -0.25]} castShadow>
                <boxGeometry args={[0.12, 0.3, 0.3]} />
                <meshStandardMaterial color={idx === 0 ? '#8c694a' : '#586b5c'} roughness={0.9} />
              </mesh>
            )}
          </group>
        ))}
      </group>

      {/* Coffee table with decorative tray & ceramic vase */}
      <group position={[1.05, 0, 0.05]}>
        <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.05, 1.12]} />
          <meshStandardMaterial color="#8d6847" roughness={0.48} />
        </mesh>
        <mesh position={[0, 0.38, -0.2]} castShadow>
          <boxGeometry args={[0.26, 0.04, 0.32]} />
          <meshStandardMaterial color="#3c493f" roughness={0.7} />
        </mesh>
        <mesh position={[0.04, 0.44, 0.22]} castShadow>
          <cylinderGeometry args={[0.06, 0.08, 0.16, 14]} />
          <meshStandardMaterial color="#e4ddd0" roughness={0.4} />
        </mesh>
        <mesh position={[0.04, 0.56, 0.22]} castShadow>
          <dodecahedronGeometry args={[0.09, 1]} />
          <meshStandardMaterial color="#587a53" roughness={0.82} />
        </mesh>
        {[
          [-0.28, -0.45],
          [0.28, -0.45],
          [-0.28, 0.45],
          [0.28, 0.45],
        ].map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.16, lz]} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.32, 8]} />
            <meshStandardMaterial color="#2f302e" roughness={0.4} metalness={0.5} />
          </mesh>
        ))}
      </group>

      {/* Accent Armchair */}
      <group position={[1.1, 0, 1.4]} rotation={[0, Math.PI * 0.85, 0]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <boxGeometry args={[0.68, 0.22, 0.68]} />
          <meshStandardMaterial color="#6e5a49" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.48, -0.26]} castShadow>
          <boxGeometry args={[0.68, 0.48, 0.16]} />
          <meshStandardMaterial color="#6e5a49" roughness={0.82} />
        </mesh>
      </group>

      {/* Floor lamp */}
      <group position={[-0.55, 0, -1.45]}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.17, 0.17, 0.04, 16]} />
          <meshStandardMaterial color="#2d2e2b" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.85, 0]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 1.65, 10]} />
          <meshStandardMaterial color="#2d2e2b" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.68, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.24, 0.3, 18]} />
          <meshStandardMaterial color="#f2eadc" emissive="#ffcf86" emissiveIntensity={evening ? 1.1 : 0.1} roughness={0.8} />
        </mesh>
        <pointLight position={[0, 1.55, 0]} color="#ffd59a" intensity={evening ? 2.4 : 0.25} distance={5} decay={2} />
      </group>
    </group>
  );
}

export function DiningSet({
  position,
  rotationY = 0,
  evening,
}: {
  position: [number, number, number];
  rotationY?: number;
  evening: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.48, 0.055, 0.9]} />
        <meshStandardMaterial color="#8d6847" roughness={0.48} />
      </mesh>
      {[
        [-0.62, -0.35],
        [0.62, -0.35],
        [-0.62, 0.35],
        [0.62, 0.35],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.36, lz]} castShadow>
          <boxGeometry args={[0.055, 0.72, 0.055]} />
          <meshStandardMaterial color="#705136" roughness={0.55} />
        </mesh>
      ))}
      {[
        [-0.36, -0.6, 0],
        [0.36, -0.6, 0],
        [-0.36, 0.6, Math.PI],
        [0.36, 0.6, Math.PI],
      ].map(([cx, cz, ry], i) => (
        <group key={i} position={[cx, 0, cz]} rotation={[0, ry, 0]}>
          <mesh position={[0, 0.44, 0]} castShadow>
            <boxGeometry args={[0.42, 0.05, 0.42]} />
            <meshStandardMaterial color="#87664a" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.68, -0.18]} castShadow>
            <boxGeometry args={[0.42, 0.44, 0.05]} />
            <meshStandardMaterial color="#705136" roughness={0.55} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 2.15, 0]}>
        <cylinderGeometry args={[0.18, 0.28, 0.16, 18]} />
        <meshStandardMaterial color="#2b2c2a" emissive="#ffdba6" emissiveIntensity={evening ? 0.7 : 0.06} roughness={0.4} />
      </mesh>
      <pointLight position={[0, 1.98, 0]} color="#ffdba6" intensity={evening ? 2.2 : 0.25} distance={4.5} decay={2} />
    </group>
  );
}

export function BookcaseUnit({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.95, 2.0, 0.34]} />
        <meshStandardMaterial color="#6e5038" roughness={0.6} />
      </mesh>
      {[0.45, 0.95, 1.45].map((sy, i) => (
        <mesh key={i} position={[0, sy, 0.05]}>
          <boxGeometry args={[0.84, 0.34, 0.28]} />
          <meshStandardMaterial color="#423326" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

export function TVConsole({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.42, 1.6]} />
        <meshStandardMaterial color="#6e513a" roughness={0.55} />
      </mesh>
      <mesh position={[0.08, 0.48, 0]} castShadow>
        <boxGeometry args={[0.08, 0.06, 0.78]} />
        <meshStandardMaterial color="#25272b" roughness={0.35} metalness={0.4} />
      </mesh>
      <mesh position={[0.1, 1.08, 0]} castShadow>
        <boxGeometry args={[0.045, 0.76, 1.35]} />
        <meshStandardMaterial color="#18191b" roughness={0.18} metalness={0.45} />
      </mesh>
    </group>
  );
}

export function MasterBedroomSuite({
  position,
  rotationY = 0,
  evening,
}: {
  position: [number, number, number];
  rotationY?: number;
  evening: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.008, 0.25]} receiveShadow>
        <boxGeometry args={[2.5, 0.015, 2.0]} />
        <meshStandardMaterial color="#dcd4c6" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.16, -0.02]} castShadow receiveShadow>
        <boxGeometry args={[1.78, 0.26, 2.08]} />
        <meshStandardMaterial color="#9e8f7e" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.62, -1.0]} castShadow receiveShadow>
        <boxGeometry args={[1.88, 1.05, 0.1]} />
        <meshStandardMaterial color="#877868" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.36, -0.02]} castShadow receiveShadow>
        <boxGeometry args={[1.66, 0.22, 1.94]} />
        <meshStandardMaterial color="#f5f2eb" roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.4, 0.24]} castShadow receiveShadow>
        <boxGeometry args={[1.7, 0.19, 1.38]} />
        <meshStandardMaterial color="#c9d3dc" roughness={0.9} />
      </mesh>
      {[-0.4, 0.4].map((px, i) => (
        <mesh key={i} position={[px, 0.52, -0.74]} rotation={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.62, 0.14, 0.36]} />
          <meshStandardMaterial color="#ffffff" roughness={0.9} />
        </mesh>
      ))}
      {[-1.16, 1.16].map((nx, i) => (
        <group key={i} position={[nx, 0, -0.82]}>
          <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.46, 0.48, 0.42]} />
            <meshStandardMaterial color="#75563d" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.56, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.06, 0.16, 12]} />
            <meshStandardMaterial color="#343533" roughness={0.4} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.72, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.14, 0.18, 16]} />
            <meshStandardMaterial color="#f5eedf" emissive="#ffcf86" emissiveIntensity={evening ? 1.05 : 0.08} roughness={0.85} />
          </mesh>
          <pointLight position={[0, 0.72, 0]} color="#ffd59a" intensity={evening ? 1.6 : 0.15} distance={3.5} decay={2} />
        </group>
      ))}
    </group>
  );
}

export function WardrobeUnit({
  position,
  rotationY = 0,
  width = 1.7,
  color = '#6e5038',
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  color?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 2.3, 0.58]} />
        <meshStandardMaterial color={color} roughness={0.52} />
      </mesh>
      <mesh position={[-width * 0.18, 1.15, -0.295]}>
        <boxGeometry args={[0.015, 2.2, 0.01]} />
        <meshStandardMaterial color="#423326" />
      </mesh>
      <mesh position={[width * 0.18, 1.15, -0.295]}>
        <boxGeometry args={[0.015, 2.2, 0.01]} />
        <meshStandardMaterial color="#423326" />
      </mesh>
    </group>
  );
}

export function StudyBedroomSet({
  position,
  rotationY = 0,
  bedColor = '#b4c0b2',
  evening,
}: {
  position: [number, number, number];
  rotationY?: number;
  bedColor?: string;
  evening: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Single/Double bed */}
      <group position={[-0.6, 0, -0.2]}>
        <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.25, 0.24, 1.95]} />
          <meshStandardMaterial color="#8f7d69" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.56, -0.94]} castShadow>
          <boxGeometry args={[1.3, 0.95, 0.09]} />
          <meshStandardMaterial color="#796857" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.34, 0]} castShadow>
          <boxGeometry args={[1.18, 0.18, 1.86]} />
          <meshStandardMaterial color="#f2efe8" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.38, 0.25]} castShadow>
          <boxGeometry args={[1.22, 0.16, 1.25]} />
          <meshStandardMaterial color={bedColor} roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.48, -0.68]} rotation={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.58, 0.13, 0.32]} />
          <meshStandardMaterial color="#ffffff" roughness={0.9} />
        </mesh>
      </group>
      {/* Study Desk + Chair + Monitor */}
      <group position={[0.68, 0, 0.45]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 0.045, 0.55]} />
          <meshStandardMaterial color="#8a6849" roughness={0.5} />
        </mesh>
        <mesh position={[-0.48, 0.36, 0]} castShadow>
          <boxGeometry args={[0.045, 0.72, 0.5]} />
          <meshStandardMaterial color="#2f302e" roughness={0.45} />
        </mesh>
        <mesh position={[0.48, 0.36, 0]} castShadow>
          <boxGeometry args={[0.045, 0.72, 0.5]} />
          <meshStandardMaterial color="#2f302e" roughness={0.45} />
        </mesh>
        {/* Monitor */}
        <mesh position={[0, 0.98, -0.14]} castShadow>
          <boxGeometry args={[0.52, 0.32, 0.03]} />
          <meshStandardMaterial color="#18191c" emissive="#4d6480" emissiveIntensity={evening ? 0.55 : 0.2} roughness={0.25} />
        </mesh>
        {/* Office chair */}
        <mesh position={[0, 0.44, 0.42]} castShadow>
          <boxGeometry args={[0.44, 0.05, 0.44]} />
          <meshStandardMaterial color="#36393d" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.68, 0.62]} castShadow>
          <boxGeometry args={[0.42, 0.44, 0.05]} />
          <meshStandardMaterial color="#36393d" roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}

export function BathroomSuite({
  position,
  rotationY = 0,
  evening,
}: {
  position: [number, number, number];
  rotationY?: number;
  evening: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Vanity Cabinet + Vessel Basin + Backlit Mirror */}
      <group position={[-0.25, 0, -0.68]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.46, 0.46]} />
          <meshStandardMaterial color="#6e543e" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.66, 0]} castShadow>
          <boxGeometry args={[0.96, 0.04, 0.48]} />
          <meshStandardMaterial color="#f2efe9" roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.75, 0.02]} castShadow>
          <cylinderGeometry args={[0.19, 0.16, 0.14, 18]} />
          <meshStandardMaterial color="#ffffff" roughness={0.14} />
        </mesh>
        <mesh position={[0, 1.48, -0.24]}>
          <boxGeometry args={[0.85, 0.74, 0.03]} />
          <meshStandardMaterial
            color="#d8e4ea"
            roughness={0.08}
            metalness={0.85}
            emissive="#ffe7bd"
            emissiveIntensity={evening ? 0.42 : 0.06}
          />
        </mesh>
        {evening && <pointLight position={[0, 1.48, -0.05]} color="#fff0d1" intensity={1.3} distance={3} decay={2} />}
      </group>

      {/* Front-loading Washing Machine (like reference image) */}
      <group position={[-0.7, 0, 0.56]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.6, 0.84, 0.58]} />
          <meshStandardMaterial color="#f3f3f1" roughness={0.32} />
        </mesh>
        <mesh position={[0.305, 0.44, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.18, 0.18, 0.02, 20]} />
          <meshStandardMaterial color="#2c3035" roughness={0.2} metalness={0.65} />
        </mesh>
      </group>

      {/* Modern WC */}
      <group position={[0.05, 0, 0.65]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <boxGeometry args={[0.38, 0.42, 0.54]} />
          <meshStandardMaterial color="#ffffff" roughness={0.15} />
        </mesh>
        <mesh position={[0, 0.58, 0.2]} castShadow>
          <boxGeometry args={[0.38, 0.36, 0.16]} />
          <meshStandardMaterial color="#ffffff" roughness={0.15} />
        </mesh>
      </group>

      {/* Walk-in Glass Shower Enclosure */}
      <group position={[0.72, 0, -0.18]}>
        <mesh position={[-0.42, 1.05, 0]} castShadow>
          <boxGeometry args={[0.025, 2.1, 1.05]} />
          <meshPhysicalMaterial color="#d8ecf2" transparent opacity={0.3} roughness={0.08} />
        </mesh>
        <mesh position={[0.32, 1.15, 0]} castShadow>
          <cylinderGeometry args={[0.015, 0.015, 2.1, 8]} />
          <meshStandardMaterial color="#d4d7dc" roughness={0.2} metalness={0.88} />
        </mesh>
        <mesh position={[0.16, 2.18, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 0.025, 18]} />
          <meshStandardMaterial color="#d4d7dc" roughness={0.2} metalness={0.88} />
        </mesh>
      </group>
    </group>
  );
}

export function KitchenAppliances({
  cooktopPos,
  sinkPos,
  fridgePos,
  ledPos,
  ledWidth = 3.2,
  evening,
}: {
  cooktopPos: [number, number, number];
  sinkPos: [number, number, number];
  fridgePos: [number, number, number];
  ledPos: [number, number, number];
  ledWidth?: number;
  evening: boolean;
}) {
  return (
    <group>
      {/* Under-cabinet LED strip */}
      <mesh position={ledPos}>
        <boxGeometry args={[ledWidth, 0.02, 0.04]} />
        <meshStandardMaterial color="#fff7e2" emissive="#ffe5b5" emissiveIntensity={evening ? 1.5 : 0.25} />
      </mesh>
      {evening && <pointLight position={[ledPos[0], 1.5, ledPos[2] + 0.6]} color="#ffe1b0" intensity={1.7} distance={4} decay={2} />}

      {/* Induction cooktop & chimney hood */}
      <mesh position={cooktopPos} castShadow>
        <boxGeometry args={[0.68, 0.02, 0.48]} />
        <meshStandardMaterial color="#18191c" roughness={0.12} metalness={0.35} />
      </mesh>
      <mesh position={[cooktopPos[0], 1.88, cooktopPos[2] - 0.03]} castShadow>
        <boxGeometry args={[0.76, 0.14, 0.46]} />
        <meshStandardMaterial color="#bfc4c9" roughness={0.28} metalness={0.78} />
      </mesh>
      <mesh position={[cooktopPos[0], 2.35, cooktopPos[2] - 0.14]} castShadow>
        <boxGeometry args={[0.26, 0.85, 0.22]} />
        <meshStandardMaterial color="#bfc4c9" roughness={0.28} metalness={0.78} />
      </mesh>

      {/* Sink & chrome gooseneck faucet */}
      <mesh position={sinkPos}>
        <boxGeometry args={[0.64, 0.02, 0.44]} />
        <meshStandardMaterial color="#9ea3a8" roughness={0.25} metalness={0.82} />
      </mesh>
      <mesh position={[sinkPos[0], 1.07, sinkPos[2] - 0.2]} castShadow>
        <cylinderGeometry args={[0.018, 0.022, 0.3, 10]} />
        <meshStandardMaterial color="#d0d4d9" roughness={0.2} metalness={0.88} />
      </mesh>

      {/* Tall Refrigerator */}
      <group position={fridgePos}>
        <mesh position={[0, 0.98, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 1.96, 0.74]} />
          <meshStandardMaterial color="#c4c8cd" roughness={0.28} metalness={0.62} />
        </mesh>
        <mesh position={[-0.37, 1.02, 0]}>
          <boxGeometry args={[0.02, 1.92, 0.015]} />
          <meshStandardMaterial color="#55595e" roughness={0.4} metalness={0.5} />
        </mesh>
      </group>
    </group>
  );
}
