import { create } from 'zustand';

export type UnitType = '1 BHK' | '2 BHK' | '3 BHK';
export type RoomName =
  | 'Living Room'
  | 'Kitchen'
  | 'Master Bedroom'
  | 'Bedroom 2'
  | 'Bedroom 3'
  | 'Bathroom';
export type FinishCategory = 'FLOOR' | 'WALL' | 'COUNTERTOP' | 'CABINET' | 'BACKSPLASH';
export type CameraPreset = 'room' | 'overview' | 'topdown';
export type LightingMode = 'studio' | 'day' | 'evening';

type WalkMove = { forward: number; strafe: number };

type State = {
  unitType: UnitType;
  room: RoomName;
  category: FinishCategory;
  view: 'dollhouse' | 'walkthrough';
  cameraPreset: CameraPreset;
  lightingMode: LightingMode;
  showFurniture: boolean;
  showLabels: boolean;
  hoveredSlot: string | null;
  selectedSlot: string | null;
  focusTick: number;
  walkMove: WalkMove;
  surfaceColors: Record<string, string>;
  surfaceFinishNames: Record<string, string>;
  selectedFinishes: Record<string, string>;
  surfaceUpgrades: Record<string, number>;
  upgrade: number;
  saved: boolean;
  setUnitType: (unitType: UnitType) => void;
  setRoom: (room: RoomName) => void;
  setCategory: (category: FinishCategory) => void;
  setView: (view: 'dollhouse' | 'walkthrough') => void;
  setCameraPreset: (preset: CameraPreset) => void;
  setLightingMode: (mode: LightingMode) => void;
  toggleFurniture: () => void;
  toggleLabels: () => void;
  setHoveredSlot: (slot: string | null) => void;
  setSelectedSlot: (slot: string | null) => void;
  triggerFocus: () => void;
  setWalkMove: (move: WalkMove) => void;
  selectInScene: (room: RoomName, category: FinishCategory, slot: string) => void;
  enterRoomWalkthrough: (room: RoomName) => void;
  setSurfaceMaterial: (
    slots: string[],
    color: string,
    upgrade: number,
    finishId: string,
    finishName?: string
  ) => void;
  reset: () => void;
  save: () => void;
};

const initialColors: Record<string, string> = {
  floor_living: '#c9bda8',
  floor_kitchen: '#c9bda8',
  floor_bed1: '#c9bda8',
  floor_bed2: '#c9bda8',
  floor_bed3: '#c9bda8',
  floor_bath: '#c9bda8',
  wall_living_north: '#eee9dc',
  wall_kitchen_north: '#eee9dc',
  wall_bed1_north: '#eee9dc',
  wall_bed2_north: '#eee9dc',
  wall_bed3_north: '#eee9dc',
  wall_bath_north: '#eee9dc',
  cab_kitchen_base: '#b8875c',
  top_kitchen: '#55565a',
  splash_kitchen: '#e5e0d8',
};

const initialNames: Record<string, string> = {
  floor_living: 'Standard Ceramic',
  floor_kitchen: 'Standard Ceramic',
  floor_bed1: 'Standard Ceramic',
  floor_bed2: 'Standard Ceramic',
  floor_bed3: 'Standard Ceramic',
  floor_bath: 'Standard Ceramic',
  wall_living_north: 'Standard Paint',
  wall_kitchen_north: 'Standard Paint',
  wall_bed1_north: 'Standard Paint',
  wall_bed2_north: 'Standard Paint',
  wall_bed3_north: 'Standard Paint',
  wall_bath_north: 'Standard Paint',
  cab_kitchen_base: 'Laminate Cabinets',
  top_kitchen: 'Granite Countertop',
  splash_kitchen: 'Ceramic Backsplash',
};

export const useStudio = create<State>((set) => ({
  unitType: '2 BHK',
  room: 'Living Room',
  category: 'FLOOR',
  view: 'dollhouse',
  cameraPreset: 'overview',
  lightingMode: 'studio',
  showFurniture: true,
  showLabels: true,
  hoveredSlot: null,
  selectedSlot: null,
  focusTick: 0,
  walkMove: { forward: 0, strafe: 0 },
  surfaceColors: { ...initialColors },
  surfaceFinishNames: { ...initialNames },
  selectedFinishes: {},
  surfaceUpgrades: {},
  upgrade: 0,
  saved: false,

  setUnitType: (unitType) =>
    set((state) => ({
      unitType,
      room: 'Living Room',
      category: 'FLOOR',
      cameraPreset: 'overview',
      selectedSlot: null,
      hoveredSlot: null,
      focusTick: state.focusTick + 1,
    })),

  setRoom: (room) =>
    set((state) => ({
      room,
      cameraPreset: 'room',
      selectedSlot: null,
      focusTick: state.focusTick + 1,
    })),

  setCategory: (category) => set({ category }),

  setView: (view) =>
    set((state) => ({
      view,
      hoveredSlot: null,
      walkMove: { forward: 0, strafe: 0 },
      focusTick: state.focusTick + 1,
    })),

  setCameraPreset: (cameraPreset) =>
    set((state) => ({
      cameraPreset,
      view: 'dollhouse',
      focusTick: state.focusTick + 1,
    })),

  setLightingMode: (lightingMode) => set({ lightingMode }),
  toggleFurniture: () => set((state) => ({ showFurniture: !state.showFurniture })),
  toggleLabels: () => set((state) => ({ showLabels: !state.showLabels })),
  setHoveredSlot: (hoveredSlot) => set({ hoveredSlot }),
  setSelectedSlot: (selectedSlot) => set({ selectedSlot }),
  triggerFocus: () => set((state) => ({ focusTick: state.focusTick + 1 })),
  setWalkMove: (walkMove) => set({ walkMove }),

  selectInScene: (room, category, slot) =>
    set((state) => ({
      room,
      category,
      selectedSlot: slot,
      cameraPreset: 'room',
      focusTick: state.focusTick + 1,
    })),

  enterRoomWalkthrough: (room) =>
    set((state) => ({
      room,
      view: 'walkthrough',
      hoveredSlot: null,
      focusTick: state.focusTick + 1,
    })),

  setSurfaceMaterial: (slots, color, amount, finishId, finishName) =>
    set((state) => {
      const colors = { ...state.surfaceColors };
      const names = { ...state.surfaceFinishNames };
      const selected = { ...state.selectedFinishes };
      const upgrades = { ...state.surfaceUpgrades };
      slots.forEach((slot, index) => {
        colors[slot] = color;
        if (finishName) names[slot] = finishName;
        selected[slot] = finishId;
        upgrades[slot] = index === 0 ? Math.max(0, amount) : 0;
      });
      return {
        surfaceColors: colors,
        surfaceFinishNames: names,
        selectedFinishes: selected,
        surfaceUpgrades: upgrades,
        upgrade: Object.values(upgrades).reduce<number>((sum, value) => sum + Number(value), 0),
        saved: false,
      };
    }),

  reset: () =>
    set({
      surfaceColors: { ...initialColors },
      surfaceFinishNames: { ...initialNames },
      selectedFinishes: {},
      surfaceUpgrades: {},
      upgrade: 0,
      saved: false,
      selectedSlot: null,
    }),

  save: () => set({ saved: true }),
}));
