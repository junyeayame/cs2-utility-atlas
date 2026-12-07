import type { TeamSide, UtilityType } from '../types';

export interface UtilityMeta {
  id: UtilityType;
  label: string;
  shortLabel: string;
  color: string;
  pinBg: string;
  pinBorder: string;
  badgeClass: string;
  glowColor: string;
}

export const UTILITY_META: Record<UtilityType, UtilityMeta> = {
  smoke: {
    id: 'smoke',
    label: '烟雾弹',
    shortLabel: '烟',
    color: '#e2e8f0',
    pinBg: '#334155',
    pinBorder: '#cbd5e1',
    badgeClass: 'bg-slate-700/80 text-slate-100 border-slate-400/50',
    glowColor: 'rgba(203, 213, 225, 0.45)',
  },
  flash: {
    id: 'flash',
    label: '闪光弹',
    shortLabel: '闪',
    color: '#fde047',
    pinBg: '#713f12',
    pinBorder: '#facc15',
    badgeClass: 'bg-yellow-500/20 text-yellow-200 border-yellow-400/50',
    glowColor: 'rgba(250, 204, 21, 0.45)',
  },
  molotov: {
    id: 'molotov',
    label: '燃烧弹',
    shortLabel: '火',
    color: '#fb923c',
    pinBg: '#7c2d12',
    pinBorder: '#f97316',
    badgeClass: 'bg-orange-500/20 text-orange-200 border-orange-400/50',
    glowColor: 'rgba(249, 115, 22, 0.5)',
  },
  he: {
    id: 'he',
    label: '高爆手雷',
    shortLabel: '雷',
    color: '#4ade80',
    pinBg: '#14532d',
    pinBorder: '#4ade80',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
    glowColor: 'rgba(74, 222, 128, 0.45)',
  },
};

export const UTILITY_LIST: UtilityMeta[] = [
  UTILITY_META.smoke,
  UTILITY_META.flash,
  UTILITY_META.molotov,
  UTILITY_META.he,
];

export const SIDE_META: Record<
  TeamSide,
  {
    id: TeamSide;
    label: string;
    fullLabel: string;
    color: string;
    badgeClass: string;
    ringClass: string;
  }
> = {
  T: {
    id: 'T',
    label: 'T 进攻',
    fullLabel: 'T 方（进攻）',
    color: '#facc15',
    badgeClass: 'bg-yellow-400/20 text-yellow-300 border-yellow-400/55',
    ringClass: 'ring-yellow-400',
  },
  CT: {
    id: 'CT',
    label: 'CT 防守',
    fullLabel: 'CT 方（防守）',
    color: '#38bdf8',
    badgeClass: 'bg-sky-400/20 text-sky-300 border-sky-400/55',
    ringClass: 'ring-sky-400',
  },
};

export const PRESET_THROW_TAGS: string[] = [
  '左键',
  '右键',
  '左+右键',
  '跳投',
  'W跳投',
  '蹲投',
  '走投',
  '跑投',
  '静步投',
  '单向/瞬爆',
];
