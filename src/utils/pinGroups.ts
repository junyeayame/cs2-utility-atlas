import type { UtilityLineup } from '../types';

export interface PinGroup {
  id: string;
  x: number;
  y: number;
  items: UtilityLineup[];
}

/**
 * Threshold in map-percentage units (0..100).
 * Official Dust2/Ancient adjacent spawns are >= 1.39% apart, so 0.75% merges
 * exact/near-identical standing spots without ever fusing distinct spawn slots.
 */
export const SAME_SPOT_RADIUS_PCT = 0.75;

/**
 * Groups lineups occupying the same standing spot so pins never stack unreadably.
 */
export function groupLineupsBySpot(
  lineups: UtilityLineup[],
  radiusPct = SAME_SPOT_RADIUS_PCT
): PinGroup[] {
  // Deterministic oldest-first order so primary pin stays stable
  const sorted = [...lineups].sort((a, b) => a.createdAt - b.createdAt);
  const groups: PinGroup[] = [];

  for (const item of sorted) {
    let matched: PinGroup | null = null;
    for (const g of groups) {
      if (Math.hypot(g.x - item.x, g.y - item.y) <= radiusPct) {
        matched = g;
        break;
      }
    }
    if (matched) {
      matched.items.push(item);
    } else {
      groups.push({
        id: item.id,
        x: item.x,
        y: item.y,
        items: [item],
      });
    }
  }

  return groups;
}

/**
 * Finds all sibling lineups on the same map that share the same standing spot.
 */
export function getSameSpotSiblings(
  target: UtilityLineup | null,
  allMapLineups: UtilityLineup[],
  radiusPct = SAME_SPOT_RADIUS_PCT
): UtilityLineup[] {
  if (!target) return [];
  return allMapLineups
    .filter(
      (item) =>
        item.mapId === target.mapId &&
        Math.hypot(item.x - target.x, item.y - target.y) <= radiusPct
    )
    .sort((a, b) => a.createdAt - b.createdAt);
}
