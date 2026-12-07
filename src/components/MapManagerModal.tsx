import React, { useRef, useState } from 'react';
import { ImagePlus, Map as MapIcon, Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import type { MapConfig, MediaRef } from '../types';
import { generateId, saveMediaBlob } from '../services/db';
import { useMediaUrl } from '../hooks/useObjectUrl';

interface MapManagerModalProps {
  isOpen: boolean;
  maps: MapConfig[];
  lineupCountsByMap: Record<string, number>;
  onClose: () => void;
  onSaveMap: (map: MapConfig) => Promise<void>;
  onDeleteMap: (mapId: string) => Promise<void>;
}

const CS2_MAP_PRESETS = [
  { shortName: '荒漠迷城', name: '荒漠迷城（Mirage）', code: 'de_mirage' },
  { shortName: '炼狱小镇', name: '炼狱小镇（Inferno）', code: 'de_inferno' },
  { shortName: '核子危机', name: '核子危机（Nuke）', code: 'de_nuke' },
  { shortName: '阿努比斯', name: '阿努比斯（Anubis）', code: 'de_anubis' },
  { shortName: '死亡游乐园', name: '死亡游乐园（Overpass）', code: 'de_overpass' },
  { shortName: '列车停放站', name: '列车停放站（Train）', code: 'de_train' },
];

const MapRowItem: React.FC<{
  map: MapConfig;
  count: number;
  onReplaceImage: (map: MapConfig, file: File) => void;
  onResetDefaultImage: (map: MapConfig) => void;
  onDelete: (mapId: string) => void;
}> = ({ map, count, onReplaceImage, onResetDefaultImage, onDelete }) => {
  const thumbUrl = useMediaUrl(map.customImageMedia, map.imageUrl);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#070b11] p-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-950 p-1">
          {thumbUrl ? (
            <img src={thumbUrl} alt={map.name} className="h-full w-full object-contain" />
          ) : (
            <MapIcon className="h-full w-full text-slate-600 p-2" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-bold text-slate-100">{map.name}</span>
            {map.isBuiltIn && (
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                内置
              </span>
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-slate-500">
            <span>{map.code}</span>
            <span>·</span>
            <span>{count} 个道具点位</span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onReplaceImage(map, f);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-400/60 hover:text-amber-200 transition"
        >
          <ImagePlus className="h-3.5 w-3.5" />
          <span>换底图</span>
        </button>

        {map.isBuiltIn && map.customImageMedia && (
          <button
            type="button"
            onClick={() => onResetDefaultImage(map)}
            title="恢复内置高清 CS2 官方雷达图"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-amber-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}

        {!map.isBuiltIn &&
          (!confirmDel ? (
            <button
              type="button"
              onClick={() => setConfirmDel(true)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-400 hover:border-rose-500 hover:text-rose-400"
              title="删除自定义地图"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onDelete(map.id)}
              className="rounded-lg border border-rose-500 bg-rose-950 px-2.5 py-1.5 text-xs font-bold text-rose-200"
            >
              确认删除
            </button>
          ))}
      </div>
    </div>
  );
};

export const MapManagerModal: React.FC<MapManagerModalProps> = ({
  isOpen,
  maps,
  lineupCountsByMap,
  onClose,
  onSaveMap,
  onDeleteMap,
}) => {
  const [shortName, setShortName] = useState('');
  const [fullName, setFullName] = useState('');
  const [code, setCode] = useState('');
  const [newMapMedia, setNewMapMedia] = useState<MediaRef | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const newMapPreview = useMediaUrl(newMapMedia);
  const uploadRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleReplaceImage = async (map: MapConfig, file: File) => {
    try {
      const ref = await saveMediaBlob(file, file.name);
      await onSaveMap({
        ...map,
        customImageMedia: ref,
        updatedAt: Date.now(),
      });
    } catch (err) {
      setError(`更换底图失败：${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleResetDefaultImage = async (map: MapConfig) => {
    await onSaveMap({
      ...map,
      customImageMedia: undefined,
      updatedAt: Date.now(),
    });
  };

  const handleSelectNewMapFile = async (file: File) => {
    setError(null);
    const ref = await saveMediaBlob(file, file.name);
    setNewMapMedia(ref);
  };

  const handleAddCustomMap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shortName.trim()) {
      setError('请填写地图简称（例如：荒漠迷城）');
      return;
    }
    if (!newMapMedia) {
      setError('请上传一张高清雷达底图（PNG / JPG / WebP）');
      return;
    }

    setSubmitting(true);
    try {
      const map: MapConfig = {
        id: generateId('map'),
        shortName: shortName.trim(),
        name: fullName.trim() || shortName.trim(),
        code: code.trim() || 'custom_map',
        customImageMedia: newMapMedia,
        isBuiltIn: false,
        sortOrder: maps.length,
        updatedAt: Date.now(),
      };
      await onSaveMap(map);
      setShortName('');
      setFullName('');
      setCode('');
      setNewMapMedia(undefined);
      setError(null);
    } catch (err) {
      setError(`新增地图失败：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-700/90 bg-[#0c121d] shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 className="text-base font-extrabold text-white">地图管理 & 新增地图</h2>
            <p className="text-xs text-slate-400">
              可随时更换沙二/遗迹底图，或添加荒漠迷城、炼狱小镇等自定义 CS2 地图
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {error && (
            <div className="rounded-xl border border-rose-500/60 bg-rose-950/60 px-3.5 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}

          {/* Existing Maps */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              已有地图 ({maps.length})
            </h3>
            {maps.map((m) => (
              <MapRowItem
                key={m.id}
                map={m}
                count={lineupCountsByMap[m.id] || 0}
                onReplaceImage={handleReplaceImage}
                onResetDefaultImage={handleResetDefaultImage}
                onDelete={onDeleteMap}
              />
            ))}
          </div>

          {/* Add Custom Map Form */}
          <form
            onSubmit={handleAddCustomMap}
            className="space-y-3.5 rounded-xl border border-slate-800 bg-[#080d14] p-4"
          >
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-amber-300">
              <Plus className="h-4 w-4" />
              <span>新增自定义地图</span>
            </h3>

            {/* Quick CS2 Preset Fillers */}
            <div>
              <span className="mb-1.5 block text-[11px] text-slate-400">
                快捷填入常见 CS2 地图名称：
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CS2_MAP_PRESETS.map((p) => (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() => {
                      setShortName(p.shortName);
                      setFullName(p.name);
                      setCode(p.code);
                    }}
                    className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-300 hover:border-amber-400/60 hover:text-amber-200 transition"
                  >
                    {p.shortName}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <input
                type="text"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="导航栏简称（如：米垃圾）*"
                className="rounded-lg border border-slate-700 bg-[#05080d] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="地图全称（可选）"
                className="rounded-lg border border-slate-700 bg-[#05080d] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="代号（如 de_mirage）"
                className="rounded-lg border border-slate-700 bg-[#05080d] px-3 py-2 font-mono text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <input
              ref={uploadRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleSelectNewMapFile(f);
                e.target.value = '';
              }}
            />

            {newMapPreview ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-700 bg-black/60 p-2.5">
                <div className="flex items-center gap-3">
                  <img
                    src={newMapPreview}
                    alt="预览"
                    className="h-14 w-14 rounded object-contain bg-slate-900"
                  />
                  <span className="text-xs text-emerald-300">
                    已选择底图：{newMapMedia?.fileName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => uploadRef.current?.click()}
                  className="text-xs text-amber-300 hover:underline"
                >
                  重选
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => uploadRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700 bg-[#05080d] py-5 text-xs text-slate-400 hover:border-amber-400 hover:text-amber-200 transition"
              >
                <Upload className="h-4 w-4" />
                <span>上传高清地图雷达底图 (PNG / JPG / WebP)</span>
              </button>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-amber-500 py-2 text-xs font-extrabold text-[#070a0f] hover:bg-amber-400 disabled:opacity-50 transition"
            >
              {submitting ? '创建中...' : '添加此地图并切换到它'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
