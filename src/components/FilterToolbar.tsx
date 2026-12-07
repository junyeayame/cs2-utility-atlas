import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crosshair,
  Eye,
  EyeOff,
  List,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { TeamSide, UtilityLineup, UtilityType } from '../types';
import { SIDE_META, UTILITY_LIST, UTILITY_META } from '../utils/throwTags';
import { UtilityIcon } from './Icons';

interface FilterToolbarProps {
  hasSpawnOverlay: boolean;
  spawnOverlayLabel?: string;
  sideFilter: 'ALL' | TeamSide;
  utilityFilter: 'ALL' | UtilityType;
  searchQuery: string;
  showLabels: boolean;
  showSpawnOverlay: boolean;
  filteredLineups: UtilityLineup[];
  totalCount: number;
  selectedLineupId: string | null;
  onSideFilterChange: (val: 'ALL' | TeamSide) => void;
  onUtilityFilterChange: (val: 'ALL' | UtilityType) => void;
  onSearchChange: (val: string) => void;
  onToggleShowLabels: () => void;
  onToggleSpawnOverlay: () => void;
  onFocusLineup: (lineup: UtilityLineup) => void;
}

export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  hasSpawnOverlay,
  spawnOverlayLabel = '出生点',
  sideFilter,
  utilityFilter,
  searchQuery,
  showLabels,
  showSpawnOverlay,
  filteredLineups,
  totalCount,
  selectedLineupId,
  onSideFilterChange,
  onUtilityFilterChange,
  onSearchChange,
  onToggleShowLabels,
  onToggleSpawnOverlay,
  onFocusLineup,
}) => {
  const [listExpanded, setListExpanded] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const hasActiveFilter =
    sideFilter !== 'ALL' || utilityFilter !== 'ALL' || searchQuery.trim().length > 0;

  return (
    <aside className="pointer-events-none absolute left-3 top-3 z-20 flex w-[calc(100%-24px)] max-w-[300px] flex-col gap-2">
      {/* Mobile Compact Toggle Bar so the radar map stays completely unobstructed on phones */}
      <div className="pointer-events-auto flex items-center gap-1.5 md:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold shadow-lg backdrop-blur-md transition ${
            mobileOpen || hasActiveFilter
              ? 'border-amber-400/70 bg-[#0b111b]/95 text-amber-200'
              : 'border-slate-700/85 bg-[#0b111b]/90 text-slate-200'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
          <span>筛选 / 列表 ({filteredLineups.length})</span>
          {mobileOpen ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        {hasSpawnOverlay && (
          <button
            type="button"
            onClick={onToggleSpawnOverlay}
            className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold shadow-lg backdrop-blur-md transition ${
              showSpawnOverlay
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                : 'border-slate-700/85 bg-[#0b111b]/90 text-slate-400'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" />
            <span>{spawnOverlayLabel}</span>
          </button>
        )}
      </div>

      {/* Compact Filter Card (always shown on desktop >= md, collapsible on mobile) */}
      <div
        className={`pointer-events-auto rounded-2xl border border-slate-800/90 bg-[#0b111b]/92 p-2.5 shadow-2xl backdrop-blur-md ${
          mobileOpen ? 'block' : 'hidden md:block'
        }`}
      >
        {/* Search Input */}
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="搜索道具名称、标签或备注..."
            className="w-full rounded-lg border border-slate-700/80 bg-[#070b11] py-1.5 pl-8 pr-7 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400/70 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Team Side Toggle */}
        <div className="mb-2 grid grid-cols-3 gap-1 rounded-lg bg-[#070b11] p-1">
          {(['ALL', 'T', 'CT'] as const).map((side) => {
            const active = sideFilter === side;
            return (
              <button
                key={side}
                type="button"
                onClick={() => onSideFilterChange(side)}
                className={`rounded-md py-1 text-xs font-semibold transition ${
                  active
                    ? side === 'T'
                      ? 'bg-amber-500/25 text-amber-300 ring-1 ring-amber-400/50'
                      : side === 'CT'
                        ? 'bg-sky-500/25 text-sky-300 ring-1 ring-sky-400/50'
                        : 'bg-slate-700/80 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {side === 'ALL' ? '全部阵营' : side === 'T' ? 'T 进攻' : 'CT 防守'}
              </button>
            );
          })}
        </div>

        {/* Utility Type Filter */}
        <div className="grid grid-cols-5 gap-1">
          <button
            type="button"
            onClick={() => onUtilityFilterChange('ALL')}
            className={`flex flex-col items-center justify-center rounded-lg border py-1.5 text-[11px] font-semibold transition ${
              utilityFilter === 'ALL'
                ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                : 'border-slate-800 bg-[#070b11]/80 text-slate-400 hover:border-slate-700 hover:text-slate-200'
            }`}
          >
            <span>全部</span>
          </button>

          {UTILITY_LIST.map((u) => {
            const active = utilityFilter === u.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => onUtilityFilterChange(active ? 'ALL' : u.id)}
                title={u.label}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-lg border py-1.5 text-[10px] font-semibold transition ${
                  active
                    ? 'border-amber-400/70 bg-slate-800 text-white shadow'
                    : 'border-slate-800 bg-[#070b11]/80 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span style={{ color: u.color }}>
                  <UtilityIcon type={u.id} className="h-3.5 w-3.5" />
                </span>
                <span>{u.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Footer Strip: Labels Toggle + Spawn Overlay Toggle + List Toggle */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-1 border-t border-slate-800/80 pt-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleShowLabels}
              className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-slate-300 hover:bg-slate-800 transition"
              title="切换大头针名称标签显隐"
            >
              {showLabels ? (
                <>
                  <Eye className="h-3.5 w-3.5 text-amber-400" />
                  <span>名称</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                  <span>悬停</span>
                </>
              )}
            </button>

            {hasSpawnOverlay && (
              <button
                type="button"
                onClick={onToggleSpawnOverlay}
                className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] transition ${
                  showSpawnOverlay
                    ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/35'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
                title="开关官方精确出生点参考层"
              >
                <Crosshair className="h-3 w-3" />
                <span>{spawnOverlayLabel}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setListExpanded((v) => !v)}
            className="flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-300 hover:bg-slate-800 transition"
          >
            <List className="h-3.5 w-3.5 text-amber-400" />
            <span>
              列表 ({filteredLineups.length}/{totalCount})
            </span>
            {listExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Lineup Quick-Jump List */}
      {listExpanded && (
        <div
          className={`pointer-events-auto max-h-[45vh] overflow-y-auto rounded-2xl border border-slate-800/90 bg-[#0b111b]/95 p-1.5 shadow-2xl backdrop-blur-md ${
            mobileOpen ? 'block' : 'hidden md:block'
          }`}
        >
          {filteredLineups.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              当前筛选下还没有道具点位
              <br />
              点击右上角「插针添加道具」开始记录吧
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {filteredLineups.map((item) => {
                const uMeta = UTILITY_META[item.utilityType];
                const sMeta = SIDE_META[item.side];
                const selected = item.id === selectedLineupId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onFocusLineup(item)}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                      selected
                        ? 'border-amber-400/70 bg-amber-500/15'
                        : 'border-transparent bg-slate-900/60 hover:border-slate-700 hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#070b11]"
                        style={{ color: uMeta.color }}
                      >
                        <UtilityIcon type={item.utilityType} className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-100">
                          {item.title}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                          <span style={{ color: sMeta.color }} className="font-bold">
                            {item.side}
                          </span>
                          <span>·</span>
                          <span className="truncate">
                            {item.throwTags.length > 0
                              ? item.throwTags.join(' + ')
                              : uMeta.label}
                          </span>
                        </div>
                      </div>
                    </div>
                    {item.videoMode !== 'none' && (
                      <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                        {item.videoMode === 'local' ? '视频' : '外链'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
