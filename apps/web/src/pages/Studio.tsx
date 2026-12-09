import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { dashboardForRole, useCurrentUser } from '../components/AccountHeader';
import ApartmentScene from '../components/ApartmentScene';
import { api } from '../lib/api';
import { normalizeHex, resolveColorInput } from '../lib/colorResolver';
import { useStudio, type FinishCategory, type RoomName, type UnitType } from '../store/studio';

type Finish = {
  id: string;
  name: string;
  category: string;
  colorHex: string | null;
  pricePaise: string;
  pricingType: 'PER_SQFT' | 'FIXED';
  active: boolean;
};
type Surface = {
  id: string;
  name: string;
  slotKey: string;
  category: string;
  areaSqFt: number;
  defaultFinishId: string | null;
  defaultFinish: Finish | null;
  compatible: { finish: Finish }[];
};
type UnitSummary = {
  id: string;
  name: string;
  configuration: string;
  areaSqFt: number;
  basePricePaise: string;
};
type UnitData = UnitSummary & {
  rooms: { id: string; name: string; surfaces: Surface[] }[];
};

const roomIds: Record<RoomName, string> = {
  'Living Room': 'living',
  Kitchen: 'kitchen',
  'Master Bedroom': 'bed1',
  'Bedroom 2': 'bed2',
  'Bedroom 3': 'bed3',
  Bathroom: 'bath',
};

const slotReadable: Record<string, string> = {
  floor_living: 'Living & Dining Floor',
  wall_living_north: 'Living & Dining Walls',
  floor_kitchen: 'Kitchen Floor',
  wall_kitchen_north: 'Kitchen Walls',
  cab_kitchen_base: 'Kitchen Cabinets',
  top_kitchen: 'Kitchen Countertop',
  splash_kitchen: 'Kitchen Backsplash',
  floor_bed1: 'Master Bedroom Floor',
  wall_bed1_north: 'Master Bedroom Walls',
  floor_bed2: 'Bedroom 2 Floor',
  wall_bed2_north: 'Bedroom 2 Walls',
  floor_bed3: 'Bedroom 3 Floor',
  wall_bed3_north: 'Bedroom 3 Walls',
  floor_bath: 'Bathroom Floor',
  wall_bath_north: 'Bathroom Walls',
};

const categoryLabels: Record<FinishCategory, string> = {
  FLOOR: 'Flooring',
  WALL: 'Wall colour',
  CABINET: 'Cabinets',
  COUNTERTOP: 'Countertop',
  BACKSPLASH: 'Backsplash',
};

const UNIT_ROOM_ORDER: Record<UnitType, RoomName[]> = {
  '1 BHK': ['Living Room', 'Kitchen', 'Master Bedroom', 'Bathroom'],
  '2 BHK': ['Living Room', 'Kitchen', 'Master Bedroom', 'Bedroom 2', 'Bathroom'],
  '3 BHK': ['Living Room', 'Kitchen', 'Master Bedroom', 'Bedroom 2', 'Bedroom 3', 'Bathroom'],
};

const money = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

function upgradeFor(surface: Surface, finish: Finish) {
  const selected = BigInt(finish.pricePaise);
  const base = BigInt(surface.defaultFinish?.pricePaise ?? '0');
  const difference = selected > base ? selected - base : 0n;
  const paise =
    finish.pricingType === 'PER_SQFT'
      ? BigInt(Math.round(Number(difference) * surface.areaSqFt))
      : difference;
  return Number(paise) / 100;
}

function toUnitType(config: string | undefined): UnitType {
  if (config === '1 BHK' || config === '2 BHK' || config === '3 BHK') return config;
  return '2 BHK';
}

export default function Studio() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialDesignId = searchParams.get('designId') ?? '';
  const requestedUnitId = searchParams.get('unitId') ?? '';
  const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('hs_token'));
  const { data: currentUser } = useCurrentUser();
  const dashboardPath = currentUser ? dashboardForRole[currentUser.role] : '/dashboard';

  const unitType = useStudio((s) => s.unitType);
  const setUnitType = useStudio((s) => s.setUnitType);
  const room = useStudio((s) => s.room);
  const setRoom = useStudio((s) => s.setRoom);
  const category = useStudio((s) => s.category);
  const setCategory = useStudio((s) => s.setCategory);
  const view = useStudio((s) => s.view);
  const setView = useStudio((s) => s.setView);
  const cameraPreset = useStudio((s) => s.cameraPreset);
  const setCameraPreset = useStudio((s) => s.setCameraPreset);
  const lightingMode = useStudio((s) => s.lightingMode);
  const setLightingMode = useStudio((s) => s.setLightingMode);
  const showFurniture = useStudio((s) => s.showFurniture);
  const toggleFurniture = useStudio((s) => s.toggleFurniture);
  const showLabels = useStudio((s) => s.showLabels);
  const toggleLabels = useStudio((s) => s.toggleLabels);
  const hoveredSlot = useStudio((s) => s.hoveredSlot);
  const surfaceColors = useStudio((s) => s.surfaceColors);
  const surfaceFinishNames = useStudio((s) => s.surfaceFinishNames);
  const setSurfaceMaterial = useStudio((s) => s.setSurfaceMaterial);
  const selectedFinishes = useStudio((s) => s.selectedFinishes);
  const surfaceUpgrades = useStudio((s) => s.surfaceUpgrades);
  const upgrade = useStudio((s) => s.upgrade);
  const resetStore = useStudio((s) => s.reset);
  const saveLocal = useStudio((s) => s.save);
  const saved = useStudio((s) => s.saved);
  const setWalkMove = useStudio((s) => s.setWalkMove);

  const [units, setUnits] = useState<UnitSummary[]>([]);
  const [unit, setUnit] = useState<UnitData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [designName, setDesignName] = useState('My Home Design');
  const [designId, setDesignId] = useState(initialDesignId);
  const [designStatus, setDesignStatus] = useState<'DRAFT' | 'CONFIRMED' | ''>('');
  const [designOwnerId, setDesignOwnerId] = useState('');
  const [saving, setSaving] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [customColorInput, setCustomColorInput] = useState('');
  const [customColorError, setCustomColorError] = useState('');
  const [previewOnlySlots, setPreviewOnlySlots] = useState<Record<string, boolean>>({});
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const loadUnit = useCallback(
    async (unitIdToLoad: string, restoreDesign?: any) => {
      const r = await api.get(`/units/${unitIdToLoad}`);
      const loadedUnit = r.data.unit as UnitData;
      resetStore();
      setUnit(loadedUnit);
      setUnitType(toUnitType(loadedUnit.configuration));
      setPreviewOnlySlots({});

      const surfaces = loadedUnit.rooms.flatMap((x) => x.surfaces);
      surfaces.forEach((s) => {
        if (s.defaultFinish) {
          setSurfaceMaterial(
            [s.slotKey],
            normalizeHex(s.defaultFinish.colorHex ?? '#DED8CC'),
            0,
            s.defaultFinish.id,
            s.defaultFinish.name
          );
        }
      });

      if (restoreDesign) {
        setDesignName(restoreDesign.name);
        setDesignId(restoreDesign.id);
        setDesignStatus(restoreDesign.status ?? 'DRAFT');
        setDesignOwnerId(restoreDesign.user?.id ?? '');
        for (const sel of restoreDesign.selections ?? []) {
          const matched = surfaces.find((s) => s.id === sel.surfaceId);
          if (matched && sel.finish) {
            const cost = upgradeFor(matched, sel.finish);
            setSurfaceMaterial(
              [matched.slotKey],
              normalizeHex(sel.finish.colorHex ?? '#DED8CC'),
              cost,
              sel.finish.id,
              sel.finish.name
            );
          }
        }
        saveLocal();
      }
    },
    [resetStore, saveLocal, setSurfaceMaterial, setUnitType]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const p = await api.get('/projects');
        const unitList = ((p.data.projects ?? []) as { units?: UnitSummary[] }[]).flatMap(
          (proj) => proj.units ?? []
        );
        if (!unitList.length) {
          throw new Error('No published sample apartment is available. Run the database migration and seed commands.');
        }
        if (!active) return;
        setUnits(unitList);

        let targetUnitId = requestedUnitId || unitList.find((u) => u.configuration === '2 BHK')?.id || unitList[0].id;
        let restoredDesign: any = null;

        if (initialDesignId) {
          try {
            const dRes = await api.get(`/designs/${initialDesignId}`);
            restoredDesign = dRes.data.design;
            if (restoredDesign?.unitId) targetUnitId = restoredDesign.unitId;
          } catch {
            // Keep default unit if design fetch fails
          }
        }

        await loadUnit(targetUnitId, restoredDesign);
        if (active && restoredDesign) showToast(`Loaded "${restoredDesign.name}"`);
      } catch (e: any) {
        if (active) setError(e?.response?.data?.message ?? e?.message ?? 'Could not load the apartment catalogue.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [initialDesignId, loadUnit, requestedUnitId, showToast]);

  async function switchUnit(target: UnitSummary) {
    if (unit?.id === target.id) return;
    setLoading(true);
    setError('');
    setDesignId('');
    setDesignStatus('');
    setDesignOwnerId('');
    try {
      await loadUnit(target.id);
      setSearchParams({ unitId: target.id });
      showToast(`Switched to ${target.configuration} (${target.name})`);
    } catch {
      setError('Could not switch apartment layout.');
    } finally {
      setLoading(false);
    }
  }

  const allSurfaces = useMemo(() => unit?.rooms.flatMap((r) => r.surfaces) ?? [], [unit]);

  const surfaceFor = (cat: FinishCategory) => {
    const id = roomIds[room];
    const slot =
      cat === 'FLOOR'
        ? `floor_${id}`
        : cat === 'WALL'
          ? `wall_${id}_north`
          : cat === 'CABINET'
            ? 'cab_kitchen_base'
            : cat === 'COUNTERTOP'
              ? 'top_kitchen'
              : 'splash_kitchen';
    return allSurfaces.find((s) => s.slotKey === slot);
  };

  const surface = surfaceFor(category);
  const activeFinishId = surface ? selectedFinishes[surface.slotKey] ?? surface.defaultFinishId ?? '' : '';
  const currentHex = normalizeHex(surface ? surfaceColors[surface.slotKey] : '#DDD8CE');
  const currentFinishName = surface ? surfaceFinishNames[surface.slotKey] ?? 'Standard' : 'Standard';

  const availableFinishes = useMemo(
    () => surface?.compatible.map((x) => x.finish).filter((f) => f.category === category) ?? [],
    [surface, category]
  );

  const visibleCategories: FinishCategory[] =
    room === 'Kitchen' ? ['FLOOR', 'WALL', 'CABINET', 'COUNTERTOP', 'BACKSPLASH'] : ['FLOOR', 'WALL'];

  useEffect(() => {
    if (!visibleCategories.includes(category)) setCategory('FLOOR');
  }, [room, category, setCategory]);

  useEffect(() => {
    setCustomColorError('');
  }, [room, category]);

  function apply(f: Finish) {
    if (!surface) return;
    const cost = upgradeFor(surface, f);
    const hex = normalizeHex(f.colorHex ?? '#DED8CC');
    setSurfaceMaterial([surface.slotKey], hex, cost, f.id, f.name);
    setPreviewOnlySlots((prev) => ({ ...prev, [surface.slotKey]: false }));
    setCustomColorError('');
    showToast(`${f.name} (${hex}) applied to ${room.toLowerCase()}`);
  }

  function applyCustomColor(raw: string) {
    if (!surface) return;
    const resolved = resolveColorInput(raw);
    if (!resolved) {
      setCustomColorError('Enter a valid hex (e.g. #9CAF9C) or colour name (e.g. sage, coral, navy).');
      return;
    }
    setCustomColorError('');

    const matchedFinish = availableFinishes.find(
      (f) =>
        f.active &&
        (normalizeHex(f.colorHex) === resolved.hex ||
          f.name.toLowerCase() === resolved.name.toLowerCase())
    );
    if (matchedFinish) {
      apply(matchedFinish);
      return;
    }

    const fallbackId = activeFinishId || surface.defaultFinishId || availableFinishes[0]?.id || '';
    const fallbackCost = surfaceUpgrades[surface.slotKey] ?? 0;
    setSurfaceMaterial([surface.slotKey], resolved.hex, fallbackCost, fallbackId, resolved.name);
    setPreviewOnlySlots((prev) => ({ ...prev, [surface.slotKey]: true }));
    showToast(`${resolved.name} (${resolved.hex}) previewed on ${room.toLowerCase()}`);
  }

  function handleCustomSubmit(e: FormEvent) {
    e.preventDefault();
    applyCustomColor(customColorInput);
  }

  function resetAllToDefaults() {
    allSurfaces.forEach((s) => {
      if (s.defaultFinish) {
        setSurfaceMaterial(
          [s.slotKey],
          normalizeHex(s.defaultFinish.colorHex ?? '#DED8CC'),
          0,
          s.defaultFinish.id,
          s.defaultFinish.name
        );
      }
    });
    setPreviewOnlySlots({});
    setCustomColorInput('');
    setCustomColorError('');
    showToast('Reset all colours to builder standard');
  }

  const hasCustomizations = useMemo(
    () =>
      allSurfaces.some((s) => {
        const current = normalizeHex(surfaceColors[s.slotKey]);
        const defHex = normalizeHex(s.defaultFinish?.colorHex);
        return current !== defHex || (selectedFinishes[s.slotKey] && selectedFinishes[s.slotKey] !== s.defaultFinishId);
      }),
    [allSurfaces, surfaceColors, selectedFinishes]
  );

  const canUpdateDraft =
    Boolean(designId) &&
    designStatus !== 'CONFIRMED' &&
    (!designOwnerId || !currentUser?.id || designOwnerId === currentUser.id);

  async function saveDesign(saveAsNew = false) {
    if (!unit) return;
    setSaving(true);
    setError('');
    try {
      const selections = allSurfaces
        .map((s) => ({ surfaceId: s.id, finishId: selectedFinishes[s.slotKey] ?? s.defaultFinishId }))
        .filter((x): x is { surfaceId: string; finishId: string } => Boolean(x.finishId));

      const updating = canUpdateDraft && !saveAsNew;
      const result = updating
        ? await api.patch(`/designs/${designId}`, { name: designName, selections })
        : await api.post('/designs', { unitId: unit.id, name: designName, selections });

      setDesignId(result.data.design.id);
      setDesignStatus(result.data.design.status ?? 'DRAFT');
      if (currentUser?.id) setDesignOwnerId(currentUser.id);
      setSearchParams({ unitId: unit.id, designId: result.data.design.id });
      saveLocal();
      showToast(updating ? 'Draft design updated' : 'Design saved securely to your account');
    } catch (e: any) {
      setError(
        e?.response?.data?.message ??
          e?.response?.data?.error ??
          'Save failed. Sign in to save or keep exploring locally.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function shareDesign() {
    if (!designId) return;
    setSharing(true);
    try {
      const r = await api.post(`/designs/${designId}/share`);
      const url = `${window.location.origin}/shared/${r.data.shareToken}`;
      await navigator.clipboard.writeText(url);
      showToast('Read-only share link copied');
    } catch {
      setError('Could not create or copy the share link.');
    } finally {
      setSharing(false);
    }
  }

  const rooms = UNIT_ROOM_ORDER[unitType];
  const finalPrice = Number(unit?.basePricePaise ?? '0') / 100 + upgrade;
  const nextLighting = lightingMode === 'studio' ? 'day' : lightingMode === 'day' ? 'evening' : 'studio';
  const lightingLabel = lightingMode === 'studio' ? '✦ Studio' : lightingMode === 'day' ? '☀ Day' : '🌙 Evening';

  return (
    <div className="studio-shell">
      <header className="studio-header">
        <div className="studio-header-left">
          <div>
            <Link to="/" style={{ textDecoration: 'none', color: 'inherit', fontWeight: 750 }}>
              HOME<span style={{ color: '#9b7651' }}>STUDIO</span> 3D
            </Link>
            <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
              {unit?.name ?? 'A-1204'} · {unit?.configuration ?? unitType} · {unit?.areaSqFt ?? 980} sq. ft.
            </div>
          </div>

          {/* 1 BHK / 2 BHK / 3 BHK Switcher */}
          {units.length > 0 && (
            <div className="bhk-switcher" role="group" aria-label="Apartment configuration">
              {units.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  className={unit?.id === u.id ? 'active' : ''}
                  onClick={() => switchUnit(u)}
                >
                  {u.configuration}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="studio-header-actions">
          <button
            type="button"
            className="secondary mobile-panel-toggle"
            onClick={() => setMobilePanelOpen((v) => !v)}
          >
            {mobilePanelOpen ? '✕ Close' : '🎨 Colours'}
          </button>
          <Link to="/designs" className="secondary hide-xs" style={{ textDecoration: 'none' }}>
            My designs
          </Link>
          {hasToken ? (
            <>
              <Link to={dashboardPath} className="secondary hide-xs" style={{ textDecoration: 'none' }}>
                Dashboard
              </Link>
              <Link to="/profile" className="secondary hide-xs" style={{ textDecoration: 'none' }}>
                Profile
              </Link>
            </>
          ) : (
            <Link to="/login" className="secondary hide-xs" style={{ textDecoration: 'none' }}>
              Sign in
            </Link>
          )}
          <button
            className="secondary"
            onClick={() => setLightingMode(nextLighting)}
            title="Cycle Studio Dark, Day, and Evening lighting"
          >
            {lightingLabel}
          </button>
          <button
            className="primary"
            onClick={() => setView(view === 'dollhouse' ? 'walkthrough' : 'dollhouse')}
          >
            {view === 'dollhouse' ? 'Walkthrough' : 'Dollhouse'}
          </button>
        </div>
      </header>

      {/* Mobile horizontal room strip (visible <= 768px) */}
      <nav className="mobile-rooms-bar" aria-label="Rooms">
        {rooms.map((r) => (
          <button
            key={`m-${r}`}
            type="button"
            className={room === r ? 'active' : ''}
            onClick={() => setRoom(r)}
          >
            {r}
          </button>
        ))}
      </nav>

      <div className="studio">
        <aside className="studio-side">
          <div className="side-title">ROOMS · {unitType}</div>
          {rooms.map((r) => {
            const id = roomIds[r];
            const roomCustomized = allSurfaces.some((s) => {
              if (
                !s.slotKey.includes(`_${id}`) &&
                !(r === 'Kitchen' && ['cab_kitchen_base', 'top_kitchen', 'splash_kitchen'].includes(s.slotKey))
              ) {
                return false;
              }
              return normalizeHex(surfaceColors[s.slotKey]) !== normalizeHex(s.defaultFinish?.colorHex);
            });
            return (
              <button
                key={r}
                className={`room-btn ${room === r ? 'active' : ''}`}
                onClick={() => setRoom(r)}
              >
                <span>{r}</span>
                {roomCustomized && <span className="room-dot" title="Customized" />}
              </button>
            );
          })}

          <div className="side-title" style={{ marginTop: 24 }}>
            SCENE CONTROLS
          </div>
          <div style={{ display: 'grid', gap: 6, padding: '0 4px' }}>
            <button
              className={`secondary small-btn ${showFurniture ? 'toggled' : ''}`}
              onClick={toggleFurniture}
            >
              {showFurniture ? '✓ Furniture visible' : 'Show furniture'}
            </button>
            <button
              className={`secondary small-btn ${showLabels ? 'toggled' : ''}`}
              onClick={toggleLabels}
            >
              {showLabels ? '✓ Room labels' : 'Show room labels'}
            </button>
            {hasCustomizations && (
              <button className="secondary small-btn" onClick={resetAllToDefaults}>
                Reset all defaults
              </button>
            )}
          </div>

          <div className="side-title" style={{ marginTop: 24 }}>
            APARTMENT SPEC
          </div>
          <div className="muted" style={{ fontSize: 12, padding: '0 8px', lineHeight: 1.6 }}>
            Greenwood Residences
            <br />
            {unit?.name ?? 'A-1204'} · {unitType}
            <br />
            {unit?.areaSqFt ?? 980} sq. ft.
            <br />
            Outside entry door + balcony
          </div>
        </aside>

        <main className="viewer">
          <ApartmentScene />

          <div className="viewer-label">
            <strong>
              {unitType} · {room}
            </strong>
            <div className="muted" style={{ fontSize: 10, marginTop: 3 }}>
              {view === 'dollhouse'
                ? 'Click any floor, wall or kitchen surface to customize · Click doors (incl. outside door) to open'
                : 'Click 3D view to look around · WASD to walk through interior & outside doors · Esc to release'}
            </div>
          </div>

          {view === 'dollhouse' && hoveredSlot && (
            <div className="hover-hud">
              <strong>{slotReadable[hoveredSlot] ?? hoveredSlot}</strong>
              <span>
                {surfaceFinishNames[hoveredSlot] ?? 'Standard'} · {normalizeHex(surfaceColors[hoveredSlot])} · Click to customize
              </span>
            </div>
          )}

          {view === 'dollhouse' ? (
            <div className="viewer-controls">
              <button
                className={cameraPreset === 'overview' ? 'active-pill' : ''}
                onClick={() => setCameraPreset('overview')}
              >
                Full 3D
              </button>
              <button
                className={cameraPreset === 'room' ? 'active-pill' : ''}
                onClick={() => setCameraPreset('room')}
              >
                Room focus
              </button>
              <button
                className={cameraPreset === 'topdown' ? 'active-pill' : ''}
                onClick={() => setCameraPreset('topdown')}
              >
                Top plan
              </button>
              <button onClick={() => setView('walkthrough')}>Walk inside</button>
            </div>
          ) : (
            <div className="walk-dpad" aria-label="Walkthrough movement controls">
              <div />
              <button
                onPointerDown={() => setWalkMove({ forward: 1, strafe: 0 })}
                onPointerUp={() => setWalkMove({ forward: 0, strafe: 0 })}
                onPointerLeave={() => setWalkMove({ forward: 0, strafe: 0 })}
              >
                ▲
              </button>
              <div />
              <button
                onPointerDown={() => setWalkMove({ forward: 0, strafe: -1 })}
                onPointerUp={() => setWalkMove({ forward: 0, strafe: 0 })}
                onPointerLeave={() => setWalkMove({ forward: 0, strafe: 0 })}
              >
                ◀
              </button>
              <button
                onPointerDown={() => setWalkMove({ forward: -1, strafe: 0 })}
                onPointerUp={() => setWalkMove({ forward: 0, strafe: 0 })}
                onPointerLeave={() => setWalkMove({ forward: 0, strafe: 0 })}
              >
                ▼
              </button>
              <button
                onPointerDown={() => setWalkMove({ forward: 0, strafe: 1 })}
                onPointerUp={() => setWalkMove({ forward: 0, strafe: 0 })}
                onPointerLeave={() => setWalkMove({ forward: 0, strafe: 0 })}
              >
                ▶
              </button>
            </div>
          )}

          <div className="pricebar">
            <small>Final Price</small>
            <strong>{money(finalPrice)}</strong>
            <small>Indicative · taxes excluded</small>
          </div>

          {toast && <div className="studio-toast">{toast}</div>}
          {saved && (
            <div style={{ position: 'absolute', bottom: 44, left: 18, fontSize: 11, color: '#47734b', fontWeight: 600 }}>
              ✓ Saved to your account
            </div>
          )}
          <div className="disclaimer">
            Visuals and prices are indicative. Actual materials and colours may vary.
          </div>
        </main>

        {mobilePanelOpen && (
          <div className="mobile-drawer-backdrop" onClick={() => setMobilePanelOpen(false)} />
        )}

        <aside className={`studio-side right ${mobilePanelOpen ? 'mobile-open' : ''}`}>
          <div className="mobile-drawer-top">
            <span className="side-title" style={{ margin: 0 }}>
              CUSTOMIZE · {room.toUpperCase()}
            </span>
            <button type="button" className="secondary" style={{ padding: '5px 10px', fontSize: 11 }} onClick={() => setMobilePanelOpen(false)}>
              Done
            </button>
          </div>
          <div className="side-title desktop-only-title">CUSTOMIZE · {room.toUpperCase()}</div>
          <div className="mobile-scene-quick">
            <button type="button" className={`secondary small-btn ${showFurniture ? 'toggled' : ''}`} onClick={toggleFurniture}>
              {showFurniture ? '✓ Furniture' : 'Furniture'}
            </button>
            <button type="button" className={`secondary small-btn ${showLabels ? 'toggled' : ''}`} onClick={toggleLabels}>
              {showLabels ? '✓ Labels' : 'Labels'}
            </button>
            <Link to="/designs" className="secondary small-btn" style={{ textDecoration: 'none', textAlign: 'center' }}>
              Saved
            </Link>
            {hasToken ? (
              <>
                <Link to={dashboardPath} className="secondary small-btn" style={{ textDecoration: 'none', textAlign: 'center' }}>
                  Dashboard
                </Link>
                <Link to="/profile" className="secondary small-btn" style={{ textDecoration: 'none', textAlign: 'center' }}>
                  Profile
                </Link>
              </>
            ) : (
              <Link to="/login" className="secondary small-btn" style={{ textDecoration: 'none', textAlign: 'center' }}>
                Sign in
              </Link>
            )}
            {hasCustomizations && (
              <button type="button" className="secondary small-btn" onClick={resetAllToDefaults}>
                Reset
              </button>
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14 }}>
            {visibleCategories.map((c) => (
              <button
                key={c}
                className="secondary"
                style={{
                  fontSize: 11,
                  padding: '9px 6px',
                  background: category === c ? '#f3eee7' : 'white',
                  borderColor: category === c ? '#9b7651' : '#ddd8ce',
                  color: category === c ? '#6d4e31' : '#35352f',
                  fontWeight: category === c ? 600 : 400,
                }}
                onClick={() => setCategory(c)}
              >
                {categoryLabels[c]}
              </button>
            ))}
          </div>

          <div className="active-color-card">
            <span className="finish-swatch" style={{ background: currentHex }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <small className="muted" style={{ fontSize: 10, display: 'block' }}>
                ACTIVE {categoryLabels[category].toUpperCase()}
              </small>
              <strong style={{ fontSize: 12, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentFinishName}
              </strong>
              <code className="hex-code">{currentHex}</code>
            </div>
          </div>

          <form className="custom-color-box" onSubmit={handleCustomSubmit}>
            <div className="side-title" style={{ margin: '0 0 8px' }}>
              CUSTOM HEX OR COLOUR NAME
            </div>
            <div className="custom-color-row">
              <input
                type="color"
                aria-label="Pick custom colour"
                value={/^#[0-9A-F]{6}$/i.test(currentHex) ? currentHex : '#DDD8CE'}
                onChange={(e) => {
                  setCustomColorInput(e.target.value.toUpperCase());
                  applyCustomColor(e.target.value);
                }}
              />
              <input
                type="text"
                value={customColorInput}
                onChange={(e) => setCustomColorInput(e.target.value)}
                placeholder="e.g. #9CAF9C or sage, coral"
                aria-label="Hex value or colour name"
              />
              <button type="submit" className="secondary" style={{ padding: '7px 10px', fontSize: 11 }}>
                Apply
              </button>
            </div>
            {customColorError && (
              <div style={{ color: '#a33', fontSize: 11, marginTop: 6 }}>{customColorError}</div>
            )}
            {surface && previewOnlySlots[surface.slotKey] && (
              <div style={{ color: '#8a6220', fontSize: 11, marginTop: 6, lineHeight: 1.4 }}>
                Preview colour only — choose a catalogue swatch below to keep this finish when saving.
              </div>
            )}
          </form>

          <div className="side-title" style={{ marginTop: 16 }}>
            COLOUR PALETTE ({availableFinishes.length})
          </div>
          {loading ? (
            <p className="muted" style={{ fontSize: 12 }}>
              Loading colours…
            </p>
          ) : availableFinishes.length ? (
            availableFinishes.map((f) => {
              const hex = normalizeHex(f.colorHex);
              const isSelected = activeFinishId === f.id && currentHex === hex;
              return (
                <button
                  className={`finish-btn ${isSelected ? 'active' : ''}`}
                  key={f.id}
                  onClick={() => apply(f)}
                  disabled={!f.active}
                  style={!f.active ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
                >
                  <span className="finish-swatch" style={{ background: hex }} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ display: 'block', fontSize: 12 }}>{f.name}</strong>
                    <code className="hex-code">{!f.active ? 'Unavailable' : hex}</code>
                  </span>
                  {isSelected && <span className="selected-badge">✓ Active</span>}
                </button>
              );
            })
          ) : (
            <p className="muted" style={{ fontSize: 12 }}>
              No active colours are available for this surface.
            </p>
          )}

          <div style={{ borderTop: '1px solid #eee', marginTop: 18, paddingTop: 16 }}>
            <label style={{ fontSize: 11, color: '#777' }}>DESIGN NAME</label>
            <input
              value={designName}
              onChange={(e) => setDesignName(e.target.value)}
              maxLength={80}
              style={{
                width: '100%',
                padding: 10,
                border: '1px solid #ddd8ce',
                borderRadius: 6,
                marginTop: 6,
              }}
            />
            <button
              className="primary"
              style={{ width: '100%', marginTop: 10 }}
              onClick={() => void saveDesign(false)}
              disabled={saving || !unit}
            >
              {saving ? 'Saving…' : canUpdateDraft ? 'Update draft design' : 'Save design'}
            </button>
            {canUpdateDraft && (
              <button
                className="secondary"
                style={{ width: '100%', marginTop: 8 }}
                onClick={() => void saveDesign(true)}
                disabled={saving || !unit}
              >
                Save as new copy
              </button>
            )}
            {designId && (
              <button
                className="secondary"
                style={{ width: '100%', marginTop: 8 }}
                onClick={shareDesign}
                disabled={sharing}
              >
                {sharing ? 'Creating link…' : 'Copy read-only share link'}
              </button>
            )}
          </div>
          {error && <p style={{ color: '#a33', fontSize: 11, lineHeight: 1.5 }}>{error}</p>}
          {!loading && error && (
            <button className="secondary" onClick={() => window.location.reload()}>
              Retry
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
