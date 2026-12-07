import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';

export interface LightboxImageItem {
  key: 'standing' | 'aim';
  label: string;
  src: string;
}

interface ImageLightboxProps {
  images: LightboxImageItem[];
  initialIndex: number;
  title: string;
  onClose: () => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  images,
  initialIndex,
  title,
  onClose,
}) => {
  const [index, setIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    ox: number;
    oy: number;
  } | null>(null);

  const current = images[index] || images[0];

  const resetView = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    resetView();
  }, [index, resetView]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && images.length > 1) {
        setIndex((i) => (i - 1 + images.length) % images.length);
      }
      if (e.key === 'ArrowRight' && images.length > 1) {
        setIndex((i) => (i + 1) % images.length);
      }
      if (e.key === '+' || e.key === '=') {
        setScale((s) => Math.min(4.5, Number((s * 1.25).toFixed(2))));
      }
      if (e.key === '-') {
        setScale((s) => {
          const next = Math.max(1, Number((s / 1.25).toFixed(2)));
          if (next === 1) setOffset({ x: 0, y: 0 });
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [images.length, onClose]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      setScale((prev) => {
        const next = Math.max(1, Math.min(4.5, prev * (e.deltaY < 0 ? 1.18 : 1 / 1.18)));
        if (next <= 1.02) {
          setOffset({ x: 0, y: 0 });
          return 1;
        }
        return Number(next.toFixed(2));
      });
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scale <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      ox: offset.x,
      oy: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    setOffset({
      x: dragRef.current.ox + (e.clientX - dragRef.current.startX),
      y: dragRef.current.oy + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
    setDragging(false);
  };

  const toggleDoubleClickZoom = () => {
    if (scale > 1.1) {
      resetView();
    } else {
      setScale(2.4);
    }
  };

  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-black/92 backdrop-blur-md"
      onClick={onClose}
    >
      {/* Top Toolbar */}
      <div
        className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-800/90 bg-[#090d14]/90 px-4 py-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-bold ${
              current.key === 'aim'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
            }`}
          >
            {current.label}
          </span>
          <span className="truncate text-sm font-semibold text-slate-100">{title}</span>
        </div>

        {/* Switch between Standing / Aim inside Lightbox */}
        {images.length > 1 && (
          <div className="hidden sm:flex items-center gap-1 rounded-lg bg-slate-900 p-1 border border-slate-800">
            {images.map((img, i) => (
              <button
                key={img.key}
                type="button"
                onClick={() => setIndex(i)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  i === index
                    ? 'bg-amber-500 text-[#070a0f]'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {img.label}
              </button>
            ))}
          </div>
        )}

        {/* Zoom Controls + Close */}
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-0.5 rounded-lg border border-slate-700/80 bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => {
                setScale((s) => {
                  const next = Math.max(1, Number((s / 1.3).toFixed(2)));
                  if (next === 1) setOffset({ x: 0, y: 0 });
                  return next;
                });
              }}
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:bg-slate-800 hover:text-white"
              title="缩小"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[46px] text-center font-mono text-xs text-slate-200">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setScale((s) => Math.min(4.5, Number((s * 1.3).toFixed(2))))}
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:bg-slate-800 hover:text-white"
              title="放大看准星细节"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setScale((s) => (s >= 2.3 ? 1 : 2.5))}
              className="hidden sm:flex h-7 items-center gap-1 rounded-md px-2 text-[11px] text-amber-300 hover:bg-slate-800"
              title="快速切换 250% 细节放大"
            >
              <Maximize2 className="h-3 w-3" />
              <span>准星放大</span>
            </button>
            {scale > 1 && (
              <button
                type="button"
                onClick={resetView}
                className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:bg-slate-800 hover:text-white"
                title="还原 100%"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500 hover:bg-slate-800"
            title="关闭 (ESC)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Zoomable Image Stage */}
      <div
        ref={stageRef}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={toggleDoubleClickZoom}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative flex flex-1 items-center justify-center overflow-hidden p-4 select-none touch-none ${
          scale > 1 ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
        }`}
      >
        <img
          src={current.src}
          alt={current.label}
          draggable={false}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
          }}
          className="max-h-full max-w-full rounded-xl border border-slate-800/80 object-contain shadow-2xl transition-transform duration-75"
        />

        {/* Side Prev/Next Arrows when both images exist */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setIndex((i) => (i - 1 + images.length) % images.length)}
              className="absolute left-4 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border border-slate-700 bg-[#0b111b]/85 text-slate-100 shadow-lg hover:border-amber-400 hover:text-amber-300 transition"
              title="切换上一张 (←)"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setIndex((i) => (i + 1) % images.length)}
              className="absolute right-4 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border border-slate-700 bg-[#0b111b]/85 text-slate-100 shadow-lg hover:border-amber-400 hover:text-amber-300 transition"
              title="切换下一张 (→)"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Bottom Helper Bar */}
      <div
        className="flex shrink-0 items-center justify-center gap-4 border-t border-slate-800/80 bg-[#090d14]/90 px-4 py-2 text-xs text-slate-400"
        onClick={(e) => e.stopPropagation()}
      >
        <span>滚轮或双击可放大查看准星像素 · 放大后按住拖拽移动 · ESC 关闭</span>
        {images.length > 1 && (
          <div className="flex sm:hidden items-center gap-1">
            {images.map((img, i) => (
              <button
                key={img.key}
                type="button"
                onClick={() => setIndex(i)}
                className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                  i === index ? 'bg-amber-500 text-black' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {img.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
