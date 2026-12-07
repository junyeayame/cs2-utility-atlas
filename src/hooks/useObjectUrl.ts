import { useEffect, useState } from 'react';
import type { MediaRef } from '../types';
import { getMediaBlob } from '../services/db';

/**
 * Resolves a MediaRef to a renderable browser URL:
 * 1. Tries local IndexedDB Blob first (fast, offline-capable)
 * 2. Falls back to media.url (bundled sample path or Supabase Storage public URL)
 * 3. Falls back to optional fallbackUrl
 */
export function useMediaUrl(media?: MediaRef, fallbackUrl?: string): string | undefined {
  const [resolvedUrl, setResolvedUrl] = useState<string | undefined>(
    media?.url || fallbackUrl
  );

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    async function load() {
      if (!media) {
        if (active) setResolvedUrl(fallbackUrl);
        return;
      }

      if (media.id) {
        try {
          const rec = await getMediaBlob(media.id);
          if (rec && active) {
            objectUrl = URL.createObjectURL(rec.blob);
            setResolvedUrl(objectUrl);
            return;
          }
        } catch {
          // fallback to remote/static URL below
        }
      }

      if (active) {
        setResolvedUrl(media.url || fallbackUrl);
      }
    }

    load();

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [media?.id, media?.url, fallbackUrl]);

  return resolvedUrl;
}
