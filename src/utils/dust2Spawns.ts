export type Dust2SpawnGroup = 'left' | 'mid' | 'right';

export interface Dust2SpawnPoint {
  index: number; // 1..15 left to right
  label: string;
  group: Dust2SpawnGroup;
  groupLabel: string;
  /** Official Valve CS2 world coordinates (de_dust2) */
  worldX: number;
  worldY: number;
  worldZ: number;
  /** Exact projected percentage on official 1024x1024 CS2 radar (pos_x=-2476, pos_y=3239, scale=4.4) */
  x: number;
  y: number;
  isXboxFastSpot?: boolean;
  xboxSlotName?: string;
}

const RADAR_POS_X = -2476;
const RADAR_POS_Y = 3239;
const RADAR_SCALE = 4.4;

function projectDust2(wx: number, wy: number): { x: number; y: number } {
  const px = (wx - RADAR_POS_X) / RADAR_SCALE;
  const py = (RADAR_POS_Y - wy) / RADAR_SCALE;
  return {
    x: Number((px / 10.24).toFixed(2)),
    y: Number((py / 10.24).toFixed(2)),
  };
}

const RAW_SPAWNS: Array<{
  index: number;
  group: Dust2SpawnGroup;
  groupLabel: string;
  wx: number;
  wy: number;
  wz: number;
  isXboxFastSpot?: boolean;
  xboxSlotName?: string;
}> = [
  // 左高台组（5 点，偏 B 通）
  { index: 1, group: 'left', groupLabel: '左高台', wx: -1181, wy: -754, wz: 120.18 },
  { index: 2, group: 'left', groupLabel: '左高台', wx: -1141, wy: -808, wz: 116.69 },
  { index: 3, group: 'left', groupLabel: '左高台', wx: -1076, wy: -843, wz: 116.79 },
  { index: 4, group: 'left', groupLabel: '左高台', wx: -1015, wy: -808, wz: 116.08 },
  { index: 5, group: 'left', groupLabel: '左高台', wx: -980, wy: -754, wz: 120.18 },

  // 中高台组（5 点，T 家正中）
  { index: 6, group: 'mid', groupLabel: '中高台', wx: -857.51, wy: -738.36, wz: 122.09 },
  { index: 7, group: 'mid', groupLabel: '中高台', wx: -822.37, wy: -795.64, wz: 117.26 },
  { index: 8, group: 'mid', groupLabel: '中高台', wx: -760.66, wy: -836.17, wz: 117.07 },
  { index: 9, group: 'mid', groupLabel: '中高台', wx: -696.84, wy: -806.62, wz: 116.71 },
  { index: 10, group: 'mid', groupLabel: '中高台', wx: -657.27, wy: -755.88, wz: 119.88 },

  // 右斜坡组（5 点，靠中门/A大斜坡）
  {
    index: 11,
    group: 'right',
    groupLabel: '右斜坡',
    wx: -533,
    wy: -754,
    wz: 113.85,
    isXboxFastSpot: true,
    xboxSlotName: '斜坡1号位（靠中路前沿）',
  },
  {
    index: 12,
    group: 'right',
    groupLabel: '右斜坡',
    wx: -493,
    wy: -808,
    wz: 108.56,
    isXboxFastSpot: true,
    xboxSlotName: '斜坡2号位（中左斜坡）',
  },
  {
    index: 13,
    group: 'right',
    groupLabel: '右斜坡',
    wx: -428,
    wy: -843,
    wz: 95.3,
  },
  {
    index: 14,
    group: 'right',
    groupLabel: '右斜坡',
    wx: -367,
    wy: -808,
    wz: 83.74,
    isXboxFastSpot: true,
    xboxSlotName: '斜坡3号位（中右斜坡）',
  },
  {
    index: 15,
    group: 'right',
    groupLabel: '右斜坡',
    wx: -332,
    wy: -754,
    wz: 78.88,
    isXboxFastSpot: true,
    xboxSlotName: '斜坡4号位（最右前沿）',
  },
];

export const DUST2_T_SPAWNS: Dust2SpawnPoint[] = RAW_SPAWNS.map((s) => {
  const { x, y } = projectDust2(s.wx, s.wy);
  return {
    index: s.index,
    label: `T${s.index}`,
    group: s.group,
    groupLabel: s.groupLabel,
    worldX: s.wx,
    worldY: s.wy,
    worldZ: s.wz,
    x,
    y,
    isXboxFastSpot: s.isXboxFastSpot,
    xboxSlotName: s.xboxSlotName,
  };
});

export const DUST2_XBOX_FAST_SPAWNS: Dust2SpawnPoint[] = DUST2_T_SPAWNS.filter(
  (s) => s.isXboxFastSpot
);

export function formatSetposCommand(spawn: Dust2SpawnPoint): string {
  return `setpos_exact ${spawn.worldX.toFixed(2)} ${spawn.worldY.toFixed(2)} ${spawn.worldZ.toFixed(2)}`;
}
