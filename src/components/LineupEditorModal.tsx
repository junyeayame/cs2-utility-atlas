import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardPaste,
  Crosshair,
  ExternalLink,
  Film,
  Footprints,
  Link2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { MediaRef, TeamSide, UtilityLineup, UtilityType, VideoMode } from '../types';
import { generateId, saveMediaBlob } from '../services/db';
import { formatBytes } from '../services/backup';
import { parseVideoShareInput } from '../utils/videoLinkParser';
import { PRESET_THROW_TAGS, SIDE_META, UTILITY_LIST } from '../utils/throwTags';
import { useMediaUrl } from '../hooks/useObjectUrl';
import { PlatformBadgeIcon, UtilityIcon } from './Icons';

interface LineupEditorModalProps {
  isOpen: boolean;
  mapId: string;
  mapName: string;
  initialLineup?: UtilityLineup | null;
  initialCoords?: {
    x: number;
    y: number;
    suggestedSide?: TeamSide;
    reuseStandingImage?: MediaRef;
    reuseSourceTitle?: string;
  } | null;
  onClose: () => void;
  onSave: (lineup: UtilityLineup) => Promise<void> | void;
}

interface ImageDropSlotProps {
  label: string;
  accent: 'amber' | 'emerald';
  icon: React.ReactNode;
  media?: MediaRef;
  isActivePasteTarget: boolean;
  onFocusSlot: () => void;
  onUploadFile: (file: File) => void;
  onClear: () => void;
}

const ImageDropSlot: React.FC<ImageDropSlotProps> = ({
  label,
  accent,
  icon,
  media,
  isActivePasteTarget,
  onFocusSlot,
  onUploadFile,
  onClear,
}) => {
  const previewUrl = useMediaUrl(media);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const ringClass =
    accent === 'amber'
      ? isActivePasteTarget || dragOver
        ? 'border-amber-400 ring-2 ring-amber-400/30'
        : 'border-slate-700/90 hover:border-amber-400/60'
      : isActivePasteTarget || dragOver
        ? 'border-emerald-400 ring-2 ring-emerald-400/30'
        : 'border-slate-700/90 hover:border-emerald-400/60';

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onUploadFile(file);
    }
  };

  return (
    <div
      tabIndex={0}
      onFocus={onFocusSlot}
      onClick={onFocusSlot}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={`flex flex-col overflow-hidden rounded-xl border bg-[#070b11] transition outline-none ${ringClass}`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/90 px-3 py-2">
        <span
          className={`flex min-w-0 items-center gap-1.5 whitespace-nowrap text-xs font-bold ${
            accent === 'amber' ? 'text-amber-300' : 'text-emerald-300'
          }`}
        >
          {icon}
          <span>{label}</span>
        </span>
        <div className="flex shrink-0 items-center gap-1.5">
          {isActivePasteTarget && (
            <span className="hidden sm:inline-flex items-center gap-1 whitespace-nowrap rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
              <ClipboardPaste className="h-2.5 w-2.5 shrink-0" />
              Ctrl+V 粘贴
            </span>
          )}
          {media && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClear();
              }}
              className="rounded p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 transition"
              title="移除图片"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUploadFile(f);
          e.target.value = '';
        }}
      />

      {previewUrl ? (
        <div className="group relative aspect-video w-full bg-black">
          <img
            src={previewUrl}
            alt={label}
            className="h-full w-full object-contain"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/45">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                inputRef.current?.click();
              }}
              className="rounded-lg border border-white/25 bg-black/80 px-3 py-1.5 text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100 hover:bg-amber-500 hover:text-black"
            >
              更换图片
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onFocusSlot();
            inputRef.current?.click();
          }}
          className="flex aspect-video w-full flex-col items-center justify-center gap-1.5 px-3 text-center text-slate-400 hover:bg-slate-900/60 hover:text-slate-200 transition"
        >
          <Upload className="h-5 w-5 opacity-70" />
          <span className="text-xs font-medium">点击上传 / 拖入图片</span>
          <span className="text-[10px] text-slate-500">选中此框后支持 Ctrl+V 直接粘贴截图</span>
        </button>
      )}
    </div>
  );
};

export const LineupEditorModal: React.FC<LineupEditorModalProps> = ({
  isOpen,
  mapId,
  mapName,
  initialLineup,
  initialCoords,
  onClose,
  onSave,
}) => {
  const isEditing = Boolean(initialLineup);

  const [title, setTitle] = useState('');
  const [utilityType, setUtilityType] = useState<UtilityType>('smoke');
  const [side, setSide] = useState<TeamSide>('T');
  const [x, setX] = useState(50);
  const [y, setY] = useState(50);
  const [throwTags, setThrowTags] = useState<string[]>(['左键', '跳投']);
  const [customTagInput, setCustomTagInput] = useState('');
  const [notes, setNotes] = useState('');

  const [videoMode, setVideoMode] = useState<VideoMode>('link');
  const [videoRawInput, setVideoRawInput] = useState('');
  const [videoMedia, setVideoMedia] = useState<MediaRef | undefined>(undefined);

  const [standingImage, setStandingImage] = useState<MediaRef | undefined>(undefined);
  const [aimImage, setAimImage] = useState<MediaRef | undefined>(undefined);

  const [pasteTarget, setPasteTarget] = useState<'standing' | 'aim'>('aim');
  const [saving, setSaving] = useState(false);
  const [uploadingHint, setUploadingHint] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const localVideoPreviewUrl = useMediaUrl(videoMode === 'local' ? videoMedia : undefined);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setUploadingHint(null);
    setCustomTagInput('');
    if (initialLineup) {
      setTitle(initialLineup.title);
      setUtilityType(initialLineup.utilityType);
      setSide(initialLineup.side);
      setX(initialLineup.x);
      setY(initialLineup.y);
      setThrowTags(initialLineup.throwTags || []);
      setNotes(initialLineup.notes || '');
      setVideoMode(initialLineup.videoMode || 'none');
      setVideoRawInput(initialLineup.videoRawInput || initialLineup.videoUrl || '');
      setVideoMedia(initialLineup.videoMedia);
      setStandingImage(initialLineup.standingImage);
      setAimImage(initialLineup.aimImage);
    } else {
      setTitle('');
      setUtilityType('smoke');
      setSide(initialCoords?.suggestedSide ?? 'T');
      setX(initialCoords?.x ?? 50);
      setY(initialCoords?.y ?? 50);
      setThrowTags(['左键', '跳投']);
      setNotes('');
      setVideoMode('link');
      setVideoRawInput('');
      setVideoMedia(undefined);
      setStandingImage(initialCoords?.reuseStandingImage);
      setAimImage(undefined);
    }
  }, [isOpen, initialLineup, initialCoords]);

  const parsedLink = useMemo(() => parseVideoShareInput(videoRawInput), [videoRawInput]);

  // Global Ctrl+V paste handler for instant CS2 screenshot pasting into Standing / Aim slot
  useEffect(() => {
    if (!isOpen) return;
    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (!file) continue;
          e.preventDefault();
          const label = pasteTarget === 'standing' ? '站位图' : '瞄点图';
          setUploadingHint(`正在保存粘贴的${label}...`);
          try {
            const ref = await saveMediaBlob(file, `clipboard-${pasteTarget}-${Date.now()}.png`);
            if (pasteTarget === 'standing') setStandingImage(ref);
            else setAimImage(ref);
          } finally {
            setUploadingHint(null);
          }
          return;
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen, pasteTarget]);

  if (!isOpen) return null;

  const toggleTag = (tag: string) => {
    setThrowTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const addCustomTag = () => {
    const t = customTagInput.trim();
    if (!t) return;
    if (!throwTags.includes(t)) {
      setThrowTags((prev) => [...prev, t]);
    }
    setCustomTagInput('');
  };

  const handleUploadImage = async (target: 'standing' | 'aim', file: File) => {
    setUploadingHint(`正在读取 ${file.name}...`);
    try {
      const ref = await saveMediaBlob(file, file.name);
      if (target === 'standing') setStandingImage(ref);
      else setAimImage(ref);
    } catch (err) {
      setErrorMsg(`图片保存失败：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setUploadingHint(null);
    }
  };

  const handleUploadVideo = async (file: File) => {
    if (!file.type.startsWith('video/') && !/\.(mp4|webm|mov|m4v|mkv)$/i.test(file.name)) {
      setErrorMsg('请选择视频文件（推荐 MP4 / WebM 格式）');
      return;
    }
    setErrorMsg(null);
    setUploadingHint(`正在写入本地视频 ${file.name} (${formatBytes(file.size)})...`);
    try {
      const ref = await saveMediaBlob(file, file.name);
      setVideoMedia(ref);
      setVideoMode('local');
    } catch (err) {
      setErrorMsg(`本地视频保存失败：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setUploadingHint(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorMsg('请给这个大头针起个道具名字（例如：A大过点烟 / T家Xbox快烟）');
      return;
    }

    if (videoMode === 'link' && videoRawInput.trim() && !parsedLink.isValid) {
      setErrorMsg('未识别到有效网址，请检查粘贴的抖音/B站链接，或切换为「暂不添加」');
      return;
    }

    const effectiveVideoMode: VideoMode =
      videoMode === 'link' && !parsedLink.isValid
        ? 'none'
        : videoMode === 'local' && !videoMedia
          ? 'none'
          : videoMode;

    const now = Date.now();
    const lineup: UtilityLineup = {
      id: initialLineup?.id || generateId('nade'),
      mapId: initialLineup?.mapId || mapId,
      title: cleanTitle,
      utilityType,
      side,
      x,
      y,
      throwTags,
      notes: notes.trim(),
      videoMode: effectiveVideoMode,
      videoUrl: effectiveVideoMode === 'link' ? parsedLink.url : undefined,
      videoRawInput: effectiveVideoMode === 'link' ? videoRawInput.trim() : undefined,
      videoPlatform: effectiveVideoMode === 'link' ? parsedLink.platform : undefined,
      videoMedia: effectiveVideoMode === 'local' ? videoMedia : undefined,
      standingImage,
      aimImage,
      isSample: false,
      createdAt: initialLineup?.createdAt || now,
      updatedAt: now,
    };

    setSaving(true);
    try {
      await onSave(lineup);
      onClose();
    } catch (err) {
      setErrorMsg(`保存失败：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700/90 bg-[#0c121d] shadow-2xl"
      >
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 className="text-base font-extrabold text-white">
              {isEditing ? '编辑道具大头针' : '添加新道具大头针'}
            </h2>
            <p className="text-xs text-slate-400">
              {mapName} · 坐标 ({x.toFixed(1)}%, {y.toFixed(1)}%)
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

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            {!isEditing && initialCoords?.reuseSourceTitle && (
              <div className="rounded-xl border border-emerald-500/45 bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-200">
                正在与「<strong>{initialCoords.reuseSourceTitle}</strong>」同一站位新增道具：已自动继承坐标与阵营
                {initialCoords.reuseStandingImage ? '，并自动复用了原站位图（可按需替换）' : ''}，只需填新名称、新瞄点图和视频即可！
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/60 bg-rose-950/60 px-3.5 py-2.5 text-xs font-medium text-rose-200">
                {errorMsg}
              </div>
            )}

            {uploadingHint && (
              <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
                {uploadingHint}
              </div>
            )}

            {/* 1. Pin Title */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-300">
                大头针名称（自由编辑，直接显示在地图大头针上） *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：T家 → Xbox快烟 / A门过点烟 / 黑屋满火"
                autoFocus
                className="w-full rounded-xl border border-slate-700 bg-[#070b11] px-3.5 py-2.5 text-sm font-medium text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            {/* 2. Side + Utility Type */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-300">
                  所属阵营
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['T', 'CT'] as TeamSide[]).map((s) => {
                    const active = side === s;
                    const sm = SIDE_META[s];
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSide(s)}
                        className={`rounded-xl border py-2 text-xs font-bold transition ${
                          active
                            ? s === 'T'
                              ? 'border-yellow-400 bg-yellow-400/20 text-yellow-200'
                              : 'border-sky-400 bg-sky-500/20 text-sky-200'
                            : 'border-slate-800 bg-[#070b11] text-slate-400 hover:border-slate-600'
                        }`}
                      >
                        {sm.fullLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-300">
                  道具类型
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {UTILITY_LIST.map((u) => {
                    const active = utilityType === u.id;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setUtilityType(u.id)}
                        className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-1.5 text-[11px] font-bold transition ${
                          active
                            ? 'border-amber-400 bg-slate-800 text-white'
                            : 'border-slate-800 bg-[#070b11] text-slate-400 hover:border-slate-600'
                        }`}
                      >
                        <span style={{ color: u.color }}>
                          <UtilityIcon type={u.id} className="h-4 w-4" />
                        </span>
                        <span>{u.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 3. Standing & Aim Images */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-bold text-slate-300">
                  站位图 & 瞄点图（支持单独全屏放大看准星）
                </label>
                <span className="text-[11px] text-slate-400">
                  点选框后可直接 <kbd className="rounded bg-slate-800 px-1 text-slate-200">Ctrl+V</kbd> 粘贴游戏截图
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <ImageDropSlot
                  label="① 站位图（站哪）"
                  accent="amber"
                  icon={<Footprints className="h-3.5 w-3.5 shrink-0" />}
                  media={standingImage}
                  isActivePasteTarget={pasteTarget === 'standing'}
                  onFocusSlot={() => setPasteTarget('standing')}
                  onUploadFile={(f) => handleUploadImage('standing', f)}
                  onClear={() => setStandingImage(undefined)}
                />
                <ImageDropSlot
                  label="② 瞄点图（瞄哪）"
                  accent="emerald"
                  icon={<Crosshair className="h-3.5 w-3.5 shrink-0" />}
                  media={aimImage}
                  isActivePasteTarget={pasteTarget === 'aim'}
                  onFocusSlot={() => setPasteTarget('aim')}
                  onUploadFile={(f) => handleUploadImage('aim', f)}
                  onClear={() => setAimImage(undefined)}
                />
              </div>
            </div>

            {/* 4. Video Teaching Section */}
            <div className="rounded-xl border border-slate-800 bg-[#080d14] p-3.5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                  <Film className="h-4 w-4 text-amber-400" />
                  <span>视频教学方式</span>
                </label>
                <div className="flex items-center gap-1 rounded-lg bg-[#05080d] p-1 border border-slate-800">
                  {(
                    [
                      { id: 'link', label: '抖音/B站链接' },
                      { id: 'local', label: '本地上传视频' },
                      { id: 'none', label: '暂不添加' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setVideoMode(tab.id)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                        videoMode === tab.id
                          ? 'bg-amber-500 text-[#070a0f]'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {videoMode === 'link' && (
                <div className="space-y-2.5">
                  <textarea
                    rows={2}
                    value={videoRawInput}
                    onChange={(e) => setVideoRawInput(e.target.value)}
                    placeholder="直接粘贴抖音 / B站分享口令或视频网址（例如：7.48 复制打开抖音... https://v.douyin.com/xxxx/ 或 BV号），会自动提取干净链接"
                    className="w-full rounded-xl border border-slate-700 bg-[#06090f] p-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />

                  {videoRawInput.trim() && (
                    <div
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                        parsedLink.isValid
                          ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                          : 'border-amber-500/40 bg-amber-950/30 text-amber-200'
                      }`}
                    >
                      {parsedLink.isValid ? (
                        <>
                          <div className="flex min-w-0 items-center gap-2">
                            <PlatformBadgeIcon
                              platform={parsedLink.platform}
                              className="h-4 w-4 shrink-0"
                            />
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            <span className="font-bold shrink-0">
                              已识别 {parsedLink.platformLabel}：
                            </span>
                            <span className="truncate font-mono text-[11px] text-slate-300">
                              {parsedLink.url}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {parsedLink.extractedTitle && !title.trim() && (
                              <button
                                type="button"
                                onClick={() => setTitle(parsedLink.extractedTitle || '')}
                                className="rounded bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/35"
                              >
                                用分享标题填名称
                              </button>
                            )}
                            <a
                              href={parsedLink.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-sky-300 hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" />
                              测试跳转
                            </a>
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Link2 className="h-4 w-4 shrink-0" />
                          <span>未检测到有效链接，请确认包含 http 链接、v.douyin.com、b23.tv 或 BV 号</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {videoMode === 'local' && (
                <div className="space-y-3">
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadVideo(f);
                      e.target.value = '';
                    }}
                  />

                  {localVideoPreviewUrl && videoMedia ? (
                    <div className="overflow-hidden rounded-xl border border-slate-700 bg-black">
                      <video
                        src={localVideoPreviewUrl}
                        controls
                        playsInline
                        className="max-h-52 w-full object-contain"
                      />
                      <div className="flex items-center justify-between border-t border-slate-800 bg-[#0b111a] px-3 py-2 text-xs">
                        <span className="truncate text-slate-300">
                          {videoMedia.fileName || '本地视频'}
                          {videoMedia.size ? ` (${formatBytes(videoMedia.size)})` : ''}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => videoInputRef.current?.click()}
                            className="text-amber-300 hover:underline"
                          >
                            重新选择
                          </button>
                          <button
                            type="button"
                            onClick={() => setVideoMedia(undefined)}
                            className="text-rose-400 hover:underline"
                          >
                            移除
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => videoInputRef.current?.click()}
                      className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 bg-[#060a10] py-7 text-slate-400 hover:border-amber-400/70 hover:text-amber-200 transition"
                    >
                      <Upload className="h-6 w-6" />
                      <span className="text-xs font-semibold">
                        点击选择本地视频文件（MP4 / WebM / MOV）
                      </span>
                      <span className="text-[11px] text-slate-500">
                        上传后点开大头针即可直接在网页内播放复习，支持倍速与循环
                      </span>
                    </button>
                  )}
                </div>
              )}

              {videoMode === 'none' && (
                <p className="text-xs text-slate-500">
                  仅展示站位图、瞄点图与投掷说明，后续随时可点「编辑」补充视频。
                </p>
              )}
            </div>

            {/* 5. Throw Method Shortcut Tags */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-300">
                投掷方式标签（点击快捷多选）
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_THROW_TAGS.map((tag) => {
                  const active = throwTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                        active
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-slate-700/80 bg-[#070b11] text-slate-400 hover:border-slate-500 hover:text-slate-200'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
                {throwTags
                  .filter((t) => !PRESET_THROW_TAGS.includes(t))
                  .map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className="flex items-center gap-1 rounded-lg border border-amber-400 bg-amber-500/20 px-2.5 py-1 text-xs font-semibold text-amber-200"
                    >
                      <span>{tag}</span>
                      <X className="h-3 w-3" />
                    </button>
                  ))}
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={customTagInput}
                  onChange={(e) => setCustomTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomTag();
                    }
                  }}
                  placeholder="补充自定义标签（如：W+左键跳投），回车添加"
                  className="flex-1 rounded-lg border border-slate-800 bg-[#070b11] px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addCustomTag}
                  className="flex items-center gap-1 rounded-lg border border-yellow-400/50 bg-yellow-400/15 px-3 py-1.5 text-xs font-bold text-yellow-200 hover:bg-yellow-400/25 transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>加标签</span>
                </button>
              </div>
            </div>

            {/* 6. Notes */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-300">
                简短复习备注 / 丢法口诀
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="例如：贴紧墙角，准星瞄准铁丝网右上角交点，听到脚步直接跳投..."
                className="w-full rounded-xl border border-slate-700 bg-[#070b11] p-3 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-slate-700/90 bg-[#0b1220] px-5 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-600 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 hover:text-white transition"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                backgroundColor: side === 'T' ? '#facc15' : '#38bdf8',
                color: '#070a0f',
              }}
              className={`rounded-xl border px-5 py-2 text-xs font-extrabold shadow-lg transition hover:brightness-110 disabled:opacity-50 ${
                side === 'T'
                  ? 'border-yellow-200/90 shadow-[0_0_20px_rgba(250,204,21,0.4)]'
                  : 'border-sky-200/90 shadow-[0_0_20px_rgba(56,189,248,0.4)]'
              }`}
            >
              {saving ? '保存中...' : isEditing ? '保存修改' : '插下大头针并保存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
