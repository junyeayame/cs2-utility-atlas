export type UtilityType = 'smoke' | 'flash' | 'molotov' | 'he';
export type TeamSide = 'T' | 'CT';
export type VideoMode = 'none' | 'link' | 'local';
export type VideoPlatform = 'douyin' | 'bilibili' | 'youtube' | 'other';

export interface MediaRef {
  /** Local IndexedDB media blob ID (used for local uploads & offline cache) */
  id?: string;
  /** Static path (e.g. ./samples/...) or Supabase Storage public URL */
  url?: string;
  /** Storage path inside Supabase bucket */
  storagePath?: string;
  fileName?: string;
  mimeType?: string;
  size?: number;
}

export interface MapConfig {
  id: string;
  name: string;
  shortName: string;
  code: string;
  /** Bundled radar image path or remote URL */
  imageUrl?: string;
  /** User-uploaded custom or replacement radar image */
  customImageMedia?: MediaRef;
  isBuiltIn?: boolean;
  sortOrder: number;
  updatedAt: number;
}

export interface UtilityLineup {
  id: string;
  mapId: string;
  title: string;
  utilityType: UtilityType;
  side: TeamSide;
  /** Percentage coordinate on the map image (0..100) */
  x: number;
  y: number;
  throwTags: string[];
  notes: string;
  videoMode: VideoMode;
  videoUrl?: string;
  videoRawInput?: string;
  videoPlatform?: VideoPlatform;
  videoMedia?: MediaRef;
  standingImage?: MediaRef;
  aimImage?: MediaRef;
  isSample?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface SyncConfig {
  enabled: boolean;
  supabaseUrl: string;
  supabaseAnonKey: string;
  spaceId: string;
  autoSync: boolean;
  lastSyncedAt?: number;
}

export interface MediaBlobRecord {
  id: string;
  blob: Blob;
  fileName: string;
  mimeType: string;
  size: number;
  updatedAt: number;
}
