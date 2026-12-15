import React from 'react';
import {
  Film,
  Tv,
  Radio,
  Sparkles,
  Calendar,
  Clock,
  Database,
  ExternalLink,
  Plus,
  Download,
  Play,
  ChevronRight,
  Activity,
  Users,
} from 'lucide-react';
import { isSupabaseConfigured, getStoredSupabaseConfig } from '../../services/supabaseClient';
import { exportBackupJSON } from '../../services/contentStore';

function formatWelcomeName(adminUser) {
  const email = adminUser?.email;
  if (!email) return 'Administrator';
  const local = email.split('@')[0] || 'Administrator';
  return local.charAt(0).toUpperCase() + local.slice(1);
}

export function AdminOverview({
  store,
  adminUser,
  onNavigateTab,
  onOpenNewShowModal,
  onOpenNewEpisodeModal,
}) {
  const supabaseConnected = isSupabaseConfigured();
  const supabaseConfig = getStoredSupabaseConfig();

  const totalShows = store.allShows?.length || 0;
  const activeShowsCount = (store.allShows || []).filter((s) => s.isActive !== false).length;
  const totalEpisodes = Object.values(store.episodes || {}).reduce(
    (acc, curr) => acc + (curr?.length || 0),
    0
  );
  const totalHero = store.heroShows?.length || 0;
  const totalRadio = store.radioStations?.length || 0;
  const totalLiveChannels = store.liveChannels?.length || 0;
  const activeLiveChannels = (store.liveChannels || []).filter((c) => c.isActive !== false).length;
  const totalScheduleSlots = Object.values(store.programSchedules || {}).reduce(
    (acc, list) => acc + (Array.isArray(list) ? list.length : 0),
    0
  );
  const totalEvents = store.events?.length || 0;

  const liveReadinessPct =
    totalLiveChannels > 0 ? Math.round((activeLiveChannels / totalLiveChannels) * 100) : 100;
  const ringRadius = 22;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringStrokeOffset = ringCircumference - (liveReadinessPct / 100) * ringCircumference;

  const recentShows = (store.allShows || []).slice(0, 6);
  const recentActivity = (store.auditLogs || []).slice(0, 5);
  const liveChannelsPreview = (store.liveChannels || []).slice(0, 4);

  const cloudProjectRef = supabaseConfig.url
    ? supabaseConfig.url.replace(/^https?:\/\//, '').split('.')[0]
    : '';

  return (
    <div className="space-y-6">
      {/* Clean Greeting & Action Row (Matches Reference Layout — No Heavy Banner Box) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-1">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Welcome back, {formatWelcomeName(adminUser)}
          </h1>
          <p className="text-sm text-neutral-400 mt-1">
            African Diaspora Channels · Live streams, schedules, shows, and site operations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => onNavigateTab('schedules')}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>Edit 24h Schedules</span>
          </button>

          <button
            onClick={exportBackupJSON}
            className="px-4 py-2 rounded-lg border border-white/10 bg-[#0E131C] hover:bg-[#151C28] text-xs font-medium text-neutral-200 hover:text-white flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Top 4-Card KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Program Schedules */}
        <button
          type="button"
          onClick={() => onNavigateTab('schedules')}
          className="text-left bg-[#0E131C] border border-white/[0.08] hover:border-amber-500/40 rounded-xl p-5 transition-colors group cursor-pointer flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-white tabular-nums">
              {totalScheduleSlots}
            </div>
            <div className="text-xs font-medium text-neutral-400 group-hover:text-neutral-200 mt-0.5 truncate">
              24h WAT Schedule Slots
            </div>
          </div>
        </button>

        {/* Card 2: Live TV & Radio */}
        <button
          type="button"
          onClick={() => onNavigateTab('live-channels')}
          className="text-left bg-[#0E131C] border border-white/[0.08] hover:border-amber-500/40 rounded-xl p-5 transition-colors group cursor-pointer flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-red-600/10 border border-red-500/20 flex items-center justify-center text-red-400 shrink-0">
            <Radio className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-white tabular-nums">
              {totalLiveChannels}{' '}
              <span className="text-base font-normal text-neutral-500">/ {totalRadio}</span>
            </div>
            <div className="text-xs font-medium text-neutral-400 group-hover:text-neutral-200 mt-0.5 truncate">
              Live TV &amp; Radio Streams
            </div>
          </div>
        </button>

        {/* Card 3: Shows & Episodes */}
        <button
          type="button"
          onClick={() => onNavigateTab('shows')}
          className="text-left bg-[#0E131C] border border-white/[0.08] hover:border-amber-500/40 rounded-xl p-5 transition-colors group cursor-pointer flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
            <Film className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-white tabular-nums">
              {activeShowsCount}{' '}
              <span className="text-base font-normal text-neutral-500">/ {totalEpisodes}</span>
            </div>
            <div className="text-xs font-medium text-neutral-400 group-hover:text-neutral-200 mt-0.5 truncate">
              Active Shows ({totalShows} total) &amp; Episodes
            </div>
          </div>
        </button>

        {/* Card 4: Live Readiness Ring Card (Matches Reference Top-Right Ring Card) */}
        <button
          type="button"
          onClick={() => onNavigateTab('supabase')}
          className="text-left bg-[#0E131C] border border-white/[0.08] hover:border-amber-500/40 rounded-xl p-5 transition-colors group cursor-pointer flex items-center gap-4"
        >
          <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
              <circle
                cx="28"
                cy="28"
                r={ringRadius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="5"
              />
              <circle
                cx="28"
                cy="28"
                r={ringRadius}
                fill="none"
                stroke="#F59E0B"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringStrokeOffset}
              />
            </svg>
            <span className="absolute text-[11px] font-mono font-bold text-white tabular-nums">
              {liveReadinessPct}%
            </span>
          </div>

          <div className="min-w-0">
            <div className="text-xs font-medium text-neutral-400">
              {supabaseConnected ? `Cloud (${cloudProjectRef || 'Live'})` : 'Broadcast Status'}
            </div>
            <div className="text-lg font-bold font-mono text-white tabular-nums mt-0.5">
              {totalHero} Hero · {totalEvents} Events
            </div>
            <div className="text-[11px] text-emerald-400 font-medium mt-0.5 truncate">
              {activeLiveChannels} of {totalLiveChannels} channels active
            </div>
          </div>
        </button>
      </div>

      {/* Main Content Split (No Charts — Clean Operational Panels) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left 2 Columns: Media Catalog Table */}
        <div className="xl:col-span-2 bg-[#0E131C] border border-white/[0.08] rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">Active Shows &amp; Media Catalog</h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Published series, documentaries, and podcasts
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={onOpenNewShowModal}
                className="px-3 py-1.5 rounded-lg bg-[#151C28] hover:bg-[#1C2536] border border-white/10 text-xs font-medium text-neutral-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-amber-400" />
                <span>Manage Shows</span>
              </button>
              <button
                onClick={() => onNavigateTab('shows')}
                className="text-xs text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>View All ({totalShows})</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-xs text-neutral-300">
              <thead className="bg-[#0B0E14] text-[11px] uppercase tracking-wider text-neutral-400 border-b border-white/[0.08]">
                <tr>
                  <th className="py-3 px-5 font-medium">Program</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">Duration</th>
                  <th className="py-3 px-4 font-medium">Source</th>
                  <th className="py-3 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {recentShows.map((show) => (
                  <tr key={show.id} className="hover:bg-white/[0.025] transition-colors">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <img
                          src={show.image || '/images/hero/lifestyle-thumb.png'}
                          alt={show.title}
                          referrerPolicy="no-referrer"
                          className="w-11 h-7 rounded object-cover border border-white/10 shrink-0 bg-neutral-900"
                          onError={(e) => {
                            e.currentTarget.src = '/images/hero/lifestyle-thumb.png';
                          }}
                        />
                        <div className="min-w-0">
                          <div className="font-medium text-white line-clamp-1 flex items-center gap-2">
                            <span className="truncate">{show.title}</span>
                            {show.isActive === false && (
                              <span className="text-[10px] font-medium text-amber-400 shrink-0">
                                (Disabled)
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-neutral-500 font-mono truncate max-w-[200px]">
                            {show.id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-neutral-300 whitespace-nowrap">
                      {show.category || 'General'}
                    </td>
                    <td className="py-3 px-4 font-mono text-neutral-400 tabular-nums whitespace-nowrap">
                      {show.duration || '45m'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {show.youtubeId ? (
                        <span className="text-red-400 font-mono text-[11px] inline-flex items-center gap-1">
                          <Play className="w-3 h-3 fill-current" />
                          <span>{show.youtubeId}</span>
                        </span>
                      ) : show.videoUrl ? (
                        <span className="text-amber-300 font-mono text-[11px]">MP4 / HLS</span>
                      ) : (
                        <span className="text-neutral-500">Unlinked</span>
                      )}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button
                        onClick={() => onNavigateTab('shows')}
                        className="px-3 py-1.5 rounded-lg bg-[#151C28] hover:bg-amber-500 hover:text-neutral-950 text-neutral-200 text-xs font-medium transition-colors cursor-pointer"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Studio Quick Navigation & Recent Activity */}
        <div className="space-y-6">
          {/* Quick Modules */}
          <div className="bg-[#0E131C] border border-white/[0.08] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.08]">
              <h2 className="text-base font-semibold text-white">Studio Workspace</h2>
              <p className="text-xs text-neutral-400 mt-0.5">Direct editorial management</p>
            </div>

            <div className="divide-y divide-white/[0.06]">
              <button
                onClick={onOpenNewEpisodeModal}
                className="w-full px-5 py-3 flex items-center justify-between hover:bg-white/[0.03] transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Tv className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-xs font-medium text-neutral-200">Manage Episodes</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-500 font-mono tabular-nums">
                  <span>{totalEpisodes}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </button>

              <button
                onClick={() => onNavigateTab('hero')}
                className="w-full px-5 py-3 flex items-center justify-between hover:bg-white/[0.03] transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-xs font-medium text-neutral-200">Hero Spotlight Slides</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-500 font-mono tabular-nums">
                  <span>{totalHero}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </button>

              <button
                onClick={() => onNavigateTab('events')}
                className="w-full px-5 py-3 flex items-center justify-between hover:bg-white/[0.03] transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-xs font-medium text-neutral-200">Events &amp; Contact Details</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-500 font-mono tabular-nums">
                  <span>{totalEvents}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </button>

              <button
                onClick={() => onNavigateTab('admins')}
                className="w-full px-5 py-3 flex items-center justify-between hover:bg-white/[0.03] transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Users className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-xs font-medium text-neutral-200">Manage Administrators</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-400">
                  <span>Team Access</span>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-500" />
                </div>
              </button>

              <button
                onClick={() => onNavigateTab('supabase')}
                className="w-full px-5 py-3 flex items-center justify-between hover:bg-white/[0.03] transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Database className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-xs font-medium text-neutral-200">Cloud Sync &amp; Backups</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-emerald-400">
                  <span>{supabaseConnected ? 'Connected' : 'Offline'}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-500" />
                </div>
              </button>
            </div>
          </div>

          {/* Recent Activity Feed */}
          <div className="bg-[#0E131C] border border-white/[0.08] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-400" />
                <h2 className="text-base font-semibold text-white">Recent Activity</h2>
              </div>
              <span className="text-[11px] font-mono text-neutral-500">Audit Log</span>
            </div>

            {recentActivity.length === 0 ? (
              <div className="p-5 text-xs text-neutral-500 leading-relaxed">
                No studio edits recorded in this session yet. Catalog or schedule updates appear here automatically.
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {recentActivity.map((log) => (
                  <div key={log.id} className="px-5 py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-amber-400 font-semibold">
                        {log.section} · {log.action}
                      </span>
                      <span className="text-neutral-500 tabular-nums">
                        {log.timestamp
                          ? new Date(log.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : ''}
                      </span>
                    </div>
                    <div className="text-xs text-neutral-300 line-clamp-1">{log.summary}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Broadcast Channels Strip (Matches Bottom Summary Panel in Reference) */}
      <div className="bg-[#0E131C] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">Live Broadcast Channels</h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Active linear TV feeds and regional stations
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('live-channels')}
            className="text-xs text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Configure Channels</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
          {liveChannelsPreview.map((ch) => (
            <div
              key={ch.id}
              onClick={() => onNavigateTab('live-channels')}
              className="p-4 hover:bg-white/[0.02] transition-colors cursor-pointer flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">{ch.name}</div>
                <div className="text-xs text-neutral-400 mt-0.5 truncate">
                  {ch.category || ch.country || 'Live Broadcast'}
                </div>
              </div>
              <span
                className={`text-[11px] font-medium shrink-0 ${
                  ch.isActive !== false ? 'text-emerald-400' : 'text-neutral-500'
                }`}
              >
                {ch.isActive !== false ? 'Live' : 'Paused'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
