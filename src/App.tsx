import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { MapConfig, MediaRef, SyncConfig, TeamSide, UtilityLineup, UtilityType } from './types';
import { getSameSpotSiblings } from './utils/pinGroups';
import {
  deleteLineupRecord,
  deleteMapRecord,
  getAllLineups,
  getAllMaps,
  getDefaultSyncConfig,
  getMeta,
  initializeDatabase,
  saveLineup,
  saveMap,
  saveSyncConfig,
  setMeta,
} from './services/db';
import {
  deleteLineupInCloud,
  deleteMapInCloud,
  isSyncConfigured,
  pushLineupToCloud,
  pushMapToCloud,
  syncAllWithCloud,
} from './services/supabaseSync';
import { HeaderBar } from './components/HeaderBar';
import { FilterToolbar } from './components/FilterToolbar';
import { TacticalMapCanvas } from './components/TacticalMapCanvas';
import { LineupDetailDrawer } from './components/LineupDetailDrawer';
import { LineupEditorModal } from './components/LineupEditorModal';
import { MapManagerModal } from './components/MapManagerModal';
import { SyncSettingsModal } from './components/SyncSettingsModal';
import { BackupModal } from './components/BackupModal';

export default function App() {
  const [maps, setMaps] = useState<MapConfig[]>([]);
  const [lineups, setLineups] = useState<UtilityLineup[]>([]);
  const [activeMapId, setActiveMapId] = useState<string>('de_dust2');
  const [loading, setLoading] = useState(true);

  // Filters & UI state
  const [sideFilter, setSideFilter] = useState<'ALL' | TeamSide>('ALL');
  const [utilityFilter, setUtilityFilter] = useState<'ALL' | UtilityType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showLabels, setShowLabels] = useState(true);
  const [showSpawnOverlay, setShowSpawnOverlay] = useState(true);
  const [isAddMode, setIsAddMode] = useState(false);

  // Selection & Focus
  const [selectedLineupId, setSelectedLineupId] = useState<string | null>(null);
  const [focusTarget, setFocusTarget] = useState<{
    x: number;
    y: number;
    scale?: number;
    nonce: number;
  } | null>(null);

  // Modals
  const [editorState, setEditorState] = useState<{
    open: boolean;
    lineup?: UtilityLineup | null;
    coords?: {
      x: number;
      y: number;
      suggestedSide?: TeamSide;
      reuseStandingImage?: MediaRef;
      reuseSourceTitle?: string;
    } | null;
  }>({ open: false });
  const [mapManagerOpen, setMapManagerOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [backupModalOpen, setBackupModalOpen] = useState(false);

  // Cloud Sync
  const [syncConfig, setSyncConfig] = useState<SyncConfig>({
    enabled: false,
    supabaseUrl: '',
    supabaseAnonKey: '',
    spaceId: 'my-cs2-lineups',
    autoSync: true,
  });
  const [isSyncing, setIsSyncing] = useState(false);

  // Toast
  const [toast, setToast] = useState<{
    text: string;
    tone: 'info' | 'ok' | 'err';
  } | null>(null);

  const showToast = useCallback((text: string, tone: 'info' | 'ok' | 'err' = 'info') => {
    setToast({ text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const reloadFromDb = useCallback(async () => {
    const [nextMaps, nextLineups] = await Promise.all([getAllMaps(), getAllLineups()]);
    setMaps(nextMaps);
    setLineups(nextLineups);
    setActiveMapId((prev) =>
      nextMaps.some((m) => m.id === prev) ? prev : nextMaps[0]?.id || 'de_dust2'
    );
  }, []);

  // Boot sequence: initialize IndexedDB + optional auto cloud sync
  useEffect(() => {
    let mounted = true;
    async function boot() {
      try {
        const [{ maps: initMaps, lineups: initLineups }, savedMapId, initSync] =
          await Promise.all([
            initializeDatabase(),
            getMeta<string>('activeMapId'),
            getDefaultSyncConfig(),
          ]);

        if (!mounted) return;
        setMaps(initMaps);
        setLineups(initLineups);
        setSyncConfig(initSync);

        if (savedMapId && initMaps.some((m) => m.id === savedMapId)) {
          setActiveMapId(savedMapId);
        } else if (initMaps[0]) {
          setActiveMapId(initMaps[0].id);
        }
        setLoading(false);

        if (isSyncConfigured(initSync) && initSync.autoSync) {
          setIsSyncing(true);
          try {
            const res = await syncAllWithCloud(initSync, 'bidirectional');
            if (!mounted) return;
            const updatedCfg = { ...initSync, lastSyncedAt: Date.now() };
            setSyncConfig(updatedCfg);
            await saveSyncConfig(updatedCfg);
            await reloadFromDb();
            if (res.pulledLineups > 0 || res.pulledMaps > 0) {
              showToast(`已从云端同步最新数据（${res.pulledLineups} 个道具）`, 'ok');
            }
          } catch (err) {
            if (mounted) {
              showToast(
                `启动云同步失败：${err instanceof Error ? err.message : String(err)}`,
                'err'
              );
            }
          } finally {
            if (mounted) setIsSyncing(false);
          }
        }
      } catch (err) {
        if (mounted) {
          setLoading(false);
          showToast(
            `本地数据库初始化异常：${err instanceof Error ? err.message : String(err)}`,
            'err'
          );
        }
      }
    }
    boot();
    return () => {
      mounted = false;
    };
  }, [reloadFromDb, showToast]);

  // Auto-refresh from cloud when returning to the tab (e.g., after adding a lineup on phone)
  useEffect(() => {
    if (!isSyncConfigured(syncConfig) || !syncConfig.autoSync) return;
    let lastCheck = Date.now();
    let active = true;

    const triggerSilentSync = async () => {
      const now = Date.now();
      if (now - lastCheck < 15000 || document.visibilityState === 'hidden') return;
      lastCheck = now;
      try {
        const res = await syncAllWithCloud(syncConfig, 'bidirectional');
        if (!active) return;
        if (res.pulledLineups > 0 || res.pulledMaps > 0) {
          await reloadFromDb();
          showToast(`已自动同步来自其他设备的最新更改`, 'ok');
        }
      } catch {
        // silent background sync
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void triggerSilentSync();
      }
    };
    window.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', triggerSilentSync);
    return () => {
      active = false;
      window.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', triggerSilentSync);
    };
  }, [syncConfig, reloadFromDb, showToast]);

  const activeMap = useMemo(
    () => maps.find((m) => m.id === activeMapId) || maps[0],
    [maps, activeMapId]
  );

  const lineupCountsByMap = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const l of lineups) {
      counts[l.mapId] = (counts[l.mapId] || 0) + 1;
    }
    return counts;
  }, [lineups]);

  const mapLineups = useMemo(
    () => lineups.filter((l) => l.mapId === activeMap?.id),
    [lineups, activeMap?.id]
  );

  const filteredLineups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mapLineups.filter((item) => {
      if (sideFilter !== 'ALL' && item.side !== sideFilter) return false;
      if (utilityFilter !== 'ALL' && item.utilityType !== utilityFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.notes} ${item.throwTags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mapLineups, sideFilter, utilityFilter, searchQuery]);

  const selectedLineup = useMemo(
    () => lineups.find((l) => l.id === selectedLineupId) || null,
    [lineups, selectedLineupId]
  );

  const selectedSpotSiblings = useMemo(
    () => getSameSpotSiblings(selectedLineup, mapLineups),
    [selectedLineup, mapLineups]
  );

  // Handlers
  const handleSelectMap = (mapId: string) => {
    setActiveMapId(mapId);
    setSelectedLineupId(null);
    setIsAddMode(false);
    setMeta('activeMapId', mapId).catch(() => {});
  };

  const handleRequestAddAt = (coords: {
    x: number;
    y: number;
    suggestedSide?: TeamSide;
    reuseStandingImage?: MediaRef;
    reuseSourceTitle?: string;
  }) => {
    setIsAddMode(false);
    setEditorState({ open: true, lineup: null, coords });
  };

  const handleAddAtSameSpot = (source: UtilityLineup) => {
    setIsAddMode(false);
    setEditorState({
      open: true,
      lineup: null,
      coords: {
        x: source.x,
        y: source.y,
        suggestedSide: source.side,
        reuseStandingImage: source.standingImage,
        reuseSourceTitle: source.title,
      },
    });
  };

  const handleSaveLineup = async (lineup: UtilityLineup) => {
    await saveLineup(lineup);
    setLineups((prev) => {
      const exists = prev.some((p) => p.id === lineup.id);
      if (exists) return prev.map((p) => (p.id === lineup.id ? lineup : p));
      return [lineup, ...prev];
    });
    setSelectedLineupId(lineup.id);
    showToast(`已保存道具「${lineup.title}」`, 'ok');

    if (isSyncConfigured(syncConfig) && syncConfig.autoSync) {
      setIsSyncing(true);
      try {
        const synced = await pushLineupToCloud(syncConfig, lineup);
        setLineups((prev) => prev.map((p) => (p.id === synced.id ? synced : p)));
      } catch (err) {
        showToast(
          `本地已保存，但云端同步失败：${err instanceof Error ? err.message : String(err)}`,
          'err'
        );
      } finally {
        setIsSyncing(false);
      }
    }
  };

  const handleMoveLineups = useCallback(
    async (ids: string[], coords: { x: number; y: number }) => {
      const idSet = new Set(ids);
      const targets = lineups.filter((l) => idSet.has(l.id));
      if (targets.length === 0) return;

      const now = Date.now();
      const updatedItems: UtilityLineup[] = targets.map((t) => ({
        ...t,
        x: coords.x,
        y: coords.y,
        updatedAt: now,
      }));
      const updatedMap = new Map(updatedItems.map((u) => [u.id, u]));

      setLineups((prev) => prev.map((p) => updatedMap.get(p.id) || p));
      await Promise.all(updatedItems.map((u) => saveLineup(u)));
      showToast(
        updatedItems.length > 1
          ? `已同步微调该站位 ${updatedItems.length} 个道具位置`
          : `已微调「${updatedItems[0].title}」大头针位置`,
        'info'
      );

      if (isSyncConfigured(syncConfig) && syncConfig.autoSync) {
        try {
          await Promise.all(updatedItems.map((u) => pushLineupToCloud(syncConfig, u)));
        } catch {
          // silent; next manual sync picks it up
        }
      }
    },
    [lineups, showToast, syncConfig]
  );

  const handleDeleteLineup = async (lineup: UtilityLineup) => {
    const remainingSiblings = selectedSpotSiblings.filter((s) => s.id !== lineup.id);
    await deleteLineupRecord(lineup.id);
    setLineups((prev) => prev.filter((p) => p.id !== lineup.id));
    if (selectedLineupId === lineup.id) {
      setSelectedLineupId(remainingSiblings[0]?.id ?? null);
    }
    showToast(`已删除「${lineup.title}」`, 'info');

    if (isSyncConfigured(syncConfig) && syncConfig.autoSync) {
      try {
        await deleteLineupInCloud(syncConfig, lineup.id);
      } catch {
        // ignore
      }
    }
  };

  const handleSaveMap = async (map: MapConfig) => {
    const isNew = !maps.some((m) => m.id === map.id);
    await saveMap(map);
    await reloadFromDb();
    if (isNew) {
      handleSelectMap(map.id);
      showToast(`已添加新地图「${map.shortName}」`, 'ok');
    } else {
      showToast(`已更新地图「${map.shortName}」底图`, 'ok');
    }

    if (isSyncConfigured(syncConfig) && syncConfig.autoSync) {
      setIsSyncing(true);
      try {
        await pushMapToCloud(syncConfig, map);
        await reloadFromDb();
      } catch (err) {
        showToast(
          `地图已本地保存，但云同步失败：${err instanceof Error ? err.message : String(err)}`,
          'err'
        );
      } finally {
        setIsSyncing(false);
      }
    }
  };

  const handleDeleteMap = async (mapId: string) => {
    await deleteMapRecord(mapId);
    await reloadFromDb();
    showToast('已删除自定义地图', 'info');

    if (isSyncConfigured(syncConfig) && syncConfig.autoSync) {
      try {
        await deleteMapInCloud(syncConfig, mapId);
      } catch {
        // ignore
      }
    }
  };

  const handleSaveSyncConfig = async (cfg: SyncConfig) => {
    setSyncConfig(cfg);
    await saveSyncConfig(cfg);
  };

  const handleTriggerQuickSync = async () => {
    if (!isSyncConfigured(syncConfig)) {
      setSyncModalOpen(true);
      return;
    }
    setIsSyncing(true);
    try {
      const res = await syncAllWithCloud(syncConfig, 'bidirectional');
      const updated = { ...syncConfig, lastSyncedAt: Date.now() };
      setSyncConfig(updated);
      await saveSyncConfig(updated);
      await reloadFromDb();
      showToast(
        `云端同步成功（上传 ${res.pushedLineups} / 拉取 ${res.pulledLineups} 个道具）`,
        'ok'
      );
    } catch (err) {
      showToast(
        `同步失败：${err instanceof Error ? err.message : String(err)}`,
        'err'
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handleFocusLineup = (lineup: UtilityLineup) => {
    setSelectedLineupId(lineup.id);
    const inTSpawnZone = lineup.mapId === 'de_dust2' && lineup.y > 84 && lineup.x > 25 && lineup.x < 52;
    setFocusTarget({
      x: lineup.x,
      y: lineup.y,
      scale: inTSpawnZone ? 3.2 : 1.75,
      nonce: Date.now(),
    });
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#070a0f] text-slate-100">
      <HeaderBar
        maps={maps}
        activeMapId={activeMap?.id || ''}
        lineupCountsByMap={lineupCountsByMap}
        isAddMode={isAddMode}
        syncConfig={syncConfig}
        isSyncing={isSyncing}
        onSelectMap={handleSelectMap}
        onToggleAddMode={() => setIsAddMode((v) => !v)}
        onOpenMapManager={() => setMapManagerOpen(true)}
        onOpenSyncModal={() => setSyncModalOpen(true)}
        onTriggerQuickSync={handleTriggerQuickSync}
        onOpenBackupMenu={() => setBackupModalOpen(true)}
      />

      <main className="relative flex-1 overflow-hidden">
        {loading || !activeMap ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            正在加载高清 CS2 战术雷达...
          </div>
        ) : (
          <>
            <FilterToolbar
              hasSpawnOverlay={activeMap.id === 'de_dust2' || activeMap.id === 'de_ancient'}
              spawnOverlayLabel={activeMap.id === 'de_ancient' ? '双方出生点' : 'T出生点'}
              sideFilter={sideFilter}
              utilityFilter={utilityFilter}
              searchQuery={searchQuery}
              showLabels={showLabels}
              showSpawnOverlay={showSpawnOverlay}
              filteredLineups={filteredLineups}
              totalCount={mapLineups.length}
              selectedLineupId={selectedLineupId}
              onSideFilterChange={setSideFilter}
              onUtilityFilterChange={setUtilityFilter}
              onSearchChange={setSearchQuery}
              onToggleShowLabels={() => setShowLabels((v) => !v)}
              onToggleSpawnOverlay={() => setShowSpawnOverlay((v) => !v)}
              onFocusLineup={handleFocusLineup}
            />

            <TacticalMapCanvas
              map={activeMap}
              lineups={filteredLineups}
              selectedLineupId={selectedLineupId}
              focusTarget={focusTarget}
              isAddMode={isAddMode}
              showLabels={showLabels}
              showSpawnOverlay={showSpawnOverlay}
              hasOpenDrawer={Boolean(selectedLineup)}
              onExitAddMode={() => setIsAddMode(false)}
              onSelectLineup={(l) => setSelectedLineupId(l.id)}
              onRequestAddAt={handleRequestAddAt}
              onMoveLineups={handleMoveLineups}
            />

            <LineupDetailDrawer
              lineup={selectedLineup}
              spotSiblings={selectedSpotSiblings}
              onClose={() => setSelectedLineupId(null)}
              onSelectSibling={(l) => setSelectedLineupId(l.id)}
              onAddAtSameSpot={handleAddAtSameSpot}
              onEdit={(l) => setEditorState({ open: true, lineup: l, coords: null })}
              onDelete={handleDeleteLineup}
            />
          </>
        )}

        {/* Floating Toast */}
        {toast && (
          <div className="pointer-events-none fixed bottom-6 left-1/2 z-[90] -translate-x-1/2 px-4">
            <div
              className={`rounded-xl border px-4 py-2 text-xs font-semibold shadow-2xl backdrop-blur-md ${
                toast.tone === 'ok'
                  ? 'border-emerald-500/60 bg-emerald-950/90 text-emerald-200'
                  : toast.tone === 'err'
                    ? 'border-rose-500/60 bg-rose-950/90 text-rose-200'
                    : 'border-slate-700 bg-[#0d1420]/95 text-slate-100'
              }`}
            >
              {toast.text}
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      {activeMap && (
        <LineupEditorModal
          isOpen={editorState.open}
          mapId={activeMap.id}
          mapName={activeMap.name}
          initialLineup={editorState.lineup}
          initialCoords={editorState.coords}
          onClose={() => setEditorState({ open: false })}
          onSave={handleSaveLineup}
        />
      )}

      <MapManagerModal
        isOpen={mapManagerOpen}
        maps={maps}
        lineupCountsByMap={lineupCountsByMap}
        onClose={() => setMapManagerOpen(false)}
        onSaveMap={handleSaveMap}
        onDeleteMap={handleDeleteMap}
      />

      <SyncSettingsModal
        isOpen={syncModalOpen}
        config={syncConfig}
        onClose={() => setSyncModalOpen(false)}
        onSaveConfig={handleSaveSyncConfig}
        onAfterSync={reloadFromDb}
      />

      <BackupModal
        isOpen={backupModalOpen}
        onClose={() => setBackupModalOpen(false)}
        onAfterImport={reloadFromDb}
      />
    </div>
  );
}
