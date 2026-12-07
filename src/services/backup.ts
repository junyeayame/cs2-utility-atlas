import JSZip from 'jszip';
import type { MapConfig, MediaBlobRecord, UtilityLineup } from '../types';
import {
  getAllLineups,
  getAllMaps,
  getAllMediaRecords,
  replaceAllData,
} from './db';

interface BackupManifest {
  version: number;
  app: string;
  exportedAt: number;
  maps: MapConfig[];
  lineups: UtilityLineup[];
  mediaIndex: Array<{
    id: string;
    zipPath: string;
    fileName: string;
    mimeType: string;
    size: number;
    updatedAt: number;
  }>;
}

function guessExtension(mimeType: string, fileName: string): string {
  const fromName = fileName.split('.').pop()?.toLowerCase();
  if (fromName && fromName.length <= 5 && /^[a-z0-9]+$/.test(fromName)) {
    return fromName;
  }
  if (mimeType.includes('png')) return 'png';
  if (mimeType.includes('jpeg') || mimeType.includes('jpg')) return 'jpg';
  if (mimeType.includes('webp')) return 'webp';
  if (mimeType.includes('svg')) return 'svg';
  if (mimeType.includes('mp4')) return 'mp4';
  if (mimeType.includes('webm')) return 'webm';
  if (mimeType.includes('quicktime')) return 'mov';
  return 'bin';
}

export async function exportAtlasBackupZip(): Promise<{
  fileName: string;
  size: number;
  lineupCount: number;
  mediaCount: number;
}> {
  const [maps, lineups, allMedia] = await Promise.all([
    getAllMaps(),
    getAllLineups(),
    getAllMediaRecords(),
  ]);

  // Only include referenced local media so backups stay lean
  const referencedIds = new Set<string>();
  for (const m of maps) {
    if (m.customImageMedia?.id) referencedIds.add(m.customImageMedia.id);
  }
  for (const l of lineups) {
    if (l.standingImage?.id) referencedIds.add(l.standingImage.id);
    if (l.aimImage?.id) referencedIds.add(l.aimImage.id);
    if (l.videoMedia?.id) referencedIds.add(l.videoMedia.id);
  }

  const usedMedia = allMedia.filter((m) => referencedIds.has(m.id));
  const zip = new JSZip();
  const mediaIndex: BackupManifest['mediaIndex'] = [];

  for (const item of usedMedia) {
    const ext = guessExtension(item.mimeType, item.fileName);
    const zipPath = `media/${item.id}.${ext}`;
    zip.file(zipPath, item.blob, { compression: 'STORE' });
    mediaIndex.push({
      id: item.id,
      zipPath,
      fileName: item.fileName,
      mimeType: item.mimeType,
      size: item.size || item.blob.size,
      updatedAt: item.updatedAt,
    });
  }

  const manifest: BackupManifest = {
    version: 1,
    app: 'cs2-utility-atlas',
    exportedAt: Date.now(),
    maps,
    lineups,
    mediaIndex,
  };

  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  const blob = await zip.generateAsync({ type: 'blob' });

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  const fileName = `cs2-道具手账备份-${stamp}.zip`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);

  return {
    fileName,
    size: blob.size,
    lineupCount: lineups.length,
    mediaCount: usedMedia.length,
  };
}

export async function importAtlasBackupZip(
  file: File,
  mode: 'merge' | 'replace' = 'merge'
): Promise<{ maps: number; lineups: number; media: number }> {
  const zip = await JSZip.loadAsync(file);
  const manifestFile = zip.file('manifest.json');
  if (!manifestFile) {
    throw new Error('备份包格式无效：未找到 manifest.json');
  }
  const manifest = JSON.parse(await manifestFile.async('string')) as BackupManifest;
  if (!Array.isArray(manifest.maps) || !Array.isArray(manifest.lineups)) {
    throw new Error('备份包数据结构损坏');
  }

  const mediaRecords: MediaBlobRecord[] = [];
  for (const entry of manifest.mediaIndex || []) {
    const f = zip.file(entry.zipPath);
    if (!f) continue;
    const rawBlob = await f.async('blob');
    const typedBlob = new Blob([rawBlob], { type: entry.mimeType });
    mediaRecords.push({
      id: entry.id,
      blob: typedBlob,
      fileName: entry.fileName,
      mimeType: entry.mimeType,
      size: typedBlob.size,
      updatedAt: entry.updatedAt || Date.now(),
    });
  }

  await replaceAllData(manifest.maps, manifest.lineups, mediaRecords, mode);

  return {
    maps: manifest.maps.length,
    lineups: manifest.lineups.length,
    media: mediaRecords.length,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
