import React from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  MapPinPlus,
  Plus,
  RefreshCw,
  Settings2,
} from 'lucide-react';
import type { MapConfig, SyncConfig } from '../types';
import { isSyncConfigured } from '../services/supabaseSync';

interface HeaderBarProps {
  maps: MapConfig[];
  activeMapId: string;
  lineupCountsByMap: Record<string, number>;
  isAddMode: boolean;
  syncConfig: SyncConfig;
  isSyncing: boolean;
  onSelectMap: (mapId: string) => void;
  onToggleAddMode: () => void;
  onOpenMapManager: () => void;
  onOpenSyncModal: () => void;
  onTriggerQuickSync: () => void;
  onOpenBackupMenu: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  maps,
  activeMapId,
  lineupCountsByMap,
  isAddMode,
  syncConfig,
  isSyncing,
  onSelectMap,
  onToggleAddMode,
  onOpenMapManager,
  onOpenSyncModal,
  onTriggerQuickSync,
  onOpenBackupMenu,
}) => {
  const cloudReady = isSyncConfigured(syncConfig);

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-800/90 bg-[#0a1019]/95 px-3 sm:px-4 backdrop-blur-md">
      {/* Left: Brand + Map Tabs */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-4">
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-orange-600 shadow-glow">
            <span className="font-mono text-xs font-black text-[#070a0f]">CS2</span>
          </div>
          <div className="hidden lg:block leading-tight">
            <h1 className="text-sm font-bold tracking-wide text-slate-100">
              道具战术手账
            </h1>
            <p className="text-[10px] text-slate-400">沙二 · 遗迹随时复习</p>
          </div>
        </div>

        {/* Map Switcher Pills */}
        <nav className="flex items-center gap-1 overflow-x-auto py-1 no-scrollbar">
          {maps.map((m) => {
            const active = m.id === activeMapId;
            const count = lineupCountsByMap[m.id] || 0;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMap(m.id)}
                className={`group flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold transition ${
                  active
                    ? 'border-amber-400/70 bg-amber-500/15 text-amber-200 shadow-[0_0_16px_rgba(245,166,35,0.16)]'
                    : 'border-transparent bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <span>{m.shortName || m.name}</span>
                <span
                  className={`rounded-full px-1.5 py-px font-mono text-[10px] ${
                    active
                      ? 'bg-amber-400/25 text-amber-200'
                      : 'bg-slate-800 text-slate-400 group-hover:text-slate-200'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenMapManager}
            title="新增自定义地图或替换底图"
            className="flex shrink-0 items-center gap-1 rounded-lg border border-dashed border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:border-amber-400/60 hover:bg-slate-800/70 hover:text-amber-200 transition"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">管理/新增地图</span>
          </button>
        </nav>
      </div>

      {/* Right: Primary Add Pin CTA + Cloud Sync + Backup */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onToggleAddMode}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-bold transition shadow-sm ${
            isAddMode
              ? 'bg-amber-400 text-[#070a0f] ring-2 ring-amber-300/60'
              : 'bg-gradient-to-r from-amber-500 to-orange-500 text-[#070a0f] hover:from-amber-400 hover:to-orange-400'
          }`}
        >
          <MapPinPlus className="h-4 w-4 shrink-0" />
          <span className="hidden xs:inline sm:inline">
            {isAddMode ? '点击地图插针...' : '插针添加道具'}
          </span>
          <span className="sm:hidden">{isAddMode ? '取消' : '添加'}</span>
        </button>

        {/* Cloud Sync Pill */}
        <div className="flex items-center rounded-lg border border-slate-700/80 bg-slate-900/80">
          <button
            type="button"
            onClick={onOpenSyncModal}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition hover:text-white"
            title={cloudReady ? 'Supabase 云同步已开启，点击管理配置' : '配置免费云同步，电脑关机也能手机编辑互通'}
          >
            {cloudReady ? (
              <>
                <Cloud className="h-3.5 w-3.5 text-emerald-400" />
                <span className="hidden md:inline text-emerald-300">云同步已开</span>
              </>
            ) : (
              <>
                <CloudOff className="h-3.5 w-3.5 text-slate-400" />
                <span className="hidden md:inline text-slate-300">云同步</span>
              </>
            )}
          </button>
          {cloudReady && (
            <button
              type="button"
              onClick={onTriggerQuickSync}
              disabled={isSyncing}
              className="border-l border-slate-700/80 px-2 py-1.5 text-slate-300 hover:bg-slate-800 hover:text-emerald-300 disabled:opacity-50 transition rounded-r-lg"
              title="立即与云端同步"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin text-emerald-400' : ''}`} />
            </button>
          )}
        </div>

        {/* Backup / Settings */}
        <button
          type="button"
          onClick={onOpenBackupMenu}
          className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-500 hover:bg-slate-800 hover:text-white transition"
          title="导出/导入 ZIP 备份包与存储管理"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">备份</span>
        </button>

        <button
          type="button"
          onClick={onOpenMapManager}
          className="flex sm:hidden h-8 w-8 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/80 text-slate-300"
          title="地图管理"
        >
          <Settings2 className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
