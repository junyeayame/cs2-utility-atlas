import React, { useEffect, useState } from 'react';
import {
  Check,
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { SyncConfig } from '../types';
import {
  isSyncConfigured,
  SUPABASE_SETUP_SQL,
  syncAllWithCloud,
  testSupabaseConnection,
} from '../services/supabaseSync';

interface SyncSettingsModalProps {
  isOpen: boolean;
  config: SyncConfig;
  onClose: () => void;
  onSaveConfig: (config: SyncConfig) => Promise<void>;
  onAfterSync: () => Promise<void>;
}

export const SyncSettingsModal: React.FC<SyncSettingsModalProps> = ({
  isOpen,
  config,
  onClose,
  onSaveConfig,
  onAfterSync,
}) => {
  const [tab, setTab] = useState<'config' | 'guide'>('config');
  const [draft, setDraft] = useState<SyncConfig>(config);
  const [statusMsg, setStatusMsg] = useState<{
    type: 'ok' | 'err' | 'info';
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDraft(config);
      setStatusMsg(null);
    }
  }, [isOpen, config]);

  if (!isOpen) return null;

  const handleTest = async () => {
    setBusy(true);
    setStatusMsg({ type: 'info', text: '正在测试 Supabase 数据库与云存储连接...' });
    const res = await testSupabaseConnection(draft);
    setStatusMsg({ type: res.ok ? 'ok' : 'err', text: res.message });
    setBusy(false);
  };

  const handleSave = async () => {
    setBusy(true);
    try {
      await onSaveConfig(draft);
      setStatusMsg({ type: 'ok', text: '云同步配置已保存！' });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSync = async (mode: 'bidirectional' | 'push' | 'pull') => {
    const activeConfig: SyncConfig = { ...draft, enabled: true };
    if (!isSyncConfigured(activeConfig)) {
      setStatusMsg({
        type: 'err',
        text: '请先填写完整的 Supabase URL、Anon Key 和个人空间口令',
      });
      return;
    }
    setBusy(true);
    setStatusMsg({ type: 'info', text: '正在与云端同步地图、大头针、截图与视频...' });
    try {
      await onSaveConfig(activeConfig);
      const res = await syncAllWithCloud(activeConfig, mode);
      const updated = { ...activeConfig, lastSyncedAt: Date.now() };
      setDraft(updated);
      await onSaveConfig(updated);
      await onAfterSync();
      setStatusMsg({
        type: 'ok',
        text: `同步完成！上传 ${res.pushedMaps} 张地图 / ${res.pushedLineups} 个道具，拉取 ${res.pulledMaps} 张地图 / ${res.pulledLineups} 个道具。`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setBusy(false);
    }
  };

  const copySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // ignore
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
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
              <Cloud className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">
                免费云同步设置（电脑关机也能手机编辑互通）
              </h2>
              <p className="text-xs text-slate-400">
                支持 Supabase 免费云端存储：手机与电脑实时同步大头针、站位瞄点图和本地视频
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex shrink-0 gap-2 border-b border-slate-800 bg-[#080d14] px-5 pt-2.5">
          <button
            type="button"
            onClick={() => setTab('config')}
            className={`border-b-2 pb-2.5 text-xs font-bold transition ${
              tab === 'config'
                ? 'border-amber-400 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            云端参数与立即同步
          </button>
          <button
            type="button"
            onClick={() => setTab('guide')}
            className={`flex items-center gap-1 border-b-2 pb-2.5 text-xs font-bold transition ${
              tab === 'guide'
                ? 'border-amber-400 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>3分钟免费配置 & 部署教程（含一键 SQL）</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'config' ? (
            <div className="space-y-4">
              {statusMsg && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                    statusMsg.type === 'ok'
                      ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200'
                      : statusMsg.type === 'err'
                        ? 'border-rose-500/50 bg-rose-950/50 text-rose-200'
                        : 'border-sky-500/50 bg-sky-950/50 text-sky-200'
                  }`}
                >
                  {statusMsg.text}
                </div>
              )}

              {/* Enable Switch */}
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#080d14] p-3.5">
                <div>
                  <div className="text-sm font-bold text-slate-100">启用 Supabase 云同步</div>
                  <div className="text-xs text-slate-400">
                    未启用时所有数据仅保存在当前浏览器本地，依然可以随时使用和导出 ZIP 备份
                  </div>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    checked={draft.enabled}
                    onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
                    className="peer sr-only"
                  />
                  <div className="h-6 w-11 rounded-full bg-slate-700 transition peer-checked:bg-emerald-500 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
                </label>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    Supabase Project URL
                  </label>
                  <input
                    type="text"
                    value={draft.supabaseUrl}
                    onChange={(e) => setDraft({ ...draft, supabaseUrl: e.target.value })}
                    placeholder="https://xxxxxxxxxxxx.supabase.co"
                    className="w-full rounded-xl border border-slate-700 bg-[#070b11] px-3.5 py-2 font-mono text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    Supabase Anon / Publishable Key
                  </label>
                  <input
                    type="password"
                    value={draft.supabaseAnonKey}
                    onChange={(e) => setDraft({ ...draft, supabaseAnonKey: e.target.value })}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6... 或 sb_publishable_..."
                    className="w-full rounded-xl border border-slate-700 bg-[#070b11] px-3.5 py-2 font-mono text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-300">
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
                    <span>个人空间口令（Space ID）</span>
                  </label>
                  <input
                    type="text"
                    value={draft.spaceId}
                    onChange={(e) => setDraft({ ...draft, spaceId: e.target.value })}
                    placeholder="例如：cs2-你的昵称-私密数字"
                    className="w-full rounded-xl border border-slate-700 bg-[#070b11] px-3.5 py-2 font-mono text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    手机和电脑填相同的口令即可自动同步到同一个道具库，建议设成不易被猜到的组合。
                  </p>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.autoSync}
                    onChange={(e) => setDraft({ ...draft, autoSync: e.target.checked })}
                    className="rounded border-slate-600 bg-slate-900 text-amber-500 focus:ring-0"
                  />
                  <span>每次新增/编辑/拖动大头针后自动同步到云端</span>
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleTest}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500 disabled:opacity-50"
                >
                  测试连接
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSave}
                  className="rounded-xl border border-amber-500/60 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
                >
                  仅保存配置
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSync('bidirectional')}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-[#04140d] hover:bg-emerald-400 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
                  <span>保存并立即双向同步</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSync('push')}
                    className="flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-amber-400 hover:text-amber-200"
                  >
                    <CloudUpload className="h-3.5 w-3.5" />
                    <span>强制上传本地到云端</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSync('pull')}
                    className="flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-sky-400 hover:text-sky-200"
                  >
                    <CloudDownload className="h-3.5 w-3.5" />
                    <span>从云端拉取最新</span>
                  </button>
                </div>
                {draft.lastSyncedAt && (
                  <span className="text-[11px] text-slate-500">
                    上次同步：{new Date(draft.lastSyncedAt).toLocaleString('zh-CN')}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4 text-xs leading-relaxed text-slate-300">
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-amber-100">
                <strong>如何实现「电脑关机时，手机也能打开网址并随时编辑、两边数据自动同步」？</strong>
                <br />
                只需免费组合：<strong>Vercel / Cloudflare Pages（免费托管网页） + Supabase（免费云数据库 & 1GB 图片视频存储）</strong>，全程 0 费用！
              </div>

              <ol className="list-decimal space-y-2.5 pl-4">
                <li>
                  打开 <span className="font-mono text-sky-300">https://supabase.com</span> 注册免费账号，新建一个项目（Region 选离自己近的，例如 Singapore 或 Tokyo）。
                </li>
                <li>
                  进入项目左侧 <strong>SQL Editor</strong> → 新建查询，复制下面整段 SQL 点击 <strong>Run</strong>，一键建好地图表、道具表和图片/视频云存储桶：
                </li>
              </ol>

              <div className="overflow-hidden rounded-xl border border-slate-700 bg-[#060a10]">
                <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2">
                  <span className="font-mono text-[11px] text-slate-400">
                    supabase-init.sql
                  </span>
                  <button
                    type="button"
                    onClick={copySql}
                    className="flex items-center gap-1 rounded-md bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-black hover:bg-amber-400"
                  >
                    {copiedSql ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>已复制 SQL</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>一键复制 SQL</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="max-h-52 overflow-auto p-3 font-mono text-[11px] text-emerald-300/90">
                  {SUPABASE_SETUP_SQL}
                </pre>
              </div>

              <ol start={3} className="list-decimal space-y-2 pl-4">
                <li>
                  在 Supabase 左侧 <strong>Project Settings → API</strong> 复制 <code className="rounded bg-slate-800 px-1">Project URL</code> 和 <code className="rounded bg-slate-800 px-1">anon / publishable key</code>，切回「云端参数」页填入并点测试连接。
                </li>
                <li>
                  把本项目推送到 GitHub 后导入 <strong>Vercel / Cloudflare Pages / Netlify</strong> 免费部署；在部署平台环境变量里填上：
                  <div className="mt-1.5 rounded-lg bg-[#060a10] p-2.5 font-mono text-[11px] text-amber-200">
                    VITE_SUPABASE_URL=你的URL
                    <br />
                    VITE_SUPABASE_ANON_KEY=你的Key
                    <br />
                    VITE_SYNC_SPACE_ID=你的个人口令
                  </div>
                  部署完拿到网址，发到手机微信/收藏到桌面，以后电脑不开也能随时复习和添加道具！
                </li>
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
