import React, { useEffect, useRef, useState } from 'react';
import { Download, HardDrive, Upload, X } from 'lucide-react';
import {
  exportAtlasBackupZip,
  formatBytes,
  importAtlasBackupZip,
} from '../services/backup';
import { getStorageSummary } from '../services/db';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAfterImport: () => Promise<void>;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  isOpen,
  onClose,
  onAfterImport,
}) => {
  const [summary, setSummary] = useState<{
    usedBytes: number;
    quotaBytes: number;
    mediaCount: number;
  } | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMessage(null);
    getStorageSummary().then(setSummary).catch(() => setSummary(null));
  }, [isOpen]);

  if (!isOpen) return null;

  const handleExport = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await exportAtlasBackupZip();
      setMessage({
        type: 'ok',
        text: `已导出 ${res.fileName}（包含 ${res.lineupCount} 个道具、${res.mediaCount} 个媒体文件，共 ${formatBytes(res.size)}）`,
      });
    } catch (err) {
      setMessage({
        type: 'err',
        text: `导出失败：${err instanceof Error ? err.message : String(err)}`,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleImportFile = async (file: File) => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await importAtlasBackupZip(file, importMode);
      await onAfterImport();
      getStorageSummary().then(setSummary).catch(() => {});
      setMessage({
        type: 'ok',
        text: `导入成功！恢复了 ${res.maps} 张地图、${res.lineups} 个道具和 ${res.media} 个图片/视频文件。`,
      });
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-700/90 bg-[#0c121d] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 className="text-base font-extrabold text-white">备份导出 / 导入</h2>
            <p className="text-xs text-slate-400">
              打包导出所有地图、大头针、截图和本地视频为单个 .zip 文件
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

        <div className="space-y-4 p-5">
          {summary && (
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#070b11] px-3.5 py-2.5 text-xs">
              <span className="flex items-center gap-2 text-slate-300">
                <HardDrive className="h-4 w-4 text-amber-400" />
                <span>浏览器本地已存媒体：{summary.mediaCount} 个</span>
              </span>
              <span className="font-mono text-slate-400">
                {formatBytes(summary.usedBytes)}
                {summary.quotaBytes > 0 ? ` / ${formatBytes(summary.quotaBytes)}` : ''}
              </span>
            </div>
          )}

          {message && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                message.type === 'ok'
                  ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200'
                  : 'border-rose-500/50 bg-rose-950/50 text-rose-200'
              }`}
            >
              {message.text}
            </div>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={handleExport}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-sm font-extrabold text-[#070a0f] shadow-glow hover:from-amber-400 hover:to-orange-400 disabled:opacity-50 transition"
          >
            <Download className="h-4 w-4" />
            <span>{busy ? '正在打包...' : '一键导出完整备份包 (.zip)'}</span>
          </button>

          <div className="space-y-2.5 rounded-xl border border-slate-800 bg-[#080d14] p-3.5">
            <div className="text-xs font-bold text-slate-300">导入备份包 (.zip)</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setImportMode('merge')}
                className={`rounded-lg border py-1.5 text-xs font-semibold transition ${
                  importMode === 'merge'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-slate-800 bg-[#05080d] text-slate-400'
                }`}
              >
                合并导入（保留现有）
              </button>
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`rounded-lg border py-1.5 text-xs font-semibold transition ${
                  importMode === 'replace'
                    ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                    : 'border-slate-800 bg-[#05080d] text-slate-400'
                }`}
              >
                覆盖恢复（替换现有）
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".zip,application/zip"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportFile(f);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 py-2.5 text-xs font-bold text-slate-200 hover:border-amber-400 hover:text-amber-200 disabled:opacity-50 transition"
            >
              <Upload className="h-4 w-4" />
              <span>选择 .zip 备份文件导入</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
