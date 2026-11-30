import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { ContactShadows, Environment, Html, OrbitControls, PointerLockControls } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useStudio, type FinishCategory, type RoomName, type UnitType } from '../store/studio';
import {
  ArchitecturalWindow,
  BalconyDeck,
  BathroomSuite,
  BookcaseUnit,
  DiningSet,
  FireplaceFeature,
  InteractiveDoor,
  KitchenAppliances,
  MasterBedroomSuite,
  OutsidePorch,
  PlantPot,
  SofaLoungeSet,
  StudyBedroomSet,
  TVConsole,
  WallArtFrame,
  WardrobeUnit,
} from './ApartmentFurniture';
import { detectMaterialKind, getMaterialProps, getProceduralTexture } from './sceneTextures';

const WALL_H = 2.8;
const CORE_T = 0.095;
const FACE_T = 0.015;
const FACE_OFFSET = CORE_T / 2 + FACE_T / 2;

const SLOT_META: Record<string, { room: RoomName; category: FinishCategory; label: string }> = {
  floor_living: { room: 'Living Room', category: 'FLOOR', label: 'Living & Dining Floor' },
  wall_living_north: { room: 'Living Room', category: 'WALL', label: 'Living & Dining Walls' },
  floor_kitchen: { room: 'Kitchen', category: 'FLOOR', label: 'Kitchen Floor' },
  wall_kitchen_north: { room: 'Kitchen', category: 'WALL', label: 'Kitchen Walls' },
  cab_kitchen_base: { room: 'Kitchen', category: 'CABINET', label: 'Kitchen Cabinets' },
  top_kitchen: { room: 'Kitchen', category: 'COUNTERTOP', label: 'Kitchen Countertop' },
  splash_kitchen: { room: 'Kitchen', category: 'BACKSPLASH', label: 'Kitchen Backsplash' },
  floor_bed1: { room: 'Master Bedroom', category: 'FLOOR', label: 'Master Bedroom Floor' },
  wall_bed1_north: { room: 'Master Bedroom', category: 'WALL', label: 'Master Bedroom Walls' },
  floor_bed2: { room: 'Bedroom 2', category: 'FLOOR', label: 'Bedroom 2 Floor' },
  wall_bed2_north: { room: 'Bedroom 2', category: 'WALL', label: 'Bedroom 2 Walls' },
  floor_bed3: { room: 'Bedroom 3', category: 'FLOOR', label: 'Bedroom 3 Floor' },
  wall_bed3_north: { room: 'Bedroom 3', category: 'WALL', label: 'Bedroom 3 Walls' },
  floor_bath: { room: 'Bathroom', category: 'FLOOR', label: 'Bathroom Floor' },
  wall_bath_north: { room: 'Bathroom', category: 'WALL', label: 'Bathroom Walls' },
};

type ReactiveBoxProps = {
  position: [number, number, number];
  size: [number, number, number];
  slotKey: string;
  defaultColor: string;
  repeat?: [number, number];
  castShadow?: boolean;
  receiveShadow?: boolean;
  interactive?: boolean;
  isCollider?: boolean;
};

function ReactiveBox({
  position,
  size,
  slotKey,
  defaultColor,
  repeat = [3, 3],
  castShadow = true,
  receiveShadow = true,
  interactive = true,
  isCollider = false,
}: ReactiveBoxProps) {
  const colorHex = useStudio((s) => s.surfaceColors[slotKey] ?? defaultColor);
  const finishName = useStudio((s) => s.surfaceFinishNames[slotKey]);
  const hoveredSlot = useStudio((s) => s.hoveredSlot);
  const selectedSlot = useStudio((s) => s.selectedSlot);
  const view = useStudio((s) => s.view);
  const setHoveredSlot = useStudio((s) => s.setHoveredSlot);
  const selectInScene = useStudio((s) => s.selectInScene);

  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const targetColor = useMemo(() => new THREE.Color(colorHex), [colorHex]);
  const kind = useMemo(() => detectMaterialKind(finishName, slotKey), [finishName, slotKey]);
  const matProps = useMemo(() => getMaterialProps(kind), [kind]);
  const texture = useMemo(() => getProceduralTexture(kind, repeat[0], repeat[1]), [kind, repeat]);

  const isHovered = interactive && view === 'dollhouse' && hoveredSlot === slotKey;
  const isSelected = interactive && view === 'dollhouse' && selectedSlot === slotKey;

  useFrame(({ clock }, delta) => {
    const mat = matRef.current;
    if (!mat) return;
    mat.color.lerp(targetColor, 1 - Math.exp(-10 * delta));
    const targetEmissive = isHovered ? 0.16 : isSelected ? 0.07 + Math.sin(clock.elapsedTime * 3.2) * 0.03 : 0;
    mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, targetEmissive, 1 - Math.exp(-12 * delta));
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive || view !== 'dollhouse') return;
    e.stopPropagation();
    const meta = SLOT_META[slotKey];
    if (meta) selectInScene(meta.room, meta.category, slotKey);
  };

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    if (!interactive || view !== 'dollhouse') return;
    e.stopPropagation();
    setHoveredSlot(slotKey);
    document.body.style.cursor = 'pointer';
  };

  const handleOut = () => {
    if (!interactive) return;
    if (useStudio.getState().hoveredSlot === slotKey) {
      setHoveredSlot(null);
      document.body.style.cursor = 'auto';
    }
  };

  return (
    <mesh
      position={position}
      name={slotKey}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      userData={isCollider ? { isCollider: true } : undefined}
      onClick={handleClick}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
    >
      <boxGeometry args={size} />
      <meshStandardMaterial
        ref={matRef}
        color={colorHex}
        map={texture}
        roughness={matProps.roughness}
        metalness={matProps.metalness}
        emissive="#9b7651"
        emissiveIntensity={0}
      />
    </mesh>
  );
}

type Opening = { from: number; to: number; bottomY: number; topY: number };

type WallDef = {
  axis: 'x' | 'z';
  coord: number;
  start: number;
  end: number;
  negSlot?: string;
  posSlot?: string;
  exteriorSide?: 'neg' | 'pos';
  opening?: Opening;
};

function WallPiece({
  center,
  size,
  axis,
  negSlot,
  posSlot,
  exteriorSide,
}: {
  center: [number, number, number];
  size: [number, number, number];
  axis: 'x' | 'z';
  negSlot?: string;
  posSlot?: string;
  exteriorSide?: 'neg' | 'pos';
}) {
  const [cx, cy, cz] = center;
  const [sx, sy, sz] = size;

  const negCenter: [number, number, number] = axis === 'x' ? [cx, cy, cz - FACE_OFFSET] : [cx - FACE_OFFSET, cy, cz];
  const posCenter: [number, number, number] = axis === 'x' ? [cx, cy, cz + FACE_OFFSET] : [cx + FACE_OFFSET, cy, cz];
  const faceSize: [number, number, number] = axis === 'x' ? [sx, sy, FACE_T] : [FACE_T, sy, sz];
  const repX = Math.max(1, Math.round((axis === 'x' ? sx : sz) * 0.8));
  const repY = Math.max(1, Math.round(sy * 0.8));
  const isFullHeight = Math.abs(cy + sy / 2 - WALL_H) < 0.03;

  return (
    <group>
      {/* Structural wall core (collider for walkthrough) */}
      <mesh position={center} castShadow receiveShadow userData={{ isCollider: true }}>
        <boxGeometry args={size} />
        <meshStandardMaterial color="#cfd4dc" roughness={0.82} />
      </mesh>

      {/* Crisp white architectural cutaway cap along top of walls (as in reference image) */}
      {isFullHeight && (
        <mesh position={[cx, WALL_H + 0.01, cz]} receiveShadow>
          <boxGeometry args={axis === 'x' ? [sx + 0.02, 0.02, CORE_T + FACE_T * 2 + 0.01] : [CORE_T + FACE_T * 2 + 0.01, 0.02, sz + 0.02]} />
          <meshStandardMaterial color="#f6f4ef" roughness={0.55} />
        </mesh>
      )}

      {negSlot ? (
        <ReactiveBox
          position={negCenter}
          size={faceSize}
          slotKey={negSlot}
          defaultColor="#eee9dc"
          repeat={[repX, repY]}
          castShadow={false}
        />
      ) : (
        exteriorSide === 'neg' && (
          <mesh position={negCenter} castShadow receiveShadow>
            <boxGeometry args={faceSize} />
            <meshStandardMaterial color="#7b8ba1" roughness={0.85} />
          </mesh>
        )
      )}

      {posSlot ? (
        <ReactiveBox
          position={posCenter}
          size={faceSize}
          slotKey={posSlot}
          defaultColor="#eee9dc"
          repeat={[repX, repY]}
          castShadow={false}
        />
      ) : (
        exteriorSide === 'pos' && (
          <mesh position={posCenter} castShadow receiveShadow>
            <boxGeometry args={faceSize} />
            <meshStandardMaterial color="#7b8ba1" roughness={0.85} />
          </mesh>
        )
      )}
    </group>
  );
}

function WallSegment({ axis, coord, start, end, negSlot, posSlot, exteriorSide, opening }: WallDef) {
  const pieces: { center: [number, number, number]; size: [number, number, number] }[] = [];

  const makeCenter = (midAlong: number, midY: number): [number, number, number] =>
    axis === 'x' ? [midAlong, midY, coord] : [coord, midY, midAlong];
  const makeSize = (len: number, h: number): [number, number, number] =>
    axis === 'x' ? [len, h, CORE_T] : [CORE_T, h, len];

  if (!opening) {
    const len = end - start;
    pieces.push({ center: makeCenter((start + end) / 2, WALL_H / 2), size: makeSize(len, WALL_H) });
  } else {
    if (opening.from > start + 0.01) {
      const len = opening.from - start;
      pieces.push({ center: makeCenter((start + opening.from) / 2, WALL_H / 2), size: makeSize(len, WALL_H) });
    }
    if (end > opening.to + 0.01) {
      const len = end - opening.to;
      pieces.push({ center: makeCenter((opening.to + end) / 2, WALL_H / 2), size: makeSize(len, WALL_H) });
    }
    const opLen = opening.to - opening.from;
    const opMid = (opening.from + opening.to) / 2;
    if (WALL_H > opening.topY + 0.01) {
      const h = WALL_H - opening.topY;
      pieces.push({ center: makeCenter(opMid, opening.topY + h / 2), size: makeSize(opLen, h) });
    }
    if (opening.bottomY > 0.01) {
      const h = opening.bottomY;
      pieces.push({ center: makeCenter(opMid, h / 2), size: makeSize(opLen, h) });
    }
  }

  return (
    <group>
      {pieces.map((p, idx) => (
        <WallPiece
          key={idx}
          center={p.center}
          size={p.size}
          axis={axis}
          negSlot={negSlot}
          posSlot={posSlot}
          exteriorSide={exteriorSide}
        />
      ))}
    </group>
  );
}

type FloorSlabDef = {
  position: [number, number, number];
  size: [number, number, number];
  slotKey: string;
  repeat: [number, number];
};

type RoomLabelDef = {
  name: RoomName;
  pos: [number, number, number];
  area: string;
  dollhouse: { pos: [number, number, number]; target: [number, number, number] };
  walk: { pos: [number, number, number]; look: [number, number, number] };
};

type UnitLayoutConfig = {
  overview: { pos: [number, number, number]; target: [number, number, number] };
  topdown: { pos: [number, number, number]; target: [number, number, number] };
  plinth: { pos: [number, number, number]; size: [number, number, number] };
  floors: FloorSlabDef[];
  walls: WallDef[];
  rooms: RoomLabelDef[];
};

const UNIT_LAYOUTS: Record<UnitType, UnitLayoutConfig> = {
  '1 BHK': {
    overview: { pos: [-5.8, 7.6, 7.2], target: [0, 0.3, 0] },
    topdown: { pos: [0, 11.2, 0.6], target: [0, 0, -0.1] },
    plinth: { pos: [0, -0.155, -0.2], size: [9.0, 0.03, 8.2] },
    floors: [
      { position: [-1.8, -0.07, 0], size: [4.0, 0.14, 6.2], slotKey: 'floor_living', repeat: [4, 6] },
      { position: [2.0, -0.07, -2.05], size: [3.6, 0.14, 2.1], slotKey: 'floor_kitchen', repeat: [4, 2] },
      { position: [2.0, -0.07, 0.2], size: [3.6, 0.14, 2.4], slotKey: 'floor_bed1', repeat: [4, 3] },
      { position: [3.1, -0.07, 2.25], size: [1.4, 0.14, 1.7], slotKey: 'floor_bed1', repeat: [2, 2] },
      { position: [1.3, -0.07, 2.25], size: [2.2, 0.14, 1.7], slotKey: 'floor_bath', repeat: [2, 2] },
    ],
    walls: [
      // North exterior (z = -3.1)
      { axis: 'x', coord: -3.1, start: -3.86, end: 0.2, posSlot: 'wall_living_north', exteriorSide: 'neg', opening: { from: -3.2, to: -0.7, bottomY: 0, topY: 2.35 } },
      { axis: 'x', coord: -3.1, start: 0.2, end: 3.86, posSlot: 'wall_kitchen_north', exteriorSide: 'neg', opening: { from: 1.3, to: 2.8, bottomY: 1.05, topY: 2.35 } },
      // South exterior (z = 3.1) — includes Main Exterior Entry Door!
      { axis: 'x', coord: 3.1, start: -3.86, end: 0.2, negSlot: 'wall_living_north', exteriorSide: 'pos', opening: { from: -2.4, to: -1.4, bottomY: 0, topY: 2.15 } },
      { axis: 'x', coord: 3.1, start: 0.2, end: 2.4, negSlot: 'wall_bath_north', exteriorSide: 'pos', opening: { from: 0.8, to: 1.8, bottomY: 1.45, topY: 2.35 } },
      { axis: 'x', coord: 3.1, start: 2.4, end: 3.86, negSlot: 'wall_bed1_north', exteriorSide: 'pos' },
      // West exterior (x = -3.8)
      { axis: 'z', coord: -3.8, start: -3.1, end: 3.1, posSlot: 'wall_living_north', exteriorSide: 'neg', opening: { from: -1.4, to: 0.4, bottomY: 0.65, topY: 2.35 } },
      // East exterior (x = 3.8)
      { axis: 'z', coord: 3.8, start: -3.1, end: -1.0, negSlot: 'wall_kitchen_north', exteriorSide: 'pos' },
      { axis: 'z', coord: 3.8, start: -1.0, end: 3.1, negSlot: 'wall_bed1_north', exteriorSide: 'pos', opening: { from: -0.3, to: 1.0, bottomY: 0.65, topY: 2.35 } },
      // Spine (x = 0.2)
      { axis: 'z', coord: 0.2, start: -3.1, end: -1.0, negSlot: 'wall_living_north', posSlot: 'wall_kitchen_north', opening: { from: -2.6, to: -1.1, bottomY: 0, topY: 2.35 } },
      { axis: 'z', coord: 0.2, start: -1.0, end: 1.4, negSlot: 'wall_living_north', posSlot: 'wall_bed1_north', opening: { from: 0.4, to: 1.3, bottomY: 0, topY: 2.15 } },
      { axis: 'z', coord: 0.2, start: 1.4, end: 3.1, negSlot: 'wall_living_north', posSlot: 'wall_bath_north', opening: { from: 1.6, to: 2.4, bottomY: 0, topY: 2.15 } },
      // Interior partitions
      { axis: 'x', coord: -1.0, start: 0.2, end: 3.8, negSlot: 'wall_kitchen_north', posSlot: 'wall_bed1_north' },
      { axis: 'x', coord: 1.4, start: 0.2, end: 2.4, negSlot: 'wall_bed1_north', posSlot: 'wall_bath_north' },
      { axis: 'z', coord: 2.4, start: 1.4, end: 3.1, negSlot: 'wall_bath_north', posSlot: 'wall_bed1_north' },
    ],
    rooms: [
      {
        name: 'Living Room',
        pos: [-1.8, 3.05, 0],
        area: '200 sq.ft',
        dollhouse: { pos: [-5.6, 5.8, 4.8], target: [-1.8, 0.7, 0] },
        walk: { pos: [-1.8, 1.62, 1.2], look: [-1.8, 1.5, -2.5] },
      },
      {
        name: 'Kitchen',
        pos: [2.0, 3.05, -2.05],
        area: '105 sq.ft',
        dollhouse: { pos: [-1.2, 5.2, 1.8], target: [2.0, 0.9, -2.05] },
        walk: { pos: [1.8, 1.62, -1.8], look: [2.1, 1.4, -3.0] },
      },
      {
        name: 'Master Bedroom',
        pos: [2.0, 3.05, 0.2],
        area: '145 sq.ft',
        dollhouse: { pos: [-1.6, 5.4, 4.6], target: [2.0, 0.7, 0.3] },
        walk: { pos: [1.9, 1.62, 0.9], look: [2.1, 1.2, -0.6] },
      },
      {
        name: 'Bathroom',
        pos: [1.3, 3.05, 2.25],
        area: '55 sq.ft',
        dollhouse: { pos: [-2.0, 5.0, 5.8], target: [1.3, 0.7, 2.25] },
        walk: { pos: [1.2, 1.62, 2.35], look: [1.2, 1.4, 1.5] },
      },
    ],
  },

  '2 BHK': {
    overview: { pos: [-6.8, 8.8, 8.2], target: [0, 0.3, -0.1] },
    topdown: { pos: [0, 13.0, 0.7], target: [0, 0, -0.2] },
    plinth: { pos: [0, -0.155, -0.2], size: [10.8, 0.03, 10.2] },
    floors: [
      { position: [-2.2, -0.07, -1.2], size: [5.0, 0.14, 5.0], slotKey: 'floor_living', repeat: [5, 5] },
      { position: [-0.3, -0.07, 2.5], size: [1.2, 0.14, 2.4], slotKey: 'floor_living', repeat: [2, 3] },
      { position: [2.5, -0.07, -2.4], size: [4.4, 0.14, 2.6], slotKey: 'floor_kitchen', repeat: [4, 3] },
      { position: [2.5, -0.07, 0.25], size: [4.4, 0.14, 2.7], slotKey: 'floor_bed1', repeat: [4, 3] },
      { position: [3.7, -0.07, 2.65], size: [2.0, 0.14, 2.1], slotKey: 'floor_bed1', repeat: [2, 2] },
      { position: [-2.8, -0.07, 2.5], size: [3.8, 0.14, 2.4], slotKey: 'floor_bed2', repeat: [4, 3] },
      { position: [1.5, -0.07, 2.65], size: [2.4, 0.14, 2.1], slotKey: 'floor_bath', repeat: [3, 3] },
    ],
    walls: [
      { axis: 'x', coord: -3.7, start: -4.76, end: 0.3, posSlot: 'wall_living_north', exteriorSide: 'neg', opening: { from: -4.0, to: -0.9, bottomY: 0, topY: 2.35 } },
      { axis: 'x', coord: -3.7, start: 0.3, end: 4.76, posSlot: 'wall_kitchen_north', exteriorSide: 'neg', opening: { from: 1.75, to: 3.45, bottomY: 1.05, topY: 2.35 } },
      // South exterior (z = 3.7) — Main Exterior Entry Door at corridor end (x: -0.78..0.18)!
      { axis: 'x', coord: 3.7, start: -4.76, end: -0.9, negSlot: 'wall_bed2_north', exteriorSide: 'pos', opening: { from: -3.7, to: -1.9, bottomY: 0.75, topY: 2.35 } },
      { axis: 'x', coord: 3.7, start: -0.9, end: 0.3, negSlot: 'wall_living_north', exteriorSide: 'pos', opening: { from: -0.78, to: 0.18, bottomY: 0, topY: 2.15 } },
      { axis: 'x', coord: 3.7, start: 0.3, end: 2.7, negSlot: 'wall_bath_north', exteriorSide: 'pos', opening: { from: 0.9, to: 2.1, bottomY: 1.45, topY: 2.35 } },
      { axis: 'x', coord: 3.7, start: 2.7, end: 4.76, negSlot: 'wall_bed1_north', exteriorSide: 'pos' },
      // West & East exterior
      { axis: 'z', coord: -4.7, start: -3.7, end: 1.3, posSlot: 'wall_living_north', exteriorSide: 'neg', opening: { from: -2.2, to: -0.2, bottomY: 0.65, topY: 2.35 } },
      { axis: 'z', coord: -4.7, start: 1.3, end: 3.7, posSlot: 'wall_bed2_north', exteriorSide: 'neg' },
      { axis: 'z', coord: 4.7, start: -3.7, end: -1.1, negSlot: 'wall_kitchen_north', exteriorSide: 'pos' },
      { axis: 'z', coord: 4.7, start: -1.1, end: 3.7, negSlot: 'wall_bed1_north', exteriorSide: 'pos', opening: { from: -0.4, to: 1.1, bottomY: 0.65, topY: 2.35 } },
      // Interior spine & partitions
      { axis: 'z', coord: 0.3, start: -3.7, end: -1.1, negSlot: 'wall_living_north', posSlot: 'wall_kitchen_north', opening: { from: -3.1, to: -1.5, bottomY: 0, topY: 2.35 } },
      { axis: 'z', coord: 0.3, start: -1.1, end: 1.6, negSlot: 'wall_living_north', posSlot: 'wall_bed1_north', opening: { from: 0.5, to: 1.42, bottomY: 0, topY: 2.15 } },
      { axis: 'z', coord: 0.3, start: 1.6, end: 3.7, negSlot: 'wall_living_north', posSlot: 'wall_bath_north', opening: { from: 1.72, to: 2.52, bottomY: 0, topY: 2.15 } },
      { axis: 'x', coord: -1.1, start: 0.3, end: 4.7, negSlot: 'wall_kitchen_north', posSlot: 'wall_bed1_north' },
      { axis: 'x', coord: 1.3, start: -4.7, end: -0.9, negSlot: 'wall_living_north', posSlot: 'wall_bed2_north' },
      { axis: 'z', coord: -0.9, start: 1.3, end: 3.7, negSlot: 'wall_bed2_north', posSlot: 'wall_living_north', opening: { from: 1.45, to: 2.37, bottomY: 0, topY: 2.15 } },
      { axis: 'x', coord: 1.6, start: 0.3, end: 2.7, negSlot: 'wall_bed1_north', posSlot: 'wall_bath_north' },
      { axis: 'z', coord: 2.7, start: 1.6, end: 3.7, negSlot: 'wall_bath_north', posSlot: 'wall_bed1_north' },
    ],
    rooms: [
      {
        name: 'Living Room',
        pos: [-2.2, 3.05, -1.2],
        area: '220 sq.ft',
        dollhouse: { pos: [-6.4, 6.2, 4.2], target: [-2.2, 0.8, -1.2] },
        walk: { pos: [-2.2, 1.62, -1.1], look: [-2.2, 1.55, -3.5] },
      },
      {
        name: 'Kitchen',
        pos: [2.5, 3.05, -2.4],
        area: '120 sq.ft',
        dollhouse: { pos: [-1.4, 5.4, 2.2], target: [2.5, 0.9, -2.4] },
        walk: { pos: [2.2, 1.62, -2.2], look: [2.6, 1.4, -3.5] },
      },
      {
        name: 'Master Bedroom',
        pos: [2.5, 3.05, 0.3],
        area: '140 sq.ft',
        dollhouse: { pos: [-1.8, 5.6, 5.2], target: [2.5, 0.7, 0.4] },
        walk: { pos: [2.3, 1.62, 1.1], look: [2.5, 1.3, -0.5] },
      },
      {
        name: 'Bedroom 2',
        pos: [-2.8, 3.05, 2.5],
        area: '140 sq.ft',
        dollhouse: { pos: [-6.6, 5.4, 6.6], target: [-2.8, 0.7, 2.5] },
        walk: { pos: [-2.3, 1.62, 2.4], look: [-3.8, 1.3, 2.3] },
      },
      {
        name: 'Bathroom',
        pos: [1.5, 3.05, 2.65],
        area: '55 sq.ft',
        dollhouse: { pos: [-2.2, 5.2, 6.6], target: [1.5, 0.8, 2.65] },
        walk: { pos: [1.35, 1.62, 2.75], look: [1.35, 1.4, 1.8] },
      },
    ],
  },

  '3 BHK': {
    overview: { pos: [-7.6, 9.8, 9.4], target: [0, 0.3, 0] },
    topdown: { pos: [0, 15.2, 0.8], target: [0, 0, -0.1] },
    plinth: { pos: [-0.2, -0.155, -0.2], size: [13.6, 0.03, 11.4] },
    floors: [
      { position: [-3.1, -0.07, -1.35], size: [5.0, 0.14, 5.5], slotKey: 'floor_living', repeat: [5, 5] },
      { position: [-4.7, -0.07, 2.75], size: [1.8, 0.14, 2.7], slotKey: 'floor_living', repeat: [2, 3] },
      { position: [-0.2, -0.07, 0.6], size: [0.8, 0.14, 1.6], slotKey: 'floor_living', repeat: [1, 2] },
      { position: [1.5, -0.07, 0.8], size: [2.6, 0.14, 2.0], slotKey: 'floor_living', repeat: [3, 2] },
      { position: [-1.8, -0.07, 2.75], size: [4.0, 0.14, 2.7], slotKey: 'floor_kitchen', repeat: [4, 3] },
      { position: [1.1, -0.07, -1.95], size: [3.4, 0.14, 3.5], slotKey: 'floor_bed1', repeat: [4, 4] },
      { position: [4.2, -0.07, -1.55], size: [2.8, 0.14, 4.7], slotKey: 'floor_bed2', repeat: [3, 5] },
      { position: [4.2, -0.07, 2.4], size: [2.8, 0.14, 3.2], slotKey: 'floor_bed3', repeat: [3, 3] },
      { position: [1.5, -0.07, 2.95], size: [2.6, 0.14, 2.3], slotKey: 'floor_bath', repeat: [3, 2] },
    ],
    walls: [
      // North perimeter (stepped architectural outline like reference image!)
      { axis: 'x', coord: -4.1, start: -5.66, end: -0.6, posSlot: 'wall_living_north', exteriorSide: 'neg', opening: { from: -4.6, to: -1.6, bottomY: 0, topY: 2.35 } },
      { axis: 'z', coord: -0.6, start: -4.1, end: -3.7, negSlot: 'wall_living_north', exteriorSide: 'pos' },
      { axis: 'x', coord: -3.7, start: -0.6, end: 2.8, posSlot: 'wall_bed1_north', exteriorSide: 'neg', opening: { from: 0.4, to: 1.8, bottomY: 0.68, topY: 2.35 } },
      { axis: 'z', coord: 2.8, start: -3.9, end: -3.7, posSlot: 'wall_bed2_north', exteriorSide: 'neg' },
      { axis: 'x', coord: -3.9, start: 2.8, end: 5.66, posSlot: 'wall_bed2_north', exteriorSide: 'neg', opening: { from: 3.5, to: 4.9, bottomY: 0.68, topY: 2.35 } },

      // West perimeter (x = -5.6) — Main Exterior Entry Door into Foyer (z: 2.2..3.2)!
      { axis: 'z', coord: -5.6, start: -4.1, end: 1.4, posSlot: 'wall_living_north', exteriorSide: 'neg', opening: { from: -3.0, to: -1.2, bottomY: 0.68, topY: 2.35 } },
      { axis: 'z', coord: -5.6, start: 1.4, end: 4.1, posSlot: 'wall_living_north', exteriorSide: 'neg', opening: { from: 2.2, to: 3.2, bottomY: 0, topY: 2.15 } },

      // South perimeter (stepped)
      { axis: 'x', coord: 4.1, start: -5.66, end: -3.8, negSlot: 'wall_living_north', exteriorSide: 'pos' },
      { axis: 'x', coord: 4.1, start: -3.8, end: 0.2, negSlot: 'wall_kitchen_north', exteriorSide: 'pos', opening: { from: -2.4, to: -0.8, bottomY: 0.85, topY: 2.35 } },
      { axis: 'x', coord: 4.1, start: 0.2, end: 2.8, negSlot: 'wall_bath_north', exteriorSide: 'pos', opening: { from: 0.9, to: 2.1, bottomY: 1.45, topY: 2.35 } },
      { axis: 'x', coord: 4.0, start: 2.8, end: 5.66, negSlot: 'wall_bed3_north', exteriorSide: 'pos' },

      // East perimeter (x = 5.6)
      { axis: 'z', coord: 5.6, start: -3.9, end: 0.8, negSlot: 'wall_bed2_north', exteriorSide: 'pos' },
      { axis: 'z', coord: 5.6, start: 0.8, end: 4.0, negSlot: 'wall_bed3_north', exteriorSide: 'pos', opening: { from: 1.6, to: 3.1, bottomY: 0.68, topY: 2.35 } },

      // Interior Partitions
      // Living / Foyer (z = 1.4, x: -5.6..-3.8) — wide portal
      { axis: 'x', coord: 1.4, start: -5.6, end: -3.8, negSlot: 'wall_living_north', posSlot: 'wall_living_north', opening: { from: -5.2, to: -4.2, bottomY: 0, topY: 2.2 } },
      // Foyer / Kitchen (x = -3.8, z: 1.4..4.1)
      { axis: 'z', coord: -3.8, start: 1.4, end: 4.1, negSlot: 'wall_living_north', posSlot: 'wall_kitchen_north', opening: { from: 1.85, to: 2.8, bottomY: 0, topY: 2.15 } },
      // Living / Kitchen (z = 1.4, x: -3.8..0.2) — open archway
      { axis: 'x', coord: 1.4, start: -3.8, end: 0.2, negSlot: 'wall_living_north', posSlot: 'wall_kitchen_north', opening: { from: -2.4, to: -0.9, bottomY: 0, topY: 2.35 } },
      // Living / Master Bedroom (x = -0.6, z: -3.7..-0.2)
      { axis: 'z', coord: -0.6, start: -3.7, end: -0.2, negSlot: 'wall_living_north', posSlot: 'wall_bed1_north' },
      // Gallery / Master Bedroom (z = -0.2, x: -0.6..2.8)
      { axis: 'x', coord: -0.2, start: -0.6, end: 2.8, negSlot: 'wall_bed1_north', posSlot: 'wall_living_north', opening: { from: 0.5, to: 1.4, bottomY: 0, topY: 2.15 } },
      // Kitchen / Gallery & Bath (x = 0.2, z: 1.4..4.1)
      { axis: 'z', coord: 0.2, start: 1.4, end: 1.8, negSlot: 'wall_kitchen_north', posSlot: 'wall_living_north' },
      { axis: 'z', coord: 0.2, start: 1.8, end: 4.1, negSlot: 'wall_kitchen_north', posSlot: 'wall_bath_north' },
      // Gallery / Bath (z = 1.8, x: 0.2..2.8)
      { axis: 'x', coord: 1.8, start: 0.2, end: 2.8, negSlot: 'wall_living_north', posSlot: 'wall_bath_north', opening: { from: 0.55, to: 1.38, bottomY: 0, topY: 2.15 } },
      // Master Bed / Bed 2 (x = 2.8, z: -3.7..-0.2)
      { axis: 'z', coord: 2.8, start: -3.7, end: -0.2, negSlot: 'wall_bed1_north', posSlot: 'wall_bed2_north' },
      // Gallery / Bed 2 (x = 2.8, z: -0.2..0.8)
      { axis: 'z', coord: 2.8, start: -0.2, end: 0.8, negSlot: 'wall_living_north', posSlot: 'wall_bed2_north', opening: { from: -0.1, to: 0.72, bottomY: 0, topY: 2.15 } },
      // Gallery & Bath / Bed 3 (x = 2.8, z: 0.8..4.1)
      { axis: 'z', coord: 2.8, start: 0.8, end: 1.8, negSlot: 'wall_living_north', posSlot: 'wall_bed3_north', opening: { from: 0.88, to: 1.72, bottomY: 0, topY: 2.15 } },
      { axis: 'z', coord: 2.8, start: 1.8, end: 4.1, negSlot: 'wall_bath_north', posSlot: 'wall_bed3_north' },
      // Bed 2 / Bed 3 (z = 0.8, x: 2.8..5.6)
      { axis: 'x', coord: 0.8, start: 2.8, end: 5.6, negSlot: 'wall_bed2_north', posSlot: 'wall_bed3_north' },
    ],
    rooms: [
      {
        name: 'Living Room',
        pos: [-3.1, 3.05, -1.35],
        area: '310 sq.ft',
        dollhouse: { pos: [-7.4, 6.6, 4.4], target: [-3.1, 0.8, -1.2] },
        walk: { pos: [-3.1, 1.62, -1.0], look: [-3.1, 1.5, -3.6] },
      },
      {
        name: 'Kitchen',
        pos: [-1.8, 3.05, 2.75],
        area: '160 sq.ft',
        dollhouse: { pos: [-4.6, 5.6, 7.6], target: [-1.8, 0.8, 2.75] },
        walk: { pos: [-1.7, 1.62, 2.7], look: [-3.2, 1.3, 2.7] },
      },
      {
        name: 'Master Bedroom',
        pos: [1.1, 3.05, -1.95],
        area: '185 sq.ft',
        dollhouse: { pos: [-2.4, 5.8, 3.2], target: [1.1, 0.7, -1.9] },
        walk: { pos: [1.1, 1.62, -0.9], look: [1.1, 1.2, -2.9] },
      },
      {
        name: 'Bedroom 2',
        pos: [4.2, 3.05, -1.55],
        area: '150 sq.ft',
        dollhouse: { pos: [0.4, 5.8, 3.6], target: [4.2, 0.7, -1.5] },
        walk: { pos: [3.6, 1.62, -0.3], look: [4.4, 1.2, -2.5] },
      },
      {
        name: 'Bedroom 3',
        pos: [4.2, 3.05, 2.4],
        area: '145 sq.ft',
        dollhouse: { pos: [0.4, 5.6, 7.2], target: [4.2, 0.7, 2.4] },
        walk: { pos: [3.6, 1.62, 1.9], look: [4.5, 1.2, 2.7] },
      },
      {
        name: 'Bathroom',
        pos: [1.5, 3.05, 2.95],
        area: '75 sq.ft',
        dollhouse: { pos: [-1.8, 5.4, 7.6], target: [1.5, 0.8, 2.95] },
        walk: { pos: [1.4, 1.62, 2.9], look: [1.4, 1.4, 2.0] },
      },
    ],
  },
};

function Apartment() {
  const unitType = useStudio((s) => s.unitType);
  const showFurniture = useStudio((s) => s.showFurniture);
  const showLabels = useStudio((s) => s.showLabels);
  const lightingMode = useStudio((s) => s.lightingMode);
  const activeRoom = useStudio((s) => s.room);
  const setRoom = useStudio((s) => s.setRoom);
  const view = useStudio((s) => s.view);

  const layout = UNIT_LAYOUTS[unitType];
  const evening = lightingMode !== 'day';

  return (
    <group>
      {/* Ground shadow catch */}
      <mesh position={layout.plinth.pos} receiveShadow>
        <boxGeometry args={layout.plinth.size} />
        <meshStandardMaterial color={lightingMode === 'day' ? '#d8d1c4' : '#252934'} roughness={0.95} />
      </mesh>

      {/* Floor Slabs */}
      {layout.floors.map((f, idx) => (
        <ReactiveBox
          key={`${unitType}-f-${idx}`}
          position={f.position}
          size={f.size}
          slotKey={f.slotKey}
          defaultColor="#c9bda8"
          repeat={f.repeat}
        />
      ))}

      {/* Architectural Walls with white cutaway top caps */}
      {layout.walls.map((w, idx) => (
        <WallSegment key={`${unitType}-w-${idx}`} {...w} />
      ))}

      {/* ==================== UNIT-SPECIFIC WINDOWS, DOORS, KITCHEN & FURNITURE ==================== */}
      {unitType === '1 BHK' && (
        <group>
          <ArchitecturalWindow position={[-1.95, 1.175, -3.1]} width={2.5} height={2.35} isSlidingDoor />
          <ArchitecturalWindow position={[2.05, 1.7, -3.1]} width={1.5} height={1.3} />
          <ArchitecturalWindow position={[-3.8, 1.5, -0.5]} rotationY={Math.PI / 2} width={1.8} height={1.7} hasRadiator />
          <ArchitecturalWindow position={[3.8, 1.5, 0.35]} rotationY={Math.PI / 2} width={1.3} height={1.7} hasRadiator />
          <ArchitecturalWindow position={[1.3, 1.9, 3.1]} width={1.0} height={0.9} frosted />

          {/* Main Outside Entry Door & Porch */}
          <InteractiveDoor position={[-1.9, 0, 3.1]} width={0.96} initialOpenAngle={-0.9} isExterior />
          <OutsidePorch position={[-1.9, 0, 3.75]} unitLabel="A-1002" evening={evening} />
          <BalconyDeck position={[-1.95, 0, -3.72]} width={3.7} />

          {/* Interior Doors */}
          <InteractiveDoor position={[0.2, 0, 0.85]} rotationY={Math.PI / 2} width={0.88} initialOpenAngle={-0.95} />
          <InteractiveDoor position={[0.2, 0, 2.0]} rotationY={Math.PI / 2} width={0.78} initialOpenAngle={-0.9} />

          {/* Kitchen Cabinets, Countertop, Backsplash & Appliances */}
          <ReactiveBox position={[2.25, 0.42, -2.74]} size={[2.7, 0.84, 0.6]} slotKey="cab_kitchen_base" defaultColor="#b8875c" repeat={[3, 1]} isCollider />
          <ReactiveBox position={[3.4, 0.42, -2.0]} size={[0.6, 0.84, 0.9]} slotKey="cab_kitchen_base" defaultColor="#b8875c" repeat={[2, 1]} isCollider />
          <ReactiveBox position={[1.05, 2.02, -2.86]} size={[0.5, 0.72, 0.34]} slotKey="cab_kitchen_base" defaultColor="#b8875c" repeat={[1, 1]} />
          <ReactiveBox position={[3.25, 2.02, -2.86]} size={[0.85, 0.72, 0.34]} slotKey="cab_kitchen_base" defaultColor="#b8875c" repeat={[1, 1]} />
          <ReactiveBox position={[2.25, 0.87, -2.73]} size={[2.76, 0.06, 0.64]} slotKey="top_kitchen" defaultColor="#55565a" repeat={[3, 1]} />
          <ReactiveBox position={[3.39, 0.87, -2.0]} size={[0.64, 0.06, 0.94]} slotKey="top_kitchen" defaultColor="#55565a" repeat={[2, 1]} />
          <ReactiveBox position={[1.05, 1.24, -3.02]} size={[0.5, 0.68, 0.04]} slotKey="splash_kitchen" defaultColor="#e5e0d8" repeat={[2, 2]} />
          <ReactiveBox position={[2.05, 0.98, -3.02]} size={[1.5, 0.16, 0.04]} slotKey="splash_kitchen" defaultColor="#e5e0d8" repeat={[3, 1]} />
          <ReactiveBox position={[3.25, 1.24, -3.02]} size={[0.9, 0.68, 0.04]} slotKey="splash_kitchen" defaultColor="#e5e0d8" repeat={[2, 2]} />

          {showFurniture && (
            <group>
              <KitchenAppliances
                cooktopPos={[1.05, 0.915, -2.72]}
                sinkPos={[2.05, 0.905, -2.72]}
                fridgePos={[3.35, 0, -1.38]}
                ledPos={[2.2, 1.56, -2.92]}
                ledWidth={2.5}
                evening={evening}
              />
              <SofaLoungeSet position={[-3.05, 0, -0.35]} evening={evening} />
              <TVConsole position={[-0.08, 0, -0.25]} />
              <FireplaceFeature position={[-3.52, 0, 1.6]} rotationY={Math.PI / 2} evening={evening} />
              <DiningSet position={[-1.9, 0, -2.05]} evening={evening} />
              <MasterBedroomSuite position={[2.0, 0, 0.12]} evening={evening} />
              <WallArtFrame position={[2.0, 1.62, -0.92]} accentColor="#6c8496" />
              <WardrobeUnit position={[3.1, 0, 2.75]} width={1.25} />
              <BathroomSuite position={[1.3, 0, 2.25]} evening={evening} />
              <PlantPot position={[-3.35, 0, 2.65]} scale={0.9} />
            </group>
          )}
        </group>
      )}

      {unitType === '2 BHK' && (
        <group>
          <ArchitecturalWindow position={[-2.45, 1.175, -3.7]} width={3.1} height={2.35} isSlidingDoor />
          <ArchitecturalWindow position={[2.6, 1.7, -3.7]} width={1.7} height={1.3} />
          <ArchitecturalWindow position={[-4.7, 1.5, -1.2]} rotationY={Math.PI / 2} width={2.0} height={1.7} hasRadiator />
          <ArchitecturalWindow position={[4.7, 1.5, 0.35]} rotationY={Math.PI / 2} width={1.5} height={1.7} hasRadiator />
          <ArchitecturalWindow position={[-2.8, 1.55, 3.7]} width={1.8} height={1.6} hasRadiator />
          <ArchitecturalWindow position={[1.5, 1.9, 3.7]} width={1.2} height={0.9} frosted />

          {/* Main Outside Entry Door & Porch */}
          <InteractiveDoor position={[-0.3, 0, 3.7]} width={0.94} initialOpenAngle={-0.9} isExterior />
          <OutsidePorch position={[-0.3, 0, 4.35]} unitLabel="A-1204" evening={evening} />
          <BalconyDeck position={[-2.35, 0, -4.35]} width={4.5} />

          {/* Interior Doors */}
          <InteractiveDoor position={[0.3, 0, 0.96]} rotationY={Math.PI / 2} width={0.9} initialOpenAngle={-0.95} />
          <InteractiveDoor position={[-0.9, 0, 1.91]} rotationY={Math.PI / 2} width={0.9} initialOpenAngle={0.95} />
          <InteractiveDoor position={[0.3, 0, 2.12]} rotationY={Math.PI / 2} width={0.78} initialOpenAngle={-0.9} />

          {/* Kitchen */}
          <ReactiveBox position={[2.8, 0.42, -3.32]} size={[3.5, 0.84, 0.62]} slotKey="cab_kitchen_base" defaultColor="#b8875c" repeat={[4, 1]} isCollider />
          <ReactiveBox position={[4.25, 0.42, -2.5]} size={[0.6, 0.84, 1.04]} slotKey="cab_kitchen_base" defaultColor="#b8875c" repeat={[2, 1]} isCollider />
          <ReactiveBox position={[1.38, 2.02, -3.45]} size={[0.66, 0.72, 0.36]} slotKey="cab_kitchen_base" defaultColor="#b8875c" repeat={[1, 1]} />
          <ReactiveBox position={[4.02, 2.02, -3.45]} size={[1.08, 0.72, 0.36]} slotKey="cab_kitchen_base" defaultColor="#b8875c" repeat={[2, 1]} />
          <ReactiveBox position={[2.8, 0.87, -3.31]} size={[3.56, 0.06, 0.66]} slotKey="top_kitchen" defaultColor="#55565a" repeat={[4, 1]} />
          <ReactiveBox position={[4.24, 0.87, -2.5]} size={[0.66, 0.06, 1.06]} slotKey="top_kitchen" defaultColor="#55565a" repeat={[2, 1]} />
          <ReactiveBox position={[1.4, 1.24, -3.615]} size={[0.7, 0.68, 0.04]} slotKey="splash_kitchen" defaultColor="#e5e0d8" repeat={[2, 2]} />
          <ReactiveBox position={[2.6, 0.98, -3.615]} size={[1.7, 0.16, 0.04]} slotKey="splash_kitchen" defaultColor="#e5e0d8" repeat={[3, 1]} />
          <ReactiveBox position={[4.0, 1.24, -3.615]} size={[1.1, 0.68, 0.04]} slotKey="splash_kitchen" defaultColor="#e5e0d8" repeat={[2, 2]} />
          <ReactiveBox position={[4.615, 1.24, -2.78]} size={[0.04, 0.68, 1.66]} slotKey="splash_kitchen" defaultColor="#e5e0d8" repeat={[3, 2]} />

          {showFurniture && (
            <group>
              <KitchenAppliances
                cooktopPos={[1.45, 0.915, -3.28]}
                sinkPos={[2.65, 0.905, -3.28]}
                fridgePos={[4.22, 0, -1.56]}
                ledPos={[2.75, 1.56, -3.54]}
                ledWidth={3.4}
                evening={evening}
              />
              <SofaLoungeSet position={[-3.75, 0, 0.05]} evening={evening} />
              <TVConsole position={[-0.08, 0, -0.35]} />
              <BookcaseUnit position={[-0.02, 0, -3.2]} rotationY={-Math.PI / 2} />
              <DiningSet position={[-2.35, 0, -2.35]} evening={evening} />
              <MasterBedroomSuite position={[2.55, 0, 0.02]} evening={evening} />
              <WallArtFrame position={[2.55, 1.62, -1.02]} accentColor="#9b7651" />
              <WallArtFrame position={[-4.61, 1.62, 0.05]} rotationY={Math.PI / 2} width={1.1} height={0.7} accentColor="#7d2f2b" />
              <WardrobeUnit position={[3.7, 0, 3.31]} width={1.82} />
              <StudyBedroomSet position={[-3.0, 0, 2.5]} rotationY={Math.PI / 2} evening={evening} />
              <WardrobeUnit position={[-1.9, 0, 1.65]} width={1.25} rotationY={Math.PI} />
              <BathroomSuite position={[1.5, 0, 2.65]} evening={evening} />
              <PlantPot position={[-4.28, 0, 0.92]} scale={0.95} />
            </group>
          )}
        </group>
      )}

      {unitType === '3 BHK' && (
        <group>
          <ArchitecturalWindow position={[-3.1, 1.175, -4.1]} width={3.0} height={2.35} isSlidingDoor />
          <ArchitecturalWindow position={[-5.6, 1.5, -2.1]} rotationY={Math.PI / 2} width={1.8} height={1.65} hasRadiator />
          <ArchitecturalWindow position={[1.1, 1.5, -3.7]} width={1.4} height={1.65} hasRadiator />
          <ArchitecturalWindow position={[4.2, 1.5, -3.9]} width={1.4} height={1.65} hasRadiator />
          <ArchitecturalWindow position={[5.6, 1.5, 2.35]} rotationY={Math.PI / 2} width={1.5} height={1.65} hasRadiator />
          <ArchitecturalWindow position={[-1.6, 1.6, 4.1]} width={1.6} height={1.5} />
          <ArchitecturalWindow position={[1.5, 1.9, 4.1]} width={1.2} height={0.9} frosted />

          {/* Main Outside Entry Door on West Foyer Wall & Porch */}
          <InteractiveDoor position={[-5.6, 0, 2.7]} rotationY={Math.PI / 2} width={0.98} initialOpenAngle={0.9} isExterior />
          <OutsidePorch position={[-6.25, 0, 2.7]} rotationY={-Math.PI / 2} unitLabel="A-1801" evening={evening} />
          <BalconyDeck position={[-3.1, 0, -4.75]} width={4.6} />

          {/* Interior Doors */}
          <InteractiveDoor position={[-3.8, 0, 2.32]} rotationY={Math.PI / 2} width={0.9} initialOpenAngle={0.95} />
          <InteractiveDoor position={[0.95, 0, -0.2]} width={0.88} initialOpenAngle={-0.95} />
          <InteractiveDoor position={[0.96, 0, 1.8]} width={0.8} initialOpenAngle={0.9} />
          <InteractiveDoor position={[2.8, 0, 0.31]} rotationY={Math.PI / 2} width={0.82} initialOpenAngle={-0.95} />
          <InteractiveDoor position={[2.8, 0, 1.3]} rotationY={Math.PI / 2} width={0.82} initialOpenAngle={-0.95} />

          {/* Kitchen & Dining Wing (West/North counter run inside Kitchen) */}
          <ReactiveBox position={[-3.42, 0.42, 3.05]} size={[0.62, 0.84, 1.8]} slotKey="cab_kitchen_base" defaultColor="#b8875c" repeat={[2, 1]} isCollider />
          <ReactiveBox position={[-2.65, 0.42, 1.75]} size={[1.1, 0.84, 0.6]} slotKey="cab_kitchen_base" defaultColor="#b8875c" repeat={[2, 1]} isCollider />
          <ReactiveBox position={[-3.52, 2.02, 3.05]} size={[0.36, 0.72, 1.75]} slotKey="cab_kitchen_base" defaultColor="#b8875c" repeat={[2, 1]} />
          <ReactiveBox position={[-3.41, 0.87, 3.05]} size={[0.66, 0.06, 1.84]} slotKey="top_kitchen" defaultColor="#55565a" repeat={[2, 1]} />
          <ReactiveBox position={[-2.65, 0.87, 1.76]} size={[1.14, 0.06, 0.64]} slotKey="top_kitchen" defaultColor="#55565a" repeat={[2, 1]} />
          <ReactiveBox position={[-3.715, 1.24, 3.05]} size={[0.04, 0.68, 1.8]} slotKey="splash_kitchen" defaultColor="#e5e0d8" repeat={[3, 2]} />
          <ReactiveBox position={[-2.65, 1.24, 1.46]} size={[1.1, 0.68, 0.04]} slotKey="splash_kitchen" defaultColor="#e5e0d8" repeat={[2, 2]} />

          {showFurniture && (
            <group>
              {/* Kitchen fridge + stove + dining table in Kitchen-Dining (matching reference image!) */}
              <KitchenAppliances
                cooktopPos={[-3.4, 0.915, 2.55]}
                sinkPos={[-3.4, 0.905, 3.45]}
                fridgePos={[-1.65, 0, 1.82]}
                ledPos={[-3.55, 1.56, 3.05]}
                ledWidth={0.04}
                evening={evening}
              />
              <DiningSet position={[-1.4, 0, 2.95]} rotationY={Math.PI / 2} evening={evening} />

              {/* Living Room with Fireplace, Persian Rug, Sectional & Bookcases */}
              <FireplaceFeature position={[-5.32, 0, -0.3]} rotationY={Math.PI / 2} evening={evening} />
              <SofaLoungeSet position={[-3.25, 0, -1.5]} rotationY={Math.PI} evening={evening} />
              <TVConsole position={[-0.88, 0, -1.4]} rotationY={Math.PI} />
              <BookcaseUnit position={[-5.1, 0, 0.9]} rotationY={Math.PI / 2} />

              {/* Foyer console */}
              <mesh position={[-4.7, 0.42, 3.75]} castShadow receiveShadow>
                <boxGeometry args={[1.1, 0.82, 0.36]} />
                <meshStandardMaterial color="#75563d" roughness={0.55} />
              </mesh>

              {/* Master Bedroom */}
              <MasterBedroomSuite position={[0.95, 0, -2.55]} evening={evening} />
              <WallArtFrame position={[0.95, 1.62, -3.58]} accentColor="#6c8496" />
              <WallArtFrame position={[-5.52, 1.62, -0.3]} rotationY={Math.PI / 2} width={0.9} height={0.62} accentColor="#c67d63" />
              <WardrobeUnit position={[2.42, 0, -1.65]} rotationY={-Math.PI / 2} width={1.7} />

              {/* Bedroom 2 */}
              <StudyBedroomSet position={[4.2, 0, -2.1]} bedColor="#9eb3c2" evening={evening} />
              <WardrobeUnit position={[4.5, 0, 0.42]} width={1.65} />

              {/* Bedroom 3 */}
              <StudyBedroomSet position={[4.2, 0, 2.35]} rotationY={Math.PI} bedColor="#c6a994" evening={evening} />
              <WardrobeUnit position={[3.9, 0, 1.15]} rotationY={Math.PI} width={1.5} />

              {/* Bathroom */}
              <BathroomSuite position={[1.5, 0, 2.95]} evening={evening} />
              <PlantPot position={[-0.95, 0, -3.55]} scale={1.0} />
            </group>
          )}
        </group>
      )}

      {/* ==================== CLICKABLE ROOM LABELS ==================== */}
      {showLabels &&
        view === 'dollhouse' &&
        layout.rooms.map((r) => {
          const isCurrent = activeRoom === r.name;
          return (
            <Html key={`${unitType}-lbl-${r.name}`} position={r.pos} center distanceFactor={14}>
              <button
                type="button"
                onClick={() => setRoom(r.name)}
                style={{
                  border: isCurrent ? '1px solid #9b7651' : '1px solid rgba(255,255,255,0.2)',
                  background: isCurrent ? '#252622' : 'rgba(255,255,255,0.92)',
                  color: isCurrent ? '#fff' : '#252622',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.22)',
                  cursor: 'pointer',
                }}
              >
                {r.name} <span style={{ opacity: 0.72, fontWeight: 400 }}>· {r.area}</span>
              </button>
            </Html>
          );
        })}
    </group>
  );
}

function DollhouseCamera() {
  const unitType = useStudio((s) => s.unitType);
  const room = useStudio((s) => s.room);
  const cameraPreset = useStudio((s) => s.cameraPreset);
  const focusTick = useStudio((s) => s.focusTick);
  const { camera } = useThree();
  const controls = useRef<any>(null);

  const animPos = useRef(new THREE.Vector3(-6.8, 8.8, 8.2));
  const animTarget = useRef(new THREE.Vector3(0, 0.3, -0.1));
  const isAnimating = useRef(true);

  useEffect(() => {
    const layout = UNIT_LAYOUTS[unitType];
    if (cameraPreset === 'overview') {
      animPos.current.set(...layout.overview.pos);
      animTarget.current.set(...layout.overview.target);
    } else if (cameraPreset === 'topdown') {
      animPos.current.set(...layout.topdown.pos);
      animTarget.current.set(...layout.topdown.target);
    } else {
      const matched = layout.rooms.find((r) => r.name === room) ?? layout.rooms[0];
      animPos.current.set(...matched.dollhouse.pos);
      animTarget.current.set(...matched.dollhouse.target);
    }
    isAnimating.current = true;
  }, [unitType, room, cameraPreset, focusTick]);

  useFrame((_, delta) => {
    if (!isAnimating.current || !controls.current) return;
    const t = 1 - Math.exp(-6.5 * delta);
    camera.position.lerp(animPos.current, t);
    controls.current.target.lerp(animTarget.current, t);
    controls.current.update();
    if (
      camera.position.distanceTo(animPos.current) < 0.03 &&
      controls.current.target.distanceTo(animTarget.current) < 0.03
    ) {
      isAnimating.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={3.2}
      maxDistance={24}
      maxPolarAngle={Math.PI / 2.04}
      onStart={() => {
        isAnimating.current = false;
      }}
    />
  );
}

function WalkMovement() {
  const { camera, scene, gl } = useThree();
  const unitType = useStudio((s) => s.unitType);
  const room = useStudio((s) => s.room);
  const focusTick = useStudio((s) => s.focusTick);
  const keys = useRef<Record<string, boolean>>({});
  const touchLook = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const direction = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);
  const stepVec = useMemo(() => new THREE.Vector3(), []);
  const probeVec = useMemo(() => new THREE.Vector3(), []);
  const euler = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
    };
    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };
    const clear = () => {
      keys.current = {};
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
    };
  }, []);

  // Touch drag look for phones and tablets where PointerLock is unavailable
  useEffect(() => {
    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      touchLook.current = { active: true, x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!touchLook.current.active || e.pointerType !== 'touch') return;
      const dx = e.clientX - touchLook.current.x;
      const dy = e.clientY - touchLook.current.y;
      touchLook.current.x = e.clientX;
      touchLook.current.y = e.clientY;
      euler.setFromQuaternion(camera.quaternion);
      euler.y -= dx * 0.0045;
      euler.x = THREE.MathUtils.clamp(euler.x - dy * 0.0045, -Math.PI / 2.4, Math.PI / 2.4);
      camera.quaternion.setFromEuler(euler);
    };
    const onPointerUp = () => {
      touchLook.current.active = false;
    };
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
    };
  }, [camera, euler, gl]);

  useEffect(() => {
    const layout = UNIT_LAYOUTS[unitType];
    const matched = layout.rooms.find((r) => r.name === room) ?? layout.rooms[0];
    camera.position.set(...matched.walk.pos);
    camera.lookAt(...matched.walk.look);
  }, [camera, unitType, room, focusTick]);

  useFrame((_, delta) => {
    const k = keys.current;
    const walkMove = useStudio.getState().walkMove;
    const forward = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + walkMove.forward;
    const strafe = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + walkMove.strafe;
    if (!forward && !strafe) return;

    camera.getWorldDirection(direction);
    direction.y = 0;
    direction.normalize();
    right.crossVectors(direction, camera.up).normalize();

    const speed = k.ShiftLeft || k.ShiftRight ? 3.8 : 2.35;
    stepVec
      .copy(direction)
      .multiplyScalar(forward)
      .addScaledVector(right, strafe)
      .normalize()
      .multiplyScalar(Math.min(delta, 0.05) * speed);

    const blockers: THREE.Object3D[] = [];
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh && o.userData?.isCollider) blockers.push(o);
    });

    const moveDir = stepVec.clone().normalize();
    const angles = [0, 0.42, -0.42];
    const upAxis = new THREE.Vector3(0, 1, 0);
    let blocked = false;
    for (const angle of angles) {
      probeVec.copy(moveDir).applyAxisAngle(upAxis, angle);
      raycaster.set(camera.position, probeVec);
      raycaster.far = 0.36;
      if (raycaster.intersectObjects(blockers, false).length > 0) {
        blocked = true;
        break;
      }
    }
    if (!blocked) {
      camera.position.add(stepVec);
      camera.position.y = 1.62;
    }
  });

  return <PointerLockControls selector=".viewer canvas" />;
}

function ResponsiveFov() {
  const { camera, size } = useThree();
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      const portrait = size.width < 768 && size.height > size.width;
      camera.fov = portrait ? 58 : size.width < 900 ? 52 : 48;
      camera.updateProjectionMatrix();
    }
  }, [camera, size.width, size.height]);
  return null;
}

export default function ApartmentScene() {
  const view = useStudio((s) => s.view);
  const lightingMode = useStudio((s) => s.lightingMode);
  const bg = lightingMode === 'studio' ? '#141720' : lightingMode === 'evening' ? '#1e222b' : '#ebe6dc';

  return (
    <Canvas
      shadows
      camera={{ position: [-6.8, 8.8, 8.2], fov: 48 }}
      dpr={[1, 1.75]}
      style={{ touchAction: 'none' }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.04 }}
    >
      <ResponsiveFov />
      <color attach="background" args={[bg]} />
      <ambientLight
        intensity={lightingMode === 'day' ? 0.92 : lightingMode === 'studio' ? 0.72 : 0.42}
        color={lightingMode === 'evening' ? '#ffd8b0' : '#ffffff'}
      />
      <hemisphereLight
        args={[
          lightingMode === 'day' ? '#fffaf0' : '#8596b8',
          lightingMode === 'day' ? '#c9bfae' : '#232630',
          lightingMode === 'day' ? 0.6 : 0.52,
        ]}
      />
      <directionalLight
        position={lightingMode === 'evening' ? [-8, 6, -6] : [7, 12, 6]}
        intensity={lightingMode === 'day' ? 2.05 : lightingMode === 'studio' ? 1.55 : 0.7}
        color={lightingMode === 'evening' ? '#ffad69' : '#fff8ec'}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0005}
      />

      <Apartment />
      <ContactShadows position={[0, -0.145, -0.2]} opacity={lightingMode === 'day' ? 0.28 : 0.45} blur={2.4} scale={22} />
      <Environment preset={lightingMode === 'day' ? 'apartment' : 'night'} />

      {view === 'dollhouse' ? <DollhouseCamera /> : <WalkMovement />}
    </Canvas>
  );
}
