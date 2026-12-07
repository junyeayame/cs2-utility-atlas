import React, { useMemo, useRef } from 'react';
import type { UtilityLineup, UtilityType } from '../types';
import type { PinGroup } from '../utils/pinGroups';
import { SIDE_META, UTILITY_META } from '../utils/throwTags';
import { UtilityIcon } from './Icons';

export type PinLabelPlacement =
  | 'top'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';

interface UtilityPinProps {
  group: PinGroup;
  mapScale: number;
  selectedLineupId: string | null;
  showLabel: boolean;
  compact?: boolean;
  labelPlacement?: PinLabelPlacement;
  draggable: boolean;
  isDragging: boolean;
  onSelect: (lineup: UtilityLineup) => void;
  onDragStart: (group: PinGroup, e: React.PointerEvent<HTMLDivElement>) => void;
}

const LABEL_POS_CLASS: Record<PinLabelPlacement, string> = {
  top: 'bottom-[calc(100%+4px)] left-1/2 -translate-x-1/2',
  'top-left': 'bottom-[calc(100%+2px)] right-[calc(50%+6px)]',
  'top-right': 'bottom-[calc(100%+2px)] left-[calc(50%+6px)]',
  'bottom-left': 'top-[calc(100%+2px)] right-[calc(50%+6px)]',
  'bottom-right': 'top-[calc(100%+2px)] left-[calc(50%+6px)]',
};

export const UtilityPin: React.FC<UtilityPinProps> = ({
  group,
  mapScale,
  selectedLineupId,
  showLabel,
  compact = false,
  labelPlacement = 'top',
  draggable,
  isDragging,
  onSelect,
  onDragStart,
}) => {
  const activeItem = useMemo(
    () => group.items.find((i) => i.id === selectedLineupId) || group.items[0],
    [group.items, selectedLineupId]
  );
  const selected = Boolean(
    selectedLineupId && group.items.some((i) => i.id === selectedLineupId)
  );
  const isMulti = group.items.length > 1;
  const extraCount = group.items.length - 1;

  const distinctTypes = useMemo<UtilityType[]>(() => {
    const seen = new Set<UtilityType>();
    for (const item of group.items) seen.add(item.utilityType);
    return Array.from(seen);
  }, [group.items]);

  const meta = UTILITY_META[activeItem.utilityType];
  const sideMeta = SIDE_META[activeItem.side];
  const isTSide = activeItem.side === 'T';

  // Team-colored pushpin palette: T = vibrant yellow, CT = vibrant sky blue
  const pinTheme = isTSide
    ? {
        fill: '#eab308', // vivid T yellow
        stroke: selected ? '#fef9c3' : '#fde047',
        halo: '#facc15',
        ping: '#facc15',
        badgeBg: '#fde047',
        pillSelected: 'border-yellow-300 bg-[#0d1420]/96 text-yellow-200 ring-1 ring-yellow-300/50',
        pillMulti: 'border-yellow-400/70 bg-[#0a1019]/94 text-yellow-100 group-hover:border-yellow-300 group-hover:text-white',
        pillNormal: 'border-yellow-500/50 bg-[#0a1019]/92 text-slate-100 group-hover:border-yellow-300 group-hover:text-white',
        countChip: 'bg-yellow-400/25 text-yellow-200',
      }
    : {
        fill: '#0284c7', // vivid CT blue
        stroke: selected ? '#e0f2fe' : '#7dd3fc',
        halo: '#38bdf8',
        ping: '#38bdf8',
        badgeBg: '#38bdf8',
        pillSelected: 'border-sky-300 bg-[#0d1420]/96 text-sky-200 ring-1 ring-sky-300/50',
        pillMulti: 'border-sky-400/70 bg-[#0a1019]/94 text-sky-100 group-hover:border-sky-300 group-hover:text-white',
        pillNormal: 'border-sky-500/50 bg-[#0a1019]/92 text-slate-100 group-hover:border-sky-300 group-hover:text-white',
        countChip: 'bg-sky-400/25 text-sky-200',
      };

  const downPosRef = useRef<{ x: number; y: number } | null>(null);

  // Smooth zoom compensation: crisp at overview, pinpoint-accurate when zoomed to 300%-600%
  const baseComp = 1 / Math.pow(Math.max(mapScale, 0.5), 0.84);
  const invScale = compact ? baseComp * 0.76 : baseComp;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    downPosRef.current = { x: e.clientX, y: e.clientY };
    if (draggable) {
      // Only hijack pointer from map panning when drag-reposition mode is explicitly enabled
      e.stopPropagation();
      onDragStart(group, e);
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (downPosRef.current) {
      const dx = Math.abs(e.clientX - downPosRef.current.x);
      const dy = Math.abs(e.clientY - downPosRef.current.y);
      if (dx > 6 || dy > 6) {
        return; // was a drag gesture
      }
    }
    onSelect(activeItem);
  };

  const tooltipTitle = isMulti
    ? `同站位共 ${group.items.length} 个道具：${group.items.map((i) => i.title).join(' / ')}`
    : `${activeItem.title}（${sideMeta.label} · ${meta.label}）`;

  return (
    <div
      data-utility-pin={group.id}
      style={{
        left: `${group.x}%`,
        top: `${group.y}%`,
        transform: `translate(-50%, -100%) scale(${invScale})`,
        transformOrigin: '50% 100%',
        zIndex: isDragging ? 60 : selected ? 45 : isMulti ? 24 : 20,
      }}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      className={`group absolute select-none touch-none hover:!z-50 ${
        draggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
      }`}
      title={tooltipTitle}
    >
      {/* Editable Name Pill (shows multi-utility icons + count when grouped) */}
      <div
        className={`absolute whitespace-nowrap transition-all duration-150 ${
          LABEL_POS_CLASS[labelPlacement]
        } ${
          showLabel || selected || isDragging
            ? 'pointer-events-auto opacity-100 translate-y-0'
            : 'pointer-events-none opacity-0 translate-y-1 group-hover:pointer-events-auto group-hover:opacity-100 group-hover:translate-y-0'
        }`}
      >
        <div
          className={`flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11.5px] font-semibold tracking-wide shadow-lg backdrop-blur-md ${
            selected
              ? pinTheme.pillSelected
              : isMulti
                ? pinTheme.pillMulti
                : pinTheme.pillNormal
          }`}
        >
          {isMulti ? (
            <span className="flex items-center gap-0.5">
              {distinctTypes.map((ut) => (
                <span key={ut} style={{ color: UTILITY_META[ut].color }}>
                  <UtilityIcon type={ut} className="h-3 w-3" />
                </span>
              ))}
            </span>
          ) : (
            <span
              className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: sideMeta.color }}
            />
          )}

          <span>{activeItem.title}</span>

          {isMulti && (
            <span
              className={`rounded px-1.5 py-px font-mono text-[10px] font-bold ${pinTheme.countChip}`}
            >
              +{extraCount}
            </span>
          )}

          {!isMulti && activeItem.isSample && !compact && (
            <span className="rounded bg-yellow-400/20 px-1 py-px text-[10px] font-medium text-yellow-200">
              示例
            </span>
          )}
        </div>
      </div>

      {/* Teardrop Map Pin Shape */}
      <div
        className={`relative flex flex-col items-center transition-transform duration-150 ${
          isDragging
            ? 'scale-115 -translate-y-1'
            : selected
              ? 'scale-110'
              : 'group-hover:scale-110'
        }`}
      >
        {selected && (
          <span
            className="pointer-events-none absolute -top-1 h-10 w-10 animate-ping rounded-full opacity-35"
            style={{ backgroundColor: pinTheme.ping }}
          />
        )}

        <div className="relative h-10 w-8 drop-shadow-[0_5px_10px_rgba(0,0,0,0.68)]">
          <svg viewBox="0 0 36 44" className="h-full w-full overflow-visible">
            {/* Subtle stacked double-halo when multiple utilities share this exact standing spot */}
            {isMulti && (
              <circle
                cx="18"
                cy="17"
                r="17"
                fill="none"
                stroke={pinTheme.halo}
                strokeOpacity="0.55"
                strokeWidth="1.6"
                strokeDasharray="3 2.5"
              />
            )}
            <path
              d="M18 2C9.716 2 3 8.716 3 17c0 10.6 15 24.5 15 24.5S33 27.6 33 17C33 8.716 26.284 2 18 2Z"
              fill={pinTheme.fill}
              stroke={pinTheme.stroke}
              strokeWidth={selected ? 2.8 : isMulti ? 2.4 : 2.1}
            />
            <circle cx="18" cy="16.8" r="10.4" fill="#090f18" fillOpacity="0.88" />
          </svg>

          <div
            className="absolute left-1/2 top-[15.2px] -translate-x-1/2 -translate-y-1/2"
            style={{ color: meta.color }}
          >
            <UtilityIcon type={activeItem.utilityType} className="h-[15px] w-[15px]" />
          </div>

          {isMulti ? (
            <span
              className="absolute -right-1.5 -top-1 flex h-4 min-w-[18px] items-center justify-center rounded-full border border-[#070a0f] px-1 font-mono text-[9px] font-black leading-none text-[#070a0f] shadow"
              style={{ backgroundColor: pinTheme.badgeBg }}
              title={`该站位包含 ${group.items.length} 个道具`}
            >
              ×{group.items.length}
            </span>
          ) : (
            <span
              className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#070a0f] text-[8.5px] font-black leading-none text-[#070a0f] shadow"
              style={{ backgroundColor: pinTheme.badgeBg }}
            >
              {activeItem.side === 'T' ? 'T' : 'C'}
            </span>
          )}
        </div>

        <span
          className="mt-[-2px] h-1.5 w-2.5 rounded-full bg-black/60 blur-[1px]"
          aria-hidden="true"
        />
      </div>
    </div>
  );
};
