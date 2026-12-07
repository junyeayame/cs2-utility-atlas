import type { MapConfig, MediaBlobRecord, MediaRef, SyncConfig, UtilityLineup } from '../types';
import { BUILTIN_MAPS, SAMPLE_LINEUPS } from '../utils/sampleData';

const DB_NAME = 'cs2_utility_atlas_v1';
const DB_VERSION = 1;

const STORES = {
  MAPS: 'maps',
  LINEUPS: 'lineups',
  MEDIA: 'media',
  META: 'meta',
} as const;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.MAPS)) {
        db.createObjectStore(STORES.MAPS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.LINEUPS)) {
        const store = db.createObjectStore(STORES.LINEUPS, { keyPath: 'id' });
        store.createIndex('mapId', 'mapId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.MEDIA)) {
        db.createObjectStore(STORES.MEDIA, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.META)) {
        db.createObjectStore(STORES.META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function txPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function waitTx(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function getMeta<T>(key: string): Promise<T | undefined> {
  const db = await openDB();
  const tx = db.transaction(STORES.META, 'readonly');
  const rec = await txPromise(tx.objectStore(STORES.META).get(key));
  return rec ? (rec.value as T) : undefined;
}

export async function setMeta<T>(key: string, value: T): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORES.META, 'readwrite');
  tx.objectStore(STORES.META).put({ key, value });
  await waitTx(tx);
}

/** Ensures built-in Dust2 / Ancient maps and the preset 4 right-slope Xbox fast-smoke pins exist */
export async function initializeDatabase(): Promise<{
  maps: MapConfig[];
  lineups: UtilityLineup[];
}> {
  const initialized = await getMeta<boolean>('initialized_v1');
  if (!initialized) {
    const db = await openDB();
    const tx = db.transaction([STORES.MAPS, STORES.LINEUPS, STORES.META], 'readwrite');
    for (const m of BUILTIN_MAPS) {
      tx.objectStore(STORES.MAPS).put(m);
    }
    for (const l of SAMPLE_LINEUPS) {
      tx.objectStore(STORES.LINEUPS).put(l);
    }
    tx.objectStore(STORES.META).put({ key: 'initialized_v1', value: true });
    tx.objectStore(STORES.META).put({ key: 'seed_v2_dust2_4xbox', value: true });
    await waitTx(tx);
  } else {
    // Non-destructive upgrade for existing browsers: replace untouched v1 single sample with 4 precise right-slope Xbox fast-smoke pins
    const migratedV2 = await getMeta<boolean>('seed_v2_dust2_4xbox');
    if (!migratedV2) {
      const existing = await getAllLineups();
      const db = await openDB();
      const tx = db.transaction([STORES.LINEUPS, STORES.META], 'readwrite');
      const store = tx.objectStore(STORES.LINEUPS);

      const oldSample = existing.find((l) => l.id === 'sample-dust2-t-xbox-smoke');
      if (oldSample && oldSample.isSample) {
        store.delete(oldSample.id);
      }

      const existingIds = new Set(existing.map((l) => l.id));
      for (const l of SAMPLE_LINEUPS) {
        if (!existingIds.has(l.id)) {
          store.put(l);
        }
      }
      tx.objectStore(STORES.META).put({ key: 'seed_v2_dust2_4xbox', value: true });
      await waitTx(tx);
    }
  }

  const maps = await getAllMaps();
  const lineups = await getAllLineups();

  // Safety fallback if user wiped maps accidentally
  if (maps.length === 0) {
    for (const m of BUILTIN_MAPS) {
      await saveMap(m);
    }
    return { maps: await getAllMaps(), lineups };
  }

  return { maps, lineups };
}

export async function getAllMaps(): Promise<MapConfig[]> {
  const db = await openDB();
  const tx = db.transaction(STORES.MAPS, 'readonly');
  const all = (await txPromise(tx.objectStore(STORES.MAPS).getAll())) as MapConfig[];
  return all.sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function saveMap(map: MapConfig): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORES.MAPS, 'readwrite');
  tx.objectStore(STORES.MAPS).put(map);
  await waitTx(tx);
}

export async function deleteMapRecord(mapId: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction([STORES.MAPS, STORES.LINEUPS], 'readwrite');
  tx.objectStore(STORES.MAPS).delete(mapId);
  const lineupStore = tx.objectStore(STORES.LINEUPS);
  const allLineups = (await txPromise(lineupStore.getAll())) as UtilityLineup[];
  for (const item of allLineups) {
    if (item.mapId === mapId) {
      lineupStore.delete(item.id);
    }
  }
  await waitTx(tx);
}

export async function getAllLineups(): Promise<UtilityLineup[]> {
  const db = await openDB();
  const tx = db.transaction(STORES.LINEUPS, 'readonly');
  const all = (await txPromise(tx.objectStore(STORES.LINEUPS).getAll())) as UtilityLineup[];
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveLineup(lineup: UtilityLineup): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORES.LINEUPS, 'readwrite');
  tx.objectStore(STORES.LINEUPS).put(lineup);
  await waitTx(tx);
}

export async function deleteLineupRecord(id: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORES.LINEUPS, 'readwrite');
  tx.objectStore(STORES.LINEUPS).delete(id);
  await waitTx(tx);
}

export async function saveMediaBlob(file: File | Blob, fileName?: string): Promise<MediaRef> {
  const id = generateId('media');
  const resolvedName =
    fileName || (file instanceof File ? file.name : `upload_${Date.now()}`);
  const mimeType = file.type || 'application/octet-stream';
  const record: MediaBlobRecord = {
    id,
    blob: file,
    fileName: resolvedName,
    mimeType,
    size: file.size,
    updatedAt: Date.now(),
  };
  const db = await openDB();
  const tx = db.transaction(STORES.MEDIA, 'readwrite');
  tx.objectStore(STORES.MEDIA).put(record);
  await waitTx(tx);
  return {
    id,
    fileName: resolvedName,
    mimeType,
    size: file.size,
  };
}

export async function saveMediaRecordRaw(record: MediaBlobRecord): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORES.MEDIA, 'readwrite');
  tx.objectStore(STORES.MEDIA).put(record);
  await waitTx(tx);
}

export async function getMediaBlob(id: string): Promise<MediaBlobRecord | undefined> {
  const db = await openDB();
  const tx = db.transaction(STORES.MEDIA, 'readonly');
  return (await txPromise(tx.objectStore(STORES.MEDIA).get(id))) as MediaBlobRecord | undefined;
}

export async function getAllMediaRecords(): Promise<MediaBlobRecord[]> {
  const db = await openDB();
  const tx = db.transaction(STORES.MEDIA, 'readonly');
  return (await txPromise(tx.objectStore(STORES.MEDIA).getAll())) as MediaBlobRecord[];
}

export async function deleteMediaBlob(id: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORES.MEDIA, 'readwrite');
  tx.objectStore(STORES.MEDIA).delete(id);
  await waitTx(tx);
}

export async function replaceAllData(
  maps: MapConfig[],
  lineups: UtilityLineup[],
  mediaRecords: MediaBlobRecord[],
  mode: 'replace' | 'merge'
): Promise<void> {
  const db = await openDB();
  const tx = db.transaction([STORES.MAPS, STORES.LINEUPS, STORES.MEDIA], 'readwrite');
  if (mode === 'replace') {
    tx.objectStore(STORES.MAPS).clear();
    tx.objectStore(STORES.LINEUPS).clear();
    tx.objectStore(STORES.MEDIA).clear();
  }
  for (const m of maps) tx.objectStore(STORES.MAPS).put(m);
  for (const l of lineups) tx.objectStore(STORES.LINEUPS).put(l);
  for (const med of mediaRecords) tx.objectStore(STORES.MEDIA).put(med);
  await waitTx(tx);
}

export async function getDefaultSyncConfig(): Promise<SyncConfig> {
  const saved = await getMeta<SyncConfig>('syncConfig');
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '';
  const envSpace = (import.meta.env.VITE_SYNC_SPACE_ID as string | undefined) || '';

  if (saved && saved.supabaseUrl?.trim() && saved.supabaseAnonKey?.trim()) {
    return saved;
  }
  return {
    enabled: Boolean(envUrl && envKey && envSpace),
    supabaseUrl: envUrl,
    supabaseAnonKey: envKey,
    spaceId: envSpace || saved?.spaceId || 'my-cs2-lineups',
    autoSync: saved?.autoSync ?? true,
    lastSyncedAt: saved?.lastSyncedAt,
  };
}

export async function saveSyncConfig(config: SyncConfig): Promise<void> {
  await setMeta('syncConfig', config);
}

export async function getStorageSummary(): Promise<{
  usedBytes: number;
  quotaBytes: number;
  mediaCount: number;
}> {
  const media = await getAllMediaRecords();
  const mediaBytes = media.reduce((sum, m) => sum + (m.size || m.blob.size || 0), 0);
  let usedBytes = mediaBytes;
  let quotaBytes = 0;
  if (navigator.storage && navigator.storage.estimate) {
    try {
      const est = await navigator.storage.estimate();
      usedBytes = est.usage ?? mediaBytes;
      quotaBytes = est.quota ?? 0;
    } catch {
      // ignore
    }
  }
  return { usedBytes, quotaBytes, mediaCount: media.length };
}
