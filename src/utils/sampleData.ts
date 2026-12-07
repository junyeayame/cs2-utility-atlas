import type { MapConfig, UtilityLineup } from '../types';
import { DUST2_XBOX_FAST_SPAWNS, formatSetposCommand } from './dust2Spawns';

export const BUILTIN_MAPS: MapConfig[] = [
  {
    id: 'de_dust2',
    name: '炙热沙城 II（沙二）',
    shortName: '沙二',
    code: 'de_dust2',
    imageUrl: './maps/de_dust2.png',
    isBuiltIn: true,
    sortOrder: 0,
    updatedAt: 1733500000000,
  },
  {
    id: 'de_ancient',
    name: '远古遗迹（遗迹）',
    shortName: '遗迹',
    code: 'de_ancient',
    imageUrl: './maps/de_ancient.png',
    isBuiltIn: true,
    sortOrder: 1,
    updatedAt: 1733500000000,
  },
];

const XBOX_PIN_SHORT_NAMES = [
  'Xbox快烟·右1',
  'Xbox快烟·右2',
  'Xbox快烟·右3',
  'Xbox快烟·右4',
];

export const SAMPLE_LINEUPS: UtilityLineup[] = DUST2_XBOX_FAST_SPAWNS.map(
  (spawn, idx) => ({
    id: `sample-dust2-xbox-r${idx + 1}`,
    mapId: 'de_dust2',
    title: XBOX_PIN_SHORT_NAMES[idx] || `Xbox快烟·T${spawn.index}`,
    utilityType: 'smoke',
    side: 'T',
    x: spawn.x,
    y: spawn.y,
    throwTags: ['左键', '跳投'],
    notes:
      `【官方出生点 T${spawn.index} · ${spawn.xboxSlotName || '右斜坡'}】\n` +
      `开局刷在此身位可直接面向中路快速封 Xbox 烟，掩护队友第一时间抢小道/控中路。\n\n` +
      `🎮 跑图练习传送指令：\n${formatSetposCommand(spawn)}\n\n` +
      `💡 点右上角「编辑」可替换为你自己的实机站位图、瞄点图、本地视频或抖音/B站链接，也可以在地图上直接拖动大头针微调位置。`,
    videoMode: 'link',
    videoUrl: `https://search.bilibili.com/all?keyword=${encodeURIComponent(
      `CS2 沙二 出生点 Xbox 快烟`
    )}`,
    videoRawInput: `https://search.bilibili.com/all?keyword=${encodeURIComponent(
      `CS2 沙二 出生点 Xbox 快烟`
    )}`,
    videoPlatform: 'bilibili',
    standingImage: {
      url: './samples/dust2-xbox-stand.svg',
      fileName: `沙二T${spawn.index}站位示例.svg`,
      mimeType: 'image/svg+xml',
    },
    aimImage: {
      url: './samples/dust2-xbox-aim.svg',
      fileName: `沙二T${spawn.index}瞄点示例.svg`,
      mimeType: 'image/svg+xml',
    },
    isSample: true,
    createdAt: 1733500000000 + idx * 1000,
    updatedAt: 1733500000000 + idx * 1000,
  })
);
