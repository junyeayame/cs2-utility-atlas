import type { TeamSide } from '../types';

export interface AncientSpawnPoint {
  id: string;
  side: TeamSide;
  index: number; // 1..5 left-to-right on radar
  label: string;
  positionHint: string;
  worldX: number;
  worldY: number;
  worldZ: number;
  /** Exact projected percentage on official 1024x1024 CS2 radar (pos_x=-2953, pos_y=2164, scale=5) */
  x: number;
  y: number;
}

const RADAR_POS_X = -2953;
const RADAR_POS_Y = 2164;
const RADAR_SCALE = 5;

function projectAncient(wx: number, wy: number): { x: number; y: number } {
  const px = (wx - RADAR_POS_X) / RADAR_SCALE;
  const py = (RADAR_POS_Y - wy) / RADAR_SCALE;
  return {
    x: Number((px / 10.24).toFixed(2)),
    y: Number((py / 10.24).toFixed(2)),
  };
}

const RAW_ANCIENT_T_SPAWNS = [
  { index: 1, hint: '后排最左（偏A）', wx: -584, wy: -2288, wz: -98.8 },
  { index: 2, hint: '前排偏左（抢中/A）', wx: -520, wy: -2224, wz: -99.26 },
  { index: 3, hint: '后排正中', wx: -456, wy: -2288, wz: -99.26 },
  { index: 4, hint: '前排偏右（抢中/B）', wx: -392, wy: -2224, wz: -99.26 },
  { index: 5, hint: '后排最右（偏B）', wx: -328, wy: -2288, wz: -99.26 },
];

const RAW_ANCIENT_CT_SPAWNS = [
  { index: 1, hint: '左侧前沿（偏A）', wx: -512, wy: 1696, wz: 88.68 },
  { index: 2, hint: '中左后排（偏A）', wx: -448, wy: 1728, wz: 93.24 },
  { index: 3, hint: '正中位（中路/甜甜圈）', wx: -352, wy: 1728, wz: 91.55 },
  { index: 4, hint: '中右后排（偏B）', wx: -256, wy: 1728, wz: 88.83 },
  { index: 5, hint: '右侧前沿（偏B/黑屋）', wx: -192, wy: 1696, wz: 88.63 },
];

export const ANCIENT_T_SPAWNS: AncientSpawnPoint[] = RAW_ANCIENT_T_SPAWNS.map((s) => {
  const { x, y } = projectAncient(s.wx, s.wy);
  return {
    id: `ancient-t-${s.index}`,
    side: 'T',
    index: s.index,
    label: `T${s.index}`,
    positionHint: s.hint,
    worldX: s.wx,
    worldY: s.wy,
    worldZ: s.wz,
    x,
    y,
  };
});

export const ANCIENT_CT_SPAWNS: AncientSpawnPoint[] = RAW_ANCIENT_CT_SPAWNS.map((s) => {
  const { x, y } = projectAncient(s.wx, s.wy);
  return {
    id: `ancient-ct-${s.index}`,
    side: 'CT',
    index: s.index,
    label: `CT${s.index}`,
    positionHint: s.hint,
    worldX: s.wx,
    worldY: s.wy,
    worldZ: s.wz,
    x,
    y,
  };
});

export function formatAncientSetpos(spawn: AncientSpawnPoint): string {
  return `setpos ${spawn.worldX.toFixed(2)} ${spawn.worldY.toFixed(2)} ${spawn.worldZ.toFixed(2)}`;
}
