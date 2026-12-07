import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Film,
  Tv,
  Radio,
  Sparkles,
  Database,
  ExternalLink,
  LogOut,
  ChevronRight,
  Menu,
  X,
  Shield,
  ArrowLeft,
  Clock,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Info,
  Users,
} from 'lucide-react';
import {
  AdminAuthModal,
  isUserAdminAuthenticated,
  verifyActiveAdminSession,
  clearAdminAuthentication,
} from './AdminAuthModal';
import { AdminOverview } from './AdminOverview';
import { ProgramScheduleManager } from './ProgramScheduleManager';
import { ShowsManager } from './ShowsManager';
import { EpisodesManager } from './EpisodesManager';
import { HeroManager } from './HeroManager';
import { LiveChannelsManager } from './LiveChannelsManager';
import { EventsAndSiteManager } from './EventsAndSiteManager';
import { AdminsManager } from './AdminsManager';
import { SupabaseSettings } from './SupabaseSettings';
import { useContentStore, SYNC_EVENT_NAME } from '../../services/contentStore';
import { isSupabaseConfigured } from '../../services/supabaseClient';
import { touchLocalAdminSession, isLocalAdminSessionValid } from '../../utils/security';

const VALID_SECTIONS = new Set([
  'overview',
  'schedules',
  'live-channels',
  'shows',
  'episodes',
  'hero',
  'events',
  'admins',
  'supabase',
]);

export function AdminLayout({ onExitToSite, initialSection = 'overview' }) {
  const [isAuthenticated, setIsAuthenticated] = useState(isUserAdminAuthenticated);
  const [adminUser, setAdminUser] = useState(null);
  const [activeTab, setActiveTab] = useState(() =>
    VALID_SECTIONS.has(initialSection) ? initialSection : 'overview'
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [targetEpisodeShowId, setTargetEpisodeShowId] = useState(null);
  const [toast, setToast] = useState(null);

  const store = useContentStore();
  const supabaseConnected = isSupabaseConfigured();

  const notify = useCallback((type, message) => {
    setToast({ id: Date.now(), type: type || 'info', message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    let mounted = true;
    if (isAuthenticated) {
      verifyActiveAdminSession().then((res) => {
        if (!mounted) return;
        if (!res?.authenticated) {
          clearAdminAuthentication();
          setIsAuthenticated(false);
          setAdminUser(null);
        } else {
          setAdminUser(res.user || null);
        }
      });
    }
    return () => {
      mounted = false;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const handleActivity = () => {
      touchLocalAdminSession();
    };

    window.addEventListener('mousemove', handleActivity, { passive: true });
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('click', handleActivity);

    const idleCheck = setInterval(async () => {
      if (!isLocalAdminSessionValid()) {
        await clearAdminAuthentication();
        setIsAuthenticated(false);
        setAdminUser(null);
        notify('info', 'Admin session locked after 30 minutes of inactivity.');
      }
    }, 30000);

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('click', handleActivity);
      clearInterval(idleCheck);
    };
  }, [isAuthenticated, notify]);

  useEffect(() => {
    const handleSyncStatus = (e) => {
      const detail = e.detail;
      if (!detail) return;
      if (detail.success === false && detail.message) {
        notify('error', `Cloud sync warning: ${detail.message}`);
      }
    };
    window.addEventListener(SYNC_EVENT_NAME, handleSyncStatus);
    return () => window.removeEventListener(SYNC_EVENT_NAME, handleSyncStatus);
  }, [notify]);

  const handleLogout = async () => {
    await clearAdminAuthentication();
    setIsAuthenticated(false);
    setAdminUser(null);
  };

  const handleNavigateToEpisodes = (showId) => {
    setTargetEpisodeShowId(showId);
    setActiveTab('episodes');
  };

  const totalScheduleSlots = Object.values(store.programSchedules || {}).reduce(
    (acc, list) => acc + (Array.isArray(list) ? list.length : 0),
    0
  );

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'schedules', label: 'Schedules', icon: Clock, count: totalScheduleSlots },
    { id: 'live-channels', label: 'Live & Radio', icon: Radio, count: store.liveChannels?.length },
    { id: 'shows', label: 'Shows', icon: Film, count: store.allShows?.length },
    {
      id: 'episodes',
      label: 'Episodes',
      icon: Tv,
      count: Object.values(store.episodes || {}).reduce((acc, curr) => acc + (curr?.length || 0), 0),
    },
    { id: 'hero', label: 'Hero Banner', icon: Sparkles, count: store.heroShows?.length },
    { id: 'events', label: 'Events & Info', icon: Calendar, count: store.events?.length },
    { id: 'admins', label: 'Administrators', icon: Users },
    { id: 'supabase', label: 'Cloud & Backup', icon: Database },
  ];

  if (!isAuthenticated) {
    return (
      <AdminAuthModal
        onAuthenticated={(user, targetTab) => {
          setAdminUser(user || null);
          if (targetTab && VALID_SECTIONS.has(targetTab)) {
            setActiveTab(targetTab);
          }
          setIsAuthenticated(true);
        }}
        onCancel={onExitToSite}
      />
    );
  }

  const activeNavItem = navItems.find((n) => n.id === activeTab);

  return (
    <div className="min-h-screen bg-[#07090E] text-white flex font-sans selection:bg-amber-500 selection:text-neutral-950">
      {/* Full-Height Left Sidebar (Desktop) */}
      <aside className="w-64 bg-[#0B0E14] border-r border-white/10 hidden md:flex flex-col justify-between shrink-0 sticky top-0 h-screen">
        <div className="flex flex-col min-h-0 flex-1">
          {/* Sidebar Brand Header */}
          <div className="h-16 px-5 flex items-center gap-3 border-b border-white/[0.08] shrink-0">
            <img
              src="/adc-white-logo.png"
              alt="ADC Logo"
              className="h-7 w-auto object-contain shrink-0"
              onError={(e) => {
                e.target.src = '/logo.svg';
              }}
            />
            <span className="text-sm font-semibold tracking-tight text-white whitespace-nowrap">
              Control Room
            </span>
          </div>

          {/* Primary Vertical Navigation */}
          <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1 no-scrollbar">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-amber-500 text-neutral-950 font-semibold shadow-sm'
                      : 'text-neutral-400 font-medium hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-neutral-950' : 'text-neutral-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.count !== undefined && (
                    <span
                      className={`font-mono text-[11px] tabular-nums shrink-0 ml-2 ${
                        isActive ? 'text-neutral-950/80 font-bold' : 'text-neutral-500'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Security & Session Panel */}
        <div className="p-4 border-t border-white/[0.08] space-y-3 shrink-0">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>{supabaseConnected ? 'RLS Verified Session' : 'Protected Session'}</span>
            </div>
            {adminUser?.email && (
              <div className="text-[11px] text-neutral-400 font-mono truncate">{adminUser.email}</div>
            )}
          </div>

          <button
            onClick={onExitToSite}
            className="w-full py-2 px-3 rounded-lg bg-[#111622] hover:bg-[#171E2E] border border-white/10 text-xs font-medium text-neutral-200 hover:text-white flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>View Public Site</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Top Utility Bar */}
        <header className="h-16 bg-[#0B0E14]/95 backdrop-blur-md border-b border-white/[0.08] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
              aria-label="Toggle Menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div className="flex items-center gap-2 text-xs text-neutral-400 min-w-0">
              <span className="font-medium text-amber-400 whitespace-nowrap">ADC Studio</span>
              <ChevronRight className="w-3.5 h-3.5 text-neutral-600 shrink-0" />
              <span className="text-neutral-200 font-medium truncate">
                {activeNavItem?.label || 'Dashboard'}
              </span>
            </div>
          </div>

          {/* Compact Right Utility Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setActiveTab('supabase')}
              className={`hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                supabaseConnected
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/15'
                  : 'bg-[#0E131C] border-white/10 text-neutral-300 hover:text-white hover:border-white/20'
              }`}
              title="Cloud Synchronization & Backup"
            >
              <Database className="w-3.5 h-3.5 shrink-0" />
              <span>{supabaseConnected ? 'Cloud Synced' : 'Cloud Sync'}</span>
            </button>

            <button
              onClick={onExitToSite}
              className="w-9 h-9 rounded-full bg-[#0E131C] hover:bg-neutral-800 border border-white/10 text-neutral-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              title="View Public Website"
              aria-label="View Public Website"
            >
              <ExternalLink className="w-4 h-4 text-amber-400" />
            </button>

            <button
              onClick={handleLogout}
              className="w-9 h-9 rounded-full bg-[#0E131C] hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/40 text-neutral-300 hover:text-rose-400 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              title="Sign Out & Lock"
              aria-label="Sign Out & Lock"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden bg-black/80 backdrop-blur-sm flex">
            <div className="w-64 bg-[#0B0E14] h-full p-4 flex flex-col justify-between border-r border-white/10">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <img
                      src="/adc-white-logo.png"
                      alt="ADC Logo"
                      className="h-6 w-auto object-contain"
                      onError={(e) => {
                        e.target.src = '/logo.svg';
                      }}
                    />
                    <span className="font-semibold text-xs text-amber-400">Control Room</span>
                  </div>
                  <button
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-neutral-400 hover:text-white p-1"
                    aria-label="Close Menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab(item.id);
                          setIsMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                          isActive
                            ? 'bg-amber-500 text-neutral-950 font-semibold'
                            : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </div>
                        {item.count !== undefined && (
                          <span className="font-mono text-[10px] tabular-nums">{item.count}</span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <button
                onClick={onExitToSite}
                className="w-full py-2.5 bg-neutral-900 border border-white/10 rounded-xl text-xs text-neutral-300 flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to Website</span>
              </button>
            </div>
            <div className="flex-1" onClick={() => setIsMobileMenuOpen(false)} />
          </div>
        )}

        {/* Main Workspace Canvas */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'overview' && (
              <AdminOverview
                store={store}
                adminUser={adminUser}
                onNavigateTab={(tab) => setActiveTab(tab)}
                onOpenNewShowModal={() => setActiveTab('shows')}
                onOpenNewEpisodeModal={() => setActiveTab('episodes')}
              />
            )}

            {activeTab === 'schedules' && <ProgramScheduleManager store={store} onNotify={notify} />}

            {activeTab === 'live-channels' && <LiveChannelsManager store={store} onNotify={notify} />}

            {activeTab === 'shows' && (
              <ShowsManager
                store={store}
                onNavigateToEpisodes={handleNavigateToEpisodes}
                onNotify={notify}
              />
            )}

            {activeTab === 'episodes' && (
              <EpisodesManager store={store} initialShowId={targetEpisodeShowId} onNotify={notify} />
            )}

            {activeTab === 'hero' && <HeroManager store={store} onNotify={notify} />}

            {activeTab === 'events' && <EventsAndSiteManager store={store} onNotify={notify} />}

            {activeTab === 'admins' && <AdminsManager adminUser={adminUser} onNotify={notify} />}

            {activeTab === 'supabase' && <SupabaseSettings store={store} onNotify={notify} />}
          </div>
        </main>
      </div>

      {/* Floating Admin Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl border shadow-2xl flex items-center gap-2.5 text-xs font-medium backdrop-blur-md transition-all ${
            toast.type === 'error'
              ? 'bg-rose-950/90 border-rose-500/40 text-rose-200'
              : toast.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
              : 'bg-neutral-900/95 border-white/15 text-neutral-200'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span className="flex-1">{toast.message}</span>
          <button onClick={() => setToast(null)} className="text-neutral-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
