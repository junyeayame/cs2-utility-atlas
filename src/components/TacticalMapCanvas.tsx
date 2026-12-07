import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Focus,
  Lock,
  Maximize2,
  Minus,
  Move,
  Plus,
  Unlock,
} from 'lucide-react';
import type { MapConfig, TeamSide, UtilityLineup } from '../types';
import { useMediaUrl } from '../hooks/useObjectUrl';
import { groupLineupsBySpot, type PinGroup } from '../utils/pinGroups';
import { AncientSpawnOverlay } from './AncientSpawnOverlay';
import { Dust2SpawnOverlay } from './Dust2SpawnOverlay';
import { UtilityPin, type PinLabelPlacement } from './UtilityPin';

interface TacticalMapCanvasProps {
  map: MapConfig;
  lineups: UtilityLineup[];
  selectedLineupId: string | null;
  focusTarget: { x: number; y: number; scale?: number; nonce: number } | null;
  isAddMode: boolean;
  showLabels: boolean;
  showSpawnOverlay: boolean;
  hasOpenDrawer?: boolean;
  onExitAddMode: () => void;
  onSelectLineup: (lineup: UtilityLineup) => void;
  onRequestAddAt: (coords: { x: number; y: number; suggestedSide?: TeamSide }) => void;
  onMoveLineups: (ids: string[], coords: { x: number; y: number }) => void;
}

const MAP_BASE_SIZE = 1024;
const MIN_SCALE = 0.45;
const MAX_SCALE = 6.0;

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

export const TacticalMapCanvas: React.FC<TacticalMapCanvasProps> = ({
  map,
  lineups,
  selectedLineupId,
  focusTarget,
  isAddMode,
  showLabels,
  showSpawnOverlay,
  hasOpenDrawer = false,
  onExitAddMode,
  onSelectLineup,
  onRequestAddAt,
  onMoveLineups,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const mapLayerRef = useRef<HTMLDivElement | null>(null);

  const mapImageUrl = useMediaUrl(map.customImageMedia, map.imageUrl);

  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 0.85 });
  const transformRef = useRef(transform);
  transformRef.current = transform;

  const [pinsDraggable, setPinsDraggable] = useState(false);
  const [draggingPin, setDraggingPin] = useState<{
    id: string;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);

  const [hoverCoords, setHoverCoords] = useState<{ x: number; y: number } | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  // Track active pointers for smooth desktop pan + mobile pinch zoom
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const panStartRef = useRef<{
    clientX: number;
    clientY: number;
    tx: number;
    ty: number;
    moved: boolean;
  } | null>(null);
  const pinchStartRef = useRef<{
    dist: number;
    midX: number;
    midY: number;
    scale: number;
    tx: number;
    ty: number;
  } | null>(null);

  const pinDragRef = useRef<{
    group: PinGroup;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    moved: boolean;
    pointerId: number;
  } | null>(null);

  // Fit radar nicely inside the viewport (generously sized!)
  const fitToViewport = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const padding = rect.width < 640 ? 24 : 56;
    const fitScale = Math.min(
      (rect.width - padding) / MAP_BASE_SIZE,
      (rect.height - padding) / MAP_BASE_SIZE
    );
    // Start slightly zoomed in for crisp "放大版地图" viewing while showing the whole map
    const targetScale = clamp(fitScale * 1.02, MIN_SCALE, 1.5);
    const tx = (rect.width - MAP_BASE_SIZE * targetScale) / 2;
    const ty = (rect.height - MAP_BASE_SIZE * targetScale) / 2;
    setTransform({ x: tx, y: ty, scale: targetScale });
  }, []);

  useEffect(() => {
    fitToViewport();
  }, [map.id, fitToViewport]);

  // Re-fit smoothly on window resize only if first layout was 0
  useEffect(() => {
    const handleResize = () => {
      const vp = viewportRef.current;
      if (!vp) return;
      const rect = vp.getBoundingClientRect();
      if (rect.width > 0 && transformRef.current.x === 0 && transformRef.current.y === 0) {
        fitToViewport();
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [fitToViewport]);

  // Center & zoom smoothly when user searches / clicks a lineup from list or quick-focuses T-spawn
  const focusOnMapPoint = useCallback((xPct: number, yPct: number, minScale = 1.65) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    const targetScale = clamp(Math.max(transformRef.current.scale, minScale), MIN_SCALE, MAX_SCALE);
    const px = (xPct / 100) * MAP_BASE_SIZE;
    const py = (yPct / 100) * MAP_BASE_SIZE;
    const tx = rect.width / 2 - px * targetScale;
    const ty = rect.height / 2 - py * targetScale;
    setTransform({ x: tx, y: ty, scale: targetScale });
  }, []);

  useEffect(() => {
    if (!focusTarget) return;
    focusOnMapPoint(focusTarget.x, focusTarget.y, focusTarget.scale ?? 1.65);
  }, [focusTarget, focusOnMapPoint]);

  // Merge lineups sharing the same standing spot so pins never stack unreadably
  const pinGroups = useMemo(() => groupLineupsBySpot(lineups), [lineups]);

  // Automatically compute smart non-overlapping label placement & compact mode for tightly clustered spots
  const pinLayoutMap = useMemo(() => {
    const layout = new Map<string, { compact: boolean; placement: PinLabelPlacement }>();
    const threshold = 5.5; // percentage units on 1024x1024 map

    for (const item of pinGroups) {
      const neighbors = pinGroups.filter(
        (other) =>
          other.id !== item.id &&
          Math.hypot(other.x - item.x, other.y - item.y) <= threshold
      );
      if (neighbors.length === 0) {
        layout.set(item.id, { compact: false, placement: 'top' });
        continue;
      }

      const group = [item, ...neighbors];
      const cx = group.reduce((s, p) => s + p.x, 0) / group.length;
      const cy = group.reduce((s, p) => s + p.y, 0) / group.length;
      const isLeft = item.x < cx;
      const isTop = item.y <= cy;

      let placement: PinLabelPlacement = 'top';
      if (isLeft && isTop) placement = 'top-left';
      else if (!isLeft && isTop) placement = 'top-right';
      else if (isLeft && !isTop) placement = 'bottom-left';
      else placement = 'bottom-right';

      layout.set(item.id, {
        compact: transform.scale < 2.6,
        placement,
      });
    }
    return layout;
  }, [pinGroups, transform.scale]);

  // ESC exits add mode
  useEffect(() => {
    if (!isAddMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onExitAddMode();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAddMode, onExitAddMode]);

  // Convert screen clientX/clientY to normalized map percentage (0..100)
  const clientToMapPercent = useCallback((clientX: number, clientY: number) => {
    const vp = viewportRef.current;
    if (!vp) return null;
    const rect = vp.getBoundingClientRect();
    const { x: tx, y: ty, scale } = transformRef.current;
    const mapX = (clientX - rect.left - tx) / scale;
    const mapY = (clientY - rect.top - ty) / scale;
    const pctX = (mapX / MAP_BASE_SIZE) * 100;
    const pctY = (mapY / MAP_BASE_SIZE) * 100;
    return {
      x: Number(clamp(pctX, 1, 99).toFixed(2)),
      y: Number(clamp(pctY, 1, 99).toFixed(2)),
      inside: pctX >= 0 && pctX <= 100 && pctY >= 0 && pctY <= 100,
    };
  }, []);

  // Zoom around a specific screen point inside viewport
  const zoomAtPoint = useCallback((nextScaleRaw: number, focalClientX?: number, focalClientY?: number) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    const cur = transformRef.current;
    const nextScale = clamp(nextScaleRaw, MIN_SCALE, MAX_SCALE);

    const cx = focalClientX !== undefined ? focalClientX - rect.left : rect.width / 2;
    const cy = focalClientY !== undefined ? focalClientY - rect.top : rect.height / 2;

    const worldX = (cx - cur.x) / cur.scale;
    const worldY = (cy - cur.y) / cur.scale;
    const nextTx = cx - worldX * nextScale;
    const nextTy = cy - worldY * nextScale;

    setTransform({ x: nextTx, y: nextTy, scale: nextScale });
  }, []);

  // Non-passive wheel listener for smooth cursor-centered zoom
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      zoomAtPoint(transformRef.current.scale * factor, e.clientX, e.clientY);
    };
    vp.addEventListener('wheel', handleWheel, { passive: false });
    return () => vp.removeEventListener('wheel', handleWheel);
  }, [zoomAtPoint]);

  // Global listeners for active pin drag
  useEffect(() => {
    const handleWindowMove = (e: PointerEvent) => {
      const drag = pinDragRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;
      const dx = e.clientX - drag.startClientX;
      const dy = e.clientY - drag.startClientY;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      drag.moved = true;

      const scale = transformRef.current.scale;
      const deltaPctX = (dx / scale / MAP_BASE_SIZE) * 100;
      const deltaPctY = (dy / scale / MAP_BASE_SIZE) * 100;
      const nextX = Number(clamp(drag.startX + deltaPctX, 1, 99).toFixed(2));
      const nextY = Number(clamp(drag.startY + deltaPctY, 1, 99).toFixed(2));
      setDraggingPin({ id: drag.group.id, x: nextX, y: nextY, moved: true });
    };

    const handleWindowUp = (e: PointerEvent) => {
      const drag = pinDragRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;
      pinDragRef.current = null;
      if (drag.moved) {
        const ids = drag.group.items.map((item) => item.id);
        setDraggingPin((cur) => {
          if (cur && cur.id === drag.group.id) {
            onMoveLineups(ids, { x: cur.x, y: cur.y });
          }
          return null;
        });
      } else {
        setDraggingPin(null);
      }
    };

    window.addEventListener('pointermove', handleWindowMove);
    window.addEventListener('pointerup', handleWindowUp);
    window.addEventListener('pointercancel', handleWindowUp);
    return () => {
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowUp);
      window.removeEventListener('pointercancel', handleWindowUp);
    };
  }, [onMoveLineups]);

  const handlePinDragStart = useCallback(
    (group: PinGroup, e: React.PointerEvent<HTMLDivElement>) => {
      pinDragRef.current = {
        group,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startX: group.x,
        startY: group.y,
        moved: false,
        pointerId: e.pointerId,
      };
    },
    []
  );

  // Viewport pointer interactions: Pan, Pinch-Zoom, and Add-Pin click
  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 2) return; // right click handled separately
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      pinchStartRef.current = {
        dist: Math.max(dist, 1),
        midX,
        midY,
        scale: transformRef.current.scale,
        tx: transformRef.current.x,
        ty: transformRef.current.y,
      };
      panStartRef.current = null;
      return;
    }

    if (pointersRef.current.size === 1) {
      panStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        tx: transformRef.current.x,
        ty: transformRef.current.y,
        moved: false,
      };
    }
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isAddMode) {
      const coords = clientToMapPercent(e.clientX, e.clientY);
      setHoverCoords(coords && coords.inside ? { x: coords.x, y: coords.y } : null);
    }

    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Pinch zoom
    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const start = pinchStartRef.current;
      const vp = viewportRef.current;
      if (!vp) return;
      const rect = vp.getBoundingClientRect();

      const nextScale = clamp(start.scale * (dist / start.dist), MIN_SCALE, MAX_SCALE);
      const startMidX = start.midX - rect.left;
      const startMidY = start.midY - rect.top;
      const worldX = (startMidX - start.tx) / start.scale;
      const worldY = (startMidY - start.ty) / start.scale;
      const nextTx = midX - rect.left - worldX * nextScale;
      const nextTy = midY - rect.top - worldY * nextScale;
      setTransform({ x: nextTx, y: nextTy, scale: nextScale });
      return;
    }

    // Single pointer pan
    const pan = panStartRef.current;
    if (pointersRef.current.size === 1 && pan) {
      const dx = e.clientX - pan.clientX;
      const dy = e.clientY - pan.clientY;
      if (!pan.moved && Math.hypot(dx, dy) > 5) {
        pan.moved = true;
        setIsPanning(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      if (pan.moved) {
        setTransform((prev) => ({
          ...prev,
          x: pan.tx + dx,
          y: pan.ty + dy,
        }));
      }
    }
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const pan = panStartRef.current;
    const wasClick = pan && !pan.moved && pointersRef.current.size === 1;

    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      panStartRef.current = null;
      setIsPanning(false);
    }

    if (wasClick && isAddMode) {
      const coords = clientToMapPercent(e.clientX, e.clientY);
      if (coords && coords.inside) {
        onRequestAddAt({ x: coords.x, y: coords.y });
      }
    }
  };

  // Power-user quick add: double-click or right-click anywhere on map
  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-utility-pin]')) return;
    const coords = clientToMapPercent(e.clientX, e.clientY);
    if (coords && coords.inside) {
      onRequestAddAt({ x: coords.x, y: coords.y });
    }
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-utility-pin]')) return;
    const coords = clientToMapPercent(e.clientX, e.clientY);
    if (coords && coords.inside) {
      e.preventDefault();
      onRequestAddAt({ x: coords.x, y: coords.y });
    }
  };

  return (
    <div
      ref={viewportRef}
      onPointerDown={handleViewportPointerDown}
      onPointerMove={handleViewportPointerMove}
      onPointerUp={handleViewportPointerUp}
      onPointerCancel={handleViewportPointerUp}
      onDoubleClick={handleDoubleClick}
      onContextMenu={handleContextMenu}
      className={`tactical-grid relative h-full w-full overflow-hidden select-none touch-none ${
        isAddMode
          ? 'cursor-crosshair'
          : isPanning
            ? 'cursor-grabbing'
            : 'cursor-grab'
      }`}
    >
      {/* Add Mode Banner */}
      {isAddMode && (
        <div className="pointer-events-none absolute left-1/2 top-4 z-30 -translate-x-1/2 px-3">
          <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-amber-400/70 bg-[#0d1420]/95 px-4 py-2 text-xs sm:text-sm font-medium text-amber-200 shadow-glow backdrop-blur-md">
            <Crosshair className="h-4 w-4 animate-pulse text-amber-400 shrink-0" />
            <span>点击地图任意位置插下大头针添加道具</span>
            {hoverCoords && (
              <span className="hidden sm:inline font-mono text-[11px] text-amber-300/80">
                ({hoverCoords.x.toFixed(1)}%, {hoverCoords.y.toFixed(1)}%)
              </span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onExitAddMode();
              }}
              className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs text-amber-200 hover:bg-amber-500/35 transition"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {/* Transformable High-Res Radar Container */}
      <div
        ref={mapLayerRef}
        style={{
          width: MAP_BASE_SIZE,
          height: MAP_BASE_SIZE,
          transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
          transformOrigin: '0 0',
        }}
        className="relative"
      >
        {/* Subtle tactical frame behind radar */}
        <div className="pointer-events-none absolute inset-0 rounded-2xl border border-slate-700/40 bg-[#0a0f17]/75 shadow-[0_0_90px_rgba(0,0,0,0.75)]" />

        {/* Radar Image (1:1 exact 1024x1024 alignment, zero padding shift) */}
        {mapImageUrl ? (
          <img
            src={mapImageUrl}
            alt={map.name}
            draggable={false}
            className="pointer-events-none relative h-full w-full select-none object-contain"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-400">
            未设置地图底图，请在地图管理中上传
          </div>
        )}

        {/* Exact Official CS2 Spawn Point Overlays (Dust2 T-Spawn / Ancient T & CT Spawns) */}
        {map.id === 'de_dust2' && showSpawnOverlay && (
          <Dust2SpawnOverlay
            mapScale={transform.scale}
            isAddMode={isAddMode}
            onSelectSpawnInAddMode={(spawn) =>
              onRequestAddAt({ x: spawn.x, y: spawn.y, suggestedSide: 'T' })
            }
          />
        )}
        {map.id === 'de_ancient' && showSpawnOverlay && (
          <AncientSpawnOverlay
            mapScale={transform.scale}
            isAddMode={isAddMode}
            onSelectSpawnInAddMode={(spawn) =>
              onRequestAddAt({ x: spawn.x, y: spawn.y, suggestedSide: spawn.side })
            }
          />
        )}

        {/* Map Watermark in Bottom-Left of Radar */}
        <div className="pointer-events-none absolute bottom-3 left-4 flex items-center gap-2 opacity-60">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-slate-400">
            {map.code}
          </span>
          <span className="text-xs text-slate-500">·</span>
          <span className="text-xs font-medium text-slate-300">{map.name}</span>
        </div>

        {/* Utility Pins Layer (auto-grouped by standing spot) */}
        {pinGroups.map((group) => {
          const isBeingDragged = draggingPin?.id === group.id;
          const displayGroup: PinGroup = isBeingDragged
            ? { ...group, x: draggingPin.x, y: draggingPin.y }
            : group;
          const pinLayout = pinLayoutMap.get(group.id) || {
            compact: false,
            placement: 'top' as PinLabelPlacement,
          };

          return (
            <UtilityPin
              key={group.id}
              group={displayGroup}
              mapScale={transform.scale}
              selectedLineupId={selectedLineupId}
              showLabel={showLabels}
              compact={pinLayout.compact}
              labelPlacement={pinLayout.placement}
              draggable={pinsDraggable && !isAddMode}
              isDragging={isBeingDragged}
              onSelect={onSelectLineup}
              onDragStart={handlePinDragStart}
            />
          );
        })}
      </div>

      {/* Bottom-Left Quick Tip HUD (Desktop) */}
      <div className="pointer-events-none absolute bottom-4 left-4 z-20 hidden md:flex items-center gap-2 rounded-xl border border-slate-800/90 bg-[#0a1019]/85 px-3 py-2 text-[11px] text-slate-400 backdrop-blur-md">
        <Move className="h-3.5 w-3.5 text-slate-500" />
        <span>滚轮放大缩小 · 拖拽平移地图 · </span>
        <span className="text-amber-300/90">双击或右键任意位置快速插针</span>
        <span> · </span>
        <span>大头针默认锁定防误拖</span>
      </div>

      {/* Bottom-Right Zoom & Drag Controls */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        className={`absolute bottom-4 z-20 flex flex-col items-end gap-2 transition-all duration-200 ${
          hasOpenDrawer ? 'right-4 lg:right-[536px]' : 'right-4'
        }`}
      >
        {map.id === 'de_dust2' && (
          <button
            type="button"
            onClick={() => focusOnMapPoint(39.5, 89.6, 3.4)}
            title="一键放大聚焦沙二 T 家 15 个官方出生点与 4 个 Xbox 快烟位"
            className="flex items-center gap-1.5 rounded-xl border border-amber-500/55 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur-md hover:bg-amber-500/25 transition"
          >
            <Focus className="h-3.5 w-3.5 text-amber-400" />
            <span>放大看 T 家出生点</span>
          </button>
        )}

        {map.id === 'de_ancient' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => focusOnMapPoint(50.8, 8.9, 4.2)}
              title="一键放大聚焦遗迹 CT 方 5 个竞技出生点"
              className="flex items-center gap-1.5 rounded-xl border border-sky-400/55 bg-sky-500/15 px-2.5 py-1.5 text-xs font-semibold text-sky-200 shadow-lg backdrop-blur-md hover:bg-sky-500/25 transition"
            >
              <Focus className="h-3.5 w-3.5 text-sky-400" />
              <span>放大 CT 出生点</span>
            </button>
            <button
              type="button"
              onClick={() => focusOnMapPoint(48.8, 86.4, 4.2)}
              title="一键放大聚焦遗迹 T 方 5 个竞技出生点"
              className="flex items-center gap-1.5 rounded-xl border border-amber-500/55 bg-amber-500/15 px-2.5 py-1.5 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur-md hover:bg-amber-500/25 transition"
            >
              <Focus className="h-3.5 w-3.5 text-amber-400" />
              <span>放大 T 出生点</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setPinsDraggable((v) => !v)}
          title={
            pinsDraggable
              ? '当前已解锁拖拽微调，调完建议点此关闭防止拖动地图时误触大头针'
              : '大头针已锁定，拖动地图绝不会误移大头针；需要调位置时可点此临时开启'
          }
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium shadow-lg backdrop-blur-md transition ${
            pinsDraggable
              ? 'border-yellow-400/75 bg-yellow-400/20 text-yellow-200'
              : 'border-slate-700/80 bg-[#0d1420]/90 text-slate-300 hover:border-slate-500 hover:text-white'
          }`}
        >
          {pinsDraggable ? (
            <>
              <Unlock className="h-3.5 w-3.5 text-yellow-300" />
              <span>拖拽微调：开</span>
            </>
          ) : (
            <>
              <Lock className="h-3.5 w-3.5 text-slate-400" />
              <span>拖拽微调：关</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-1 rounded-xl border border-slate-700/80 bg-[#0d1420]/92 p-1 shadow-xl backdrop-blur-md">
          <button
            type="button"
            onClick={() => zoomAtPoint(transformRef.current.scale / 1.25)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition"
            title="缩小地图"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => zoomAtPoint(1.35)}
            className="min-w-[52px] rounded-lg px-2 py-1 font-mono text-xs font-semibold text-slate-200 hover:bg-slate-800 transition"
            title="点击快速放大到 135%"
          >
            {Math.round(transform.scale * 100)}%
          </button>
          <button
            type="button"
            onClick={() => zoomAtPoint(transformRef.current.scale * 1.25)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition"
            title="放大地图"
          >
            <Plus className="h-4 w-4" />
          </button>
          <div className="mx-0.5 h-5 w-px bg-slate-700/70" />
          <button
            type="button"
            onClick={fitToViewport}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-amber-300 transition"
            title="适配全图视角"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
