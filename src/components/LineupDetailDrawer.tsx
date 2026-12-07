import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crosshair,
  ExternalLink,
  Film,
  Footprints,
  ImagePlus,
  Layers,
  Pencil,
  Plus,
  Repeat,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import type { UtilityLineup } from '../types';
import { useMediaUrl } from '../hooks/useObjectUrl';
import { SIDE_META, UTILITY_META } from '../utils/throwTags';
import { PlatformBadgeIcon, UtilityIcon } from './Icons';
import { ImageLightbox, type LightboxImageItem } from './ImageLightbox';

interface LineupDetailDrawerProps {
  lineup: UtilityLineup | null;
  spotSiblings: UtilityLineup[];
  onClose: () => void;
  onSelectSibling: (lineup: UtilityLineup) => void;
  onAddAtSameSpot: (source: UtilityLineup) => void;
  onEdit: (lineup: UtilityLineup) => void;
  onDelete: (lineup: UtilityLineup) => void;
}

export const LineupDetailDrawer: React.FC<LineupDetailDrawerProps> = ({
  lineup,
  spotSiblings,
  onClose,
  onSelectSibling,
  onAddAtSameSpot,
  onEdit,
  onDelete,
}) => {
  const standingUrl = useMediaUrl(lineup?.standingImage);
  const aimUrl = useMediaUrl(lineup?.aimImage);
  const localVideoUrl = useMediaUrl(
    lineup?.videoMode === 'local' ? lineup.videoMedia : undefined
  );

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [loopVideo, setLoopVideo] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setConfirmDelete(false);
    setLightboxIndex(null);
    setCopiedUrl(false);
  }, [lineup?.id]);

  const lightboxImages = useMemo<LightboxImageItem[]>(() => {
    const arr: LightboxImageItem[] = [];
    if (standingUrl) arr.push({ key: 'standing', label: '① 站位图', src: standingUrl });
    if (aimUrl) arr.push({ key: 'aim', label: '② 瞄点图', src: aimUrl });
    return arr;
  }, [standingUrl, aimUrl]);

  if (!lineup) return null;

  const uMeta = UTILITY_META[lineup.utilityType];
  const sMeta = SIDE_META[lineup.side];

  const openLightboxFor = (key: 'standing' | 'aim') => {
    const idx = lightboxImages.findIndex((i) => i.key === key);
    if (idx >= 0) setLightboxIndex(idx);
  };

  const handleCopyVideoLink = async () => {
    if (!lineup.videoUrl) return;
    try {
      await navigator.clipboard.writeText(lineup.videoUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleSpeedChange = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  const platformTheme =
    lineup.videoPlatform === 'douyin'
      ? {
          name: '抖音教学视频',
          btnText: '点击跳转抖音观看教学',
          cardBorder: 'border-rose-500/45 hover:border-rose-400',
          bgGrad: 'from-[#17121b] via-[#1c1322] to-[#111924]',
          ctaClass:
            'bg-gradient-to-r from-[#fe2c55] to-[#ff5e7e] text-white hover:brightness-110',
        }
      : lineup.videoPlatform === 'bilibili'
        ? {
            name: 'B站教学视频',
            btnText: '点击跳转 B 站观看教学',
            cardBorder: 'border-pink-400/45 hover:border-pink-300',
            bgGrad: 'from-[#18131d] via-[#1e1524] to-[#111924]',
            ctaClass:
              'bg-gradient-to-r from-[#fb7299] to-[#ff85a9] text-[#140a10] hover:brightness-110',
          }
        : {
            name: '外部视频链接',
            btnText: '点击跳转打开教学视频',
            cardBorder: 'border-sky-500/45 hover:border-sky-400',
            bgGrad: 'from-[#0f1724] via-[#131f33] to-[#0f1724]',
            ctaClass: 'bg-sky-500 text-[#070a0f] hover:bg-sky-400',
          };

  return (
    <>
      {/* Subtle Backdrop on Mobile */}
      <div
        className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[2px] lg:hidden"
        onClick={onClose}
      />

      <aside className="fixed bottom-0 right-0 top-14 z-40 flex w-full max-w-[520px] flex-col border-l border-slate-800/95 bg-[#0b111c]/97 shadow-[-16px_0_48px_rgba(0,0,0,0.65)] backdrop-blur-xl">
        {/* Drawer Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-800/90 px-4 py-3.5 sm:px-5">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${sMeta.badgeClass}`}
              >
                {sMeta.label}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${uMeta.badgeClass}`}
              >
                <UtilityIcon type={lineup.utilityType} className="h-3 w-3" />
                <span>{uMeta.label}</span>
              </span>
              {lineup.isSample && (
                <span className="rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                  示例点位（可自由编辑/删除）
                </span>
              )}
            </div>

            <h2 className="break-words text-lg font-extrabold tracking-tight text-white">
              {lineup.title}
            </h2>

            {lineup.throwTags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {lineup.throwTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-slate-700 bg-slate-800/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-200"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => onEdit(lineup)}
              className="flex items-center gap-1 rounded-lg border border-amber-500/50 bg-amber-500/15 px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition"
              title="编辑道具名称、图片或视频"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>编辑</span>
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900 text-slate-400 hover:border-rose-500/60 hover:text-rose-400 transition"
                title="删除此大头针"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ) : (
              <div className="flex items-center gap-1 rounded-lg border border-rose-500/70 bg-rose-950/80 px-2 py-1">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDelete(false);
                    onDelete(lineup);
                  }}
                  className="text-xs font-bold text-rose-300 hover:text-white"
                >
                  确认删除
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="ml-1 text-xs text-slate-400 hover:text-white"
                >
                  取消
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white transition"
              title="关闭面板"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Same-Spot Multi-Utility Switcher & Quick Add Bar */}
        <div className="shrink-0 border-b border-slate-800/80 bg-[#080d14] px-4 py-2.5 sm:px-5">
          {spotSiblings.length > 1 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="flex items-center gap-1.5 font-semibold text-amber-300">
                  <Layers className="h-3.5 w-3.5" />
                  <span>同站位共 {spotSiblings.length} 个道具（点击切换）</span>
                </span>
                <button
                  type="button"
                  onClick={() => onAddAtSameSpot(lineup)}
                  className="inline-flex items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-200 hover:bg-amber-500/25 transition"
                >
                  <Plus className="h-3 w-3" />
                  <span>同站位新增</span>
                </button>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {spotSiblings.map((sib) => {
                  const sibMeta = UTILITY_META[sib.utilityType];
                  const active = sib.id === lineup.id;
                  return (
                    <button
                      key={sib.id}
                      type="button"
                      onClick={() => onSelectSibling(sib)}
                      className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'border-amber-400 bg-amber-500/20 text-amber-100 shadow-sm'
                          : 'border-slate-700/80 bg-slate-900/80 text-slate-300 hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      <span style={{ color: sibMeta.color }}>
                        <UtilityIcon type={sib.utilityType} className="h-3.5 w-3.5" />
                      </span>
                      <span className="max-w-[140px] truncate">{sib.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Layers className="h-3.5 w-3.5 text-slate-500" />
                <span>同一站位要丢多个道具？</span>
              </span>
              <button
                type="button"
                onClick={() => onAddAtSameSpot(lineup)}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25 transition"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>同站位再加道具（复用站位图）</span>
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {/* SECTION 1: Standing Position & Aim Point Dual Images (Independently Zoomable!) */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                <Crosshair className="h-4 w-4 text-amber-400" />
                <span>站位图 & 瞄点图</span>
              </h3>
              <span className="text-[11px] text-slate-400">
                点击任意一张图可单独全屏放大
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Card 1: Standing Position Image */}
              <div className="flex flex-col overflow-hidden rounded-xl border border-slate-700/80 bg-[#080d14]">
                <div className="flex items-center justify-between border-b border-slate-800/80 px-3 py-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                    <Footprints className="h-3.5 w-3.5" />
                    <span>① 站位图</span>
                  </span>
                  {standingUrl && (
                    <button
                      type="button"
                      onClick={() => openLightboxFor('standing')}
                      className="flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200 hover:bg-amber-500 hover:text-black transition"
                    >
                      <ZoomIn className="h-3 w-3" />
                      <span>放大</span>
                    </button>
                  )}
                </div>

                {standingUrl ? (
                  <button
                    type="button"
                    onClick={() => openLightboxFor('standing')}
                    className="group relative aspect-video w-full overflow-hidden bg-black text-left"
                  >
                    <img
                      src={standingUrl}
                      alt={`${lineup.title} - 站位图`}
                      className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/40">
                      <span className="flex items-center gap-1.5 rounded-full border border-white/25 bg-black/75 px-3 py-1 text-xs font-semibold text-white opacity-0 shadow-lg transition group-hover:opacity-100">
                        <ZoomIn className="h-3.5 w-3.5 text-amber-400" />
                        <span>单独放大查看</span>
                      </span>
                    </div>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onEdit(lineup)}
                    className="flex aspect-video w-full flex-col items-center justify-center gap-1.5 text-slate-500 hover:bg-slate-900/60 hover:text-amber-300 transition"
                  >
                    <ImagePlus className="h-6 w-6 opacity-60" />
                    <span className="text-xs">未上传站位图，点此添加</span>
                  </button>
                )}
              </div>

              {/* Card 2: Aim Point Image */}
              <div className="flex flex-col overflow-hidden rounded-xl border border-slate-700/80 bg-[#080d14]">
                <div className="flex items-center justify-between border-b border-slate-800/80 px-3 py-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                    <Crosshair className="h-3.5 w-3.5" />
                    <span>② 瞄点图</span>
                  </span>
                  {aimUrl && (
                    <button
                      type="button"
                      onClick={() => openLightboxFor('aim')}
                      className="flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200 hover:bg-emerald-400 hover:text-black transition"
                    >
                      <ZoomIn className="h-3 w-3" />
                      <span>放大</span>
                    </button>
                  )}
                </div>

                {aimUrl ? (
                  <button
                    type="button"
                    onClick={() => openLightboxFor('aim')}
                    className="group relative aspect-video w-full overflow-hidden bg-black text-left"
                  >
                    <img
                      src={aimUrl}
                      alt={`${lineup.title} - 瞄点图`}
                      className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/40">
                      <span className="flex items-center gap-1.5 rounded-full border border-white/25 bg-black/75 px-3 py-1 text-xs font-semibold text-white opacity-0 shadow-lg transition group-hover:opacity-100">
                        <ZoomIn className="h-3.5 w-3.5 text-emerald-400" />
                        <span>单独放大看准星</span>
                      </span>
                    </div>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onEdit(lineup)}
                    className="flex aspect-video w-full flex-col items-center justify-center gap-1.5 text-slate-500 hover:bg-slate-900/60 hover:text-emerald-300 transition"
                  >
                    <ImagePlus className="h-6 w-6 opacity-60" />
                    <span className="text-xs">未上传瞄点图，点此添加</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* SECTION 2: Video Teaching (Local Inline Player OR Douyin/Bilibili Jump Card) */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                <Film className="h-4 w-4 text-amber-400" />
                <span>视频教学</span>
              </h3>
              {lineup.videoMode === 'local' && (
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                  本地视频 · 网页内直播
                </span>
              )}
              {lineup.videoMode === 'link' && (
                <span className="rounded bg-sky-500/15 px-2 py-0.5 text-[11px] font-medium text-sky-300">
                  外部链接 · 一点即跳转
                </span>
              )}
            </div>

            {lineup.videoMode === 'local' && localVideoUrl ? (
              <div className="overflow-hidden rounded-xl border border-slate-700/80 bg-black shadow-lg">
                <video
                  ref={videoRef}
                  src={localVideoUrl}
                  controls
                  playsInline
                  loop={loopVideo}
                  preload="metadata"
                  onLoadedMetadata={(e) => {
                    e.currentTarget.playbackRate = playbackRate;
                  }}
                  className="max-h-[300px] w-full bg-black object-contain"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-[#080d14] px-3 py-2 text-xs">
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 mr-1">倍速:</span>
                    {[0.5, 0.75, 1, 1.25].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => handleSpeedChange(r)}
                        className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold transition ${
                          playbackRate === r
                            ? 'bg-amber-500 text-black'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {r}x
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setLoopVideo((v) => !v)}
                    className={`flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition ${
                      loopVideo
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    <Repeat className="h-3 w-3" />
                    <span>{loopVideo ? '循环复习：开' : '循环复习：关'}</span>
                  </button>
                </div>
              </div>
            ) : lineup.videoMode === 'link' && lineup.videoUrl ? (
              <div
                className={`overflow-hidden rounded-xl border bg-gradient-to-br p-4 transition ${platformTheme.cardBorder} ${platformTheme.bgGrad}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-black/50">
                    <PlatformBadgeIcon platform={lineup.videoPlatform} className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-white">{platformTheme.name}</div>
                    <p className="mt-0.5 break-all font-mono text-[11px] text-slate-400 line-clamp-2">
                      {lineup.videoUrl}
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 flex items-center gap-2">
                  <a
                    href={lineup.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold shadow-md transition ${platformTheme.ctaClass}`}
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>{platformTheme.btnText}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyVideoLink}
                    className="flex h-10 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/90 px-3 text-xs font-medium text-slate-200 hover:border-slate-500 hover:text-white transition"
                    title="复制视频链接"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span className="text-emerald-300">已复制</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>复制</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onEdit(lineup)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 bg-[#080d14] py-6 text-xs font-medium text-slate-400 hover:border-amber-400/60 hover:text-amber-200 transition"
              >
                <Film className="h-4 w-4" />
                <span>暂未添加教学视频，点击上传本地视频或粘贴抖音/B站链接</span>
              </button>
            )}
          </section>

          {/* SECTION 3: Notes / Quick Tips */}
          {lineup.notes.trim() && (
            <section>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                投掷备注 / 复习要点
              </h3>
              <div className="whitespace-pre-wrap rounded-xl border border-slate-800 bg-[#080d14] p-3.5 text-sm leading-relaxed text-slate-200">
                {lineup.notes}
              </div>
            </section>
          )}

          {/* Footer Coordinate Metadata */}
          <div className="flex items-center justify-between border-t border-slate-800/80 pt-3 text-[11px] text-slate-500">
            <span className="font-mono">
              地图坐标: X {lineup.x.toFixed(1)}% · Y {lineup.y.toFixed(1)}%
            </span>
            <span>地图上直接拖动大头针可微调位置</span>
          </div>
        </div>
      </aside>

      {/* Fullscreen Independent Image Lightbox */}
      {lightboxIndex !== null && lightboxImages.length > 0 && (
        <ImageLightbox
          images={lightboxImages}
          initialIndex={lightboxIndex}
          title={lineup.title}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </>
  );
};
