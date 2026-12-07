import React, { useState, useEffect } from 'react';
import {
  Database,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  UploadCloud,
  DownloadCloud,
  Download,
  Upload,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  hasEnvSupabaseConfig,
  getSupabaseAdminSession,
  isSupabaseConfigured,
} from '../../services/supabaseClient';
import {
  pushToSupabase,
  fetchFromSupabase,
  exportBackupJSON,
  importBackupJSON,
  resetToDefaults,
} from '../../services/contentStore';

export function SupabaseSettings({ store, onNotify }) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);
  const [importStatus, setImportStatus] = useState(null);
  const [supabaseSessionUser, setSupabaseSessionUser] = useState(null);
  const [showResetModal, setShowResetModal] = useState(false);

  const isConfigured = isSupabaseConfigured();
  const envConfigured = hasEnvSupabaseConfig();

  useEffect(() => {
    let active = true;
    if (isConfigured) {
      getSupabaseAdminSession().then((res) => {
        if (!active) return;
        setSupabaseSessionUser(res?.authenticated && res.user ? res.user : null);
      });
    } else {
      setSupabaseSessionUser(null);
    }
    return () => {
      active = false;
    };
  }, [isConfigured]);

  const handlePushData = async () => {
    setIsSyncing(true);
    setSyncStatus(null);
    try {
      const res = await pushToSupabase(store);
      setSyncStatus(res);
      onNotify?.(res.success ? 'success' : 'error', res.message);
    } catch (err) {
      setSyncStatus({ success: false, message: err.message });
      onNotify?.('error', err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePullData = async () => {
    setIsSyncing(true);
    setSyncStatus(null);
    try {
      const res = await fetchFromSupabase();
      setSyncStatus(res);
      onNotify?.(res.success ? 'success' : 'error', res.message);
    } catch (err) {
      setSyncStatus({ success: false, message: err.message });
      onNotify?.('error', err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content === 'string') {
        const res = importBackupJSON(content);
        setImportStatus(res);
        onNotify?.(res.success ? 'success' : 'error', res.message);
        setTimeout(() => setImportStatus(null), 4000);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmResetCatalog = () => {
    resetToDefaults();
    setShowResetModal(false);
    onNotify?.('info', 'Catalog restored to default state.');
  };

  const totalScheduleSlots = Object.values(store.programSchedules || {}).reduce(
    (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
    0
  );
  const totalEpisodes = Object.values(store.episodes || {}).reduce((a, b) => a + (b?.length || 0), 0);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
          <Database className="w-5 h-5 text-amber-400" />
          <span>Cloud Sync &amp; Catalog Backup</span>
        </h2>
        <p className="text-xs text-neutral-400 mt-1">
          Synchronize broadcast schedules, channels, shows, radio streams, and events with the cloud database or export backups.
        </p>
      </div>

      {/* Cloud Sync Status */}
      <div className="bg-[#0E131C] border border-white/10 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/10">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-white">Database Synchronization</h3>
            <p className="text-xs text-neutral-400 tabular-nums">
              {store.allShows?.length || 0} shows · {totalEpisodes} episodes · {store.liveChannels?.length || 0} Live TV channels · {totalScheduleSlots} schedule slots · {store.radioStations?.length || 0} radio stations · {store.events?.length || 0} events
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium">
            {isConfigured ? (
              <span className="text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{envConfigured ? 'Production Connected' : 'Connected'}</span>
              </span>
            ) : (
              <span className="text-amber-400 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" />
                <span>Environment Config Pending</span>
              </span>
            )}
          </div>
        </div>

        {supabaseSessionUser && (
          <div className="text-xs text-neutral-300">
            Authenticated administrator: <span className="font-mono text-white">{supabaseSessionUser.email}</span>
          </div>
        )}

        {syncStatus && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              syncStatus.success
                ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-950/30 border-rose-500/30 text-rose-300'
            }`}
          >
            {syncStatus.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{syncStatus.message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isSyncing || !isConfigured}
            onClick={handlePushData}
            className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/15 disabled:opacity-40 text-left transition-colors"
          >
            <div className="flex items-center gap-2 font-semibold text-xs text-amber-300">
              {isSyncing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4 text-amber-400" />}
              <span>Publish Full Catalog to Cloud</span>
            </div>
            <p className="text-[11px] text-neutral-400 mt-1">
              Pushes all shows, episodes, Live TV channels, 24h schedules, radio, events, and site settings.
            </p>
          </button>

          <button
            type="button"
            disabled={isSyncing || !isConfigured}
            onClick={handlePullData}
            className="p-4 rounded-xl border border-white/10 bg-[#0B0E14] hover:bg-white/5 disabled:opacity-40 text-left transition-colors group"
          >
            <div className="flex items-center gap-2 font-semibold text-xs text-white group-hover:text-cyan-400">
              <DownloadCloud className="w-4 h-4 text-cyan-400" />
              <span>Refresh Catalog from Cloud</span>
            </div>
            <p className="text-[11px] text-neutral-400 mt-1">
              Pulls the latest published catalog directly from your cloud database.
            </p>
          </button>
        </div>
      </div>

      {/* Backup & Restore Utility */}
      <div className="bg-[#0E131C] border border-white/10 rounded-2xl p-6 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-white">JSON Catalog Backup &amp; Restore</h3>
          <p className="text-xs text-neutral-400 mt-0.5">
            Download an archive of your broadcast catalog or restore from a previously exported JSON file.
          </p>
        </div>

        {importStatus && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              importStatus.success
                ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-950/30 border-rose-500/30 text-rose-300'
            }`}
          >
            {importStatus.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{importStatus.message}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={exportBackupJSON}
            className="px-4 py-2 rounded-xl bg-[#0B0E14] hover:bg-white/5 border border-white/10 text-xs font-medium text-neutral-300 hover:text-white flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 text-amber-400" />
            <span>Download Backup (.json)</span>
          </button>

          <label className="px-4 py-2 rounded-xl bg-[#0B0E14] hover:bg-white/5 border border-white/10 text-xs font-medium text-neutral-300 hover:text-white flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0">
            <Upload className="w-4 h-4 text-cyan-400" />
            <span>Restore from File</span>
            <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
          </label>

          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="px-4 py-2 rounded-xl hover:bg-rose-500/20 text-xs font-medium text-neutral-400 hover:text-rose-400 flex items-center gap-2 transition-colors ml-auto whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Default Catalog</span>
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#0E131C] border border-white/15 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Reset Default Catalog?</h3>
              <button onClick={() => setShowResetModal(false)} className="text-neutral-400 hover:text-white" aria-label="Close modal">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              This will restore shows, episodes, Live TV channels, 24h WAT schedules, radio stations, events, and site settings in this session back to default values.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-xl bg-[#0B0E14] hover:bg-white/5 border border-white/10 text-xs text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmResetCatalog}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
