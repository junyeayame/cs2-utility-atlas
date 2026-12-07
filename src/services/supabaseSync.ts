import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { MapConfig, MediaRef, SyncConfig, UtilityLineup } from '../types';
import {
  deleteLineupRecord,
  deleteMapRecord,
  getAllLineups,
  getAllMaps,
  getMediaBlob,
  saveLineup,
  saveMap,
} from './db';

const MAPS_TABLE = 'cs2_atlas_maps';
const LINEUPS_TABLE = 'cs2_atlas_lineups';
const MEDIA_BUCKET = 'cs2-atlas-media';

export const SUPABASE_SETUP_SQL = `-- 在 Supabase 控制台左侧 SQL Editor 中新建查询并运行以下脚本即可完成云端初始化
-- 1. 创建地图配置表与道具点位表
create table if not exists public.cs2_atlas_maps (
  space_id text not null,
  id text not null,
  payload jsonb not null,
  updated_at bigint not null,
  deleted boolean not null default false,
  primary key (space_id, id)
);

create table if not exists public.cs2_atlas_lineups (
  space_id text not null,
  id text not null,
  payload jsonb not null,
  updated_at bigint not null,
  deleted boolean not null default false,
  primary key (space_id, id)
);

-- 2. 开启 RLS 并配置个人空间读写权限（通过你设置的私密 space_id 隔离数据）
alter table public.cs2_atlas_maps enable row level security;
alter table public.cs2_atlas_lineups enable row level security;

drop policy if exists "cs2_maps_all" on public.cs2_atlas_maps;
create policy "cs2_maps_all" on public.cs2_atlas_maps
  for all using (true) with check (true);

drop policy if exists "cs2_lineups_all" on public.cs2_atlas_lineups;
create policy "cs2_lineups_all" on public.cs2_atlas_lineups
  for all using (true) with check (true);

-- 3. 创建公开媒体存储桶（用于存瞄点图、站位图、自定义底图与本地上传视频）
insert into storage.buckets (id, name, public)
values ('cs2-atlas-media', 'cs2-atlas-media', true)
on conflict (id) do update set public = true;

drop policy if exists "cs2_media_read" on storage.objects;
create policy "cs2_media_read" on storage.objects
  for select using (bucket_id = 'cs2-atlas-media');

drop policy if exists "cs2_media_write" on storage.objects;
create policy "cs2_media_write" on storage.objects
  for insert with check (bucket_id = 'cs2-atlas-media');

drop policy if exists "cs2_media_update" on storage.objects;
create policy "cs2_media_update" on storage.objects
  for update using (bucket_id = 'cs2-atlas-media');

drop policy if exists "cs2_media_delete" on storage.objects;
create policy "cs2_media_delete" on storage.objects
  for delete using (bucket_id = 'cs2-atlas-media');
`;

let cachedClient: { key: string; client: SupabaseClient } | null = null;

function getClient(config: SyncConfig): SupabaseClient {
  const url = config.supabaseUrl.trim();
  const anonKey = config.supabaseAnonKey.trim();
  const cacheKey = `${url}::${anonKey}`;
  if (cachedClient && cachedClient.key === cacheKey) {
    return cachedClient.client;
  }
  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  cachedClient = { key: cacheKey, client };
  return client;
}

export function isSyncConfigured(config: SyncConfig | null | undefined): boolean {
  return Boolean(
    config &&
      config.enabled &&
      config.supabaseUrl.trim().startsWith('http') &&
      config.supabaseAnonKey.trim().length > 10 &&
      config.spaceId.trim().length > 0
  );
}

function sanitizeSegment(input: string): string {
  return input.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'default';
}

function extensionFromRef(ref: MediaRef): string {
  const ext = ref.fileName?.split('.').pop()?.toLowerCase();
  if (ext && /^[a-z0-9]{1,5}$/.test(ext)) return ext;
  if (ref.mimeType?.includes('mp4')) return 'mp4';
  if (ref.mimeType?.includes('webm')) return 'webm';
  if (ref.mimeType?.includes('png')) return 'png';
  if (ref.mimeType?.includes('jpeg') || ref.mimeType?.includes('jpg')) return 'jpg';
  if (ref.mimeType?.includes('webp')) return 'webp';
  return 'bin';
}

async function uploadMediaIfNeeded(
  client: SupabaseClient,
  spaceId: string,
  ref?: MediaRef
): Promise<MediaRef | undefined> {
  if (!ref) return undefined;
  // Already synced to cloud or static preset without local blob ID
  if (ref.storagePath && ref.url) return ref;
  if (!ref.id) return ref;

  const localRecord = await getMediaBlob(ref.id);
  if (!localRecord) return ref;

  const safeSpace = sanitizeSegment(spaceId);
  const ext = extensionFromRef(ref);
  const storagePath = `${safeSpace}/${ref.id}.${ext}`;

  const { error } = await client.storage
    .from(MEDIA_BUCKET)
    .upload(storagePath, localRecord.blob, {
      contentType: localRecord.mimeType || 'application/octet-stream',
      upsert: true,
    });

  if (error) {
    throw new Error(`上传媒体文件失败 (${ref.fileName || ref.id}): ${error.message}`);
  }

  const { data } = client.storage.from(MEDIA_BUCKET).getPublicUrl(storagePath);
  return {
    ...ref,
    storagePath,
    url: data.publicUrl,
  };
}

export async function testSupabaseConnection(config: SyncConfig): Promise<{
  ok: boolean;
  message: string;
}> {
  if (!config.supabaseUrl.trim() || !config.supabaseAnonKey.trim()) {
    return { ok: false, message: '请先填写 Supabase Project URL 和 Anon/Publishable Key' };
  }
  if (!config.spaceId.trim()) {
    return { ok: false, message: '请填写你的个人空间口令（例如自己的游戏ID+密码短语）' };
  }
  try {
    const client = getClient(config);
    const { error: mapErr } = await client
      .from(MAPS_TABLE)
      .select('id')
      .eq('space_id', config.spaceId.trim())
      .limit(1);
    if (mapErr) {
      return {
        ok: false,
        message: `数据表未就绪：${mapErr.message}（请先在 Supabase SQL Editor 运行下方初始化脚本）`,
      };
    }

    const { error: lineupErr } = await client
      .from(LINEUPS_TABLE)
      .select('id')
      .eq('space_id', config.spaceId.trim())
      .limit(1);
    if (lineupErr) {
      return { ok: false, message: `道具表读取失败：${lineupErr.message}` };
    }

    const { error: storageErr } = await client.storage
      .from(MEDIA_BUCKET)
      .list(sanitizeSegment(config.spaceId.trim()), { limit: 1 });
    if (storageErr) {
      return {
        ok: false,
        message: `云存储桶 (${MEDIA_BUCKET}) 检查失败：${storageErr.message}`,
      };
    }

    return { ok: true, message: '连接成功！数据库与图片/视频云存储桶均已就绪。' };
  } catch (err) {
    return {
      ok: false,
      message: `无法连接 Supabase：${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export async function pushLineupToCloud(
  config: SyncConfig,
  lineup: UtilityLineup
): Promise<UtilityLineup> {
  if (!isSyncConfigured(config)) return lineup;
  const client = getClient(config);
  const spaceId = config.spaceId.trim();

  const [standingImage, aimImage, videoMedia] = await Promise.all([
    uploadMediaIfNeeded(client, spaceId, lineup.standingImage),
    uploadMediaIfNeeded(client, spaceId, lineup.aimImage),
    lineup.videoMode === 'local'
      ? uploadMediaIfNeeded(client, spaceId, lineup.videoMedia)
      : Promise.resolve(lineup.videoMedia),
  ]);

  const syncedLineup: UtilityLineup = {
    ...lineup,
    standingImage,
    aimImage,
    videoMedia,
  };

  const { error } = await client.from(LINEUPS_TABLE).upsert({
    space_id: spaceId,
    id: syncedLineup.id,
    payload: syncedLineup,
    updated_at: syncedLineup.updatedAt,
    deleted: false,
  });

  if (error) throw new Error(`同步道具失败：${error.message}`);
  await saveLineup(syncedLineup);
  return syncedLineup;
}

export async function deleteLineupInCloud(config: SyncConfig, id: string): Promise<void> {
  if (!isSyncConfigured(config)) return;
  const client = getClient(config);
  const { error } = await client.from(LINEUPS_TABLE).upsert({
    space_id: config.spaceId.trim(),
    id,
    payload: { id },
    updated_at: Date.now(),
    deleted: true,
  });
  if (error) throw new Error(`云端删除同步失败：${error.message}`);
}

export async function pushMapToCloud(
  config: SyncConfig,
  map: MapConfig
): Promise<MapConfig> {
  if (!isSyncConfigured(config)) return map;
  const client = getClient(config);
  const spaceId = config.spaceId.trim();

  const customImageMedia = await uploadMediaIfNeeded(
    client,
    spaceId,
    map.customImageMedia
  );
  const syncedMap: MapConfig = { ...map, customImageMedia };

  const { error } = await client.from(MAPS_TABLE).upsert({
    space_id: spaceId,
    id: syncedMap.id,
    payload: syncedMap,
    updated_at: syncedMap.updatedAt,
    deleted: false,
  });

  if (error) throw new Error(`同步地图失败：${error.message}`);
  await saveMap(syncedMap);
  return syncedMap;
}

export async function deleteMapInCloud(config: SyncConfig, id: string): Promise<void> {
  if (!isSyncConfigured(config)) return;
  const client = getClient(config);
  const { error } = await client.from(MAPS_TABLE).upsert({
    space_id: config.spaceId.trim(),
    id,
    payload: { id },
    updated_at: Date.now(),
    deleted: true,
  });
  if (error) throw new Error(`云端删除地图失败：${error.message}`);
}

export interface SyncResult {
  pulledMaps: number;
  pushedMaps: number;
  pulledLineups: number;
  pushedLineups: number;
}

export async function syncAllWithCloud(
  config: SyncConfig,
  mode: 'bidirectional' | 'push' | 'pull' = 'bidirectional'
): Promise<SyncResult> {
  if (!isSyncConfigured(config)) {
    throw new Error('云同步尚未开启或配置不完整');
  }
  const client = getClient(config);
  const spaceId = config.spaceId.trim();
  const result: SyncResult = {
    pulledMaps: 0,
    pushedMaps: 0,
    pulledLineups: 0,
    pushedLineups: 0,
  };

  // --- 1. Sync Maps ---
  const localMaps = await getAllMaps();
  const { data: remoteMapRows, error: mapFetchErr } = await client
    .from(MAPS_TABLE)
    .select('*')
    .eq('space_id', spaceId);
  if (mapFetchErr) throw new Error(`拉取云端地图失败：${mapFetchErr.message}`);

  const remoteMapById = new Map<string, { payload: MapConfig; updated_at: number; deleted: boolean }>();
  for (const row of remoteMapRows || []) {
    remoteMapById.set(row.id, row);
  }
  const localMapById = new Map(localMaps.map((m) => [m.id, m]));

  if (mode !== 'pull') {
    for (const local of localMaps) {
      const remote = remoteMapById.get(local.id);
      if (mode === 'push' || !remote || local.updatedAt > remote.updated_at) {
        await pushMapToCloud(config, local);
        result.pushedMaps++;
      }
    }
  }

  if (mode !== 'push') {
    for (const [id, remote] of remoteMapById.entries()) {
      const local = localMapById.get(id);
      if (remote.deleted) {
        if (local && remote.updated_at >= local.updatedAt && !local.isBuiltIn) {
          await deleteMapRecord(id);
          result.pulledMaps++;
        }
        continue;
      }
      if (mode === 'pull' || !local || remote.updated_at > local.updatedAt) {
        await saveMap(remote.payload);
        result.pulledMaps++;
      }
    }
  }

  // --- 2. Sync Lineups ---
  const localLineups = await getAllLineups();
  const { data: remoteLineupRows, error: lineupFetchErr } = await client
    .from(LINEUPS_TABLE)
    .select('*')
    .eq('space_id', spaceId);
  if (lineupFetchErr) throw new Error(`拉取云端道具失败：${lineupFetchErr.message}`);

  const remoteLineupById = new Map<
    string,
    { payload: UtilityLineup; updated_at: number; deleted: boolean }
  >();
  for (const row of remoteLineupRows || []) {
    remoteLineupById.set(row.id, row);
  }
  const localLineupById = new Map(localLineups.map((l) => [l.id, l]));

  if (mode !== 'pull') {
    for (const local of localLineups) {
      const remote = remoteLineupById.get(local.id);
      if (mode === 'push' || !remote || local.updatedAt > remote.updated_at) {
        await pushLineupToCloud(config, local);
        result.pushedLineups++;
      }
    }
  }

  if (mode !== 'push') {
    for (const [id, remote] of remoteLineupById.entries()) {
      const local = localLineupById.get(id);
      if (remote.deleted) {
        if (local && remote.updated_at >= local.updatedAt) {
          await deleteLineupRecord(id);
          result.pulledLineups++;
        }
        continue;
      }
      if (mode === 'pull' || !local || remote.updated_at > local.updatedAt) {
        await saveLineup(remote.payload);
        result.pulledLineups++;
      }
    }
  }

  return result;
}
