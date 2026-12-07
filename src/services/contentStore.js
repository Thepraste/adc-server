import { useState, useEffect } from 'react';
import {
  heroShows as defaultHeroShows,
  onNowShows as defaultOnNowShows,
  tvShows as defaultTvShows,
  podcasts as defaultPodcasts,
  comedyShows as defaultComedyShows,
  upcomingEventsShows as defaultUpcomingEventsShows,
  upcomingCrackUpComedyShows as defaultUpcomingCrackUpComedyShows,
  allShows as defaultAllShows,
  CURATED_SHOW_EPISODES as defaultEpisodes,
  resolveEpisodeGroupKey,
} from '../data/episodesData';
import { RADIO_STATIONS as defaultRadioStations, RADIO_SPONSOR_ADS as defaultRadioAds } from '../data/radioData';
import {
  DEFAULT_LIVE_CHANNELS,
  DEFAULT_EVENT_SLIDES,
  DEFAULT_UPCOMING_EVENTS,
  DEFAULT_SITE_SETTINGS,
} from '../data/liveChannelsData';
import {
  CHANNEL_24H_SCHEDULES,
  formatTimeRangeWat,
  minutesToWatLabel,
} from '../data/tvScheduleEngine';
import {
  getSupabaseClient,
  isSupabaseConfigured,
  getSupabaseAdminSession,
  isNetworkFetchError,
} from './supabaseClient';
import { sanitizeMediaUrl, extractYouTubeId } from '../utils/security';

const STORAGE_KEY = 'adc_content_store_v2';
const EVENT_NAME = 'adc_content_updated';
export const SYNC_EVENT_NAME = 'adc_sync_status';

let hasBootHydrated = false;

function categorizeShows(allShowsList) {
  const safeList = Array.isArray(allShowsList) ? allShowsList : [];
  return {
    tvShows: safeList.filter(
      (s) =>
        !s.category?.toLowerCase().includes('comedy') &&
        !s.category?.toLowerCase().includes('event') &&
        !s.isChannel
    ),
    podcasts: safeList.filter(
      (s) =>
        s.category?.toLowerCase().includes('podcast') ||
        s.category?.toLowerCase().includes('talk')
    ),
    comedyShows: safeList.filter((s) => s.category?.toLowerCase().includes('comedy')),
    upcomingEventsShows: safeList.filter((s) => s.category?.toLowerCase().includes('event')),
  };
}

// Helper to build initial seed state
function getInitialSeedData() {
  return {
    heroShows: defaultHeroShows,
    onNowShows: defaultOnNowShows,
    tvShows: defaultTvShows,
    podcasts: defaultPodcasts,
    comedyShows: defaultComedyShows,
    upcomingEventsShows: defaultUpcomingEventsShows,
    upcomingCrackUpComedyShows: defaultUpcomingCrackUpComedyShows,
    allShows: defaultAllShows,
    episodes: defaultEpisodes,
    liveChannels: DEFAULT_LIVE_CHANNELS,
    programSchedules: CHANNEL_24H_SCHEDULES,
    radioStations: defaultRadioStations,
    radioAds: defaultRadioAds,
    events: DEFAULT_UPCOMING_EVENTS,
    eventSlides: DEFAULT_EVENT_SLIDES,
    siteSettings: DEFAULT_SITE_SETTINGS,
    auditLogs: [],
    lastUpdated: new Date().toISOString(),
  };
}

let cachedStore = null;

export function getContentStore() {
  if (cachedStore) return cachedStore;

  if (typeof window === 'undefined') {
    cachedStore = getInitialSeedData();
    return cachedStore;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const seed = getInitialSeedData();
      cachedStore = {
        heroShows: Array.isArray(parsed.heroShows) && parsed.heroShows.length > 0 ? parsed.heroShows : seed.heroShows,
        onNowShows: Array.isArray(parsed.onNowShows) && parsed.onNowShows.length > 0 ? parsed.onNowShows : seed.onNowShows,
        tvShows: Array.isArray(parsed.tvShows) ? parsed.tvShows : seed.tvShows,
        podcasts: Array.isArray(parsed.podcasts) ? parsed.podcasts : seed.podcasts,
        comedyShows: Array.isArray(parsed.comedyShows) ? parsed.comedyShows : seed.comedyShows,
        upcomingEventsShows: Array.isArray(parsed.upcomingEventsShows) ? parsed.upcomingEventsShows : seed.upcomingEventsShows,
        upcomingCrackUpComedyShows: Array.isArray(parsed.upcomingCrackUpComedyShows) ? parsed.upcomingCrackUpComedyShows : seed.upcomingCrackUpComedyShows,
        allShows: Array.isArray(parsed.allShows) && parsed.allShows.length > 0 ? parsed.allShows : seed.allShows,
        episodes: parsed.episodes && typeof parsed.episodes === 'object' ? { ...seed.episodes, ...parsed.episodes } : seed.episodes,
        liveChannels: Array.isArray(parsed.liveChannels) && parsed.liveChannels.length > 0 ? parsed.liveChannels : seed.liveChannels,
        programSchedules:
          parsed.programSchedules && typeof parsed.programSchedules === 'object'
            ? { ...seed.programSchedules, ...parsed.programSchedules }
            : seed.programSchedules,
        radioStations: Array.isArray(parsed.radioStations) && parsed.radioStations.length > 0 ? parsed.radioStations : seed.radioStations,
        radioAds: Array.isArray(parsed.radioAds) ? parsed.radioAds : seed.radioAds,
        events: Array.isArray(parsed.events) ? parsed.events : seed.events,
        eventSlides: Array.isArray(parsed.eventSlides) ? parsed.eventSlides : seed.eventSlides,
        siteSettings: parsed.siteSettings && typeof parsed.siteSettings === 'object'
          ? { ...seed.siteSettings, ...parsed.siteSettings, socialLinks: { ...seed.siteSettings.socialLinks, ...(parsed.siteSettings.socialLinks || {}) } }
          : seed.siteSettings,
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
        lastUpdated: parsed.lastUpdated || new Date().toISOString(),
      };
      return cachedStore;
    }
  } catch (err) {
    console.error('Failed to parse content store from localStorage:', err);
  }

  cachedStore = getInitialSeedData();
  saveContentStore(cachedStore, false);
  return cachedStore;
}

function emitSyncStatus(status) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SYNC_EVENT_NAME, { detail: status }));
  }
}

export function saveContentStore(newStore, syncToCloud = true) {
  cachedStore = {
    ...newStore,
    lastUpdated: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedStore));
      window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: cachedStore }));
    } catch (err) {
      console.error('Failed to save content store to localStorage:', err);
    }
  }

  if (syncToCloud && isSupabaseConfigured()) {
    pushToSupabase(cachedStore)
      .then((res) => {
        if (res && !res.success) {
          emitSyncStatus({ success: false, message: res.message, timestamp: Date.now() });
        } else if (res && res.success) {
          emitSyncStatus({ success: true, message: 'Synced to Supabase Cloud', timestamp: Date.now() });
        }
      })
      .catch((err) => {
        emitSyncStatus({ success: false, message: err.message, timestamp: Date.now() });
      });
  }

  return cachedStore;
}

export function appendAuditLog(section, action, summary, actorEmail = null) {
  const store = getContentStore();
  let actor = actorEmail;
  if (!actor && typeof window !== 'undefined') {
    try {
      const raw = sessionStorage.getItem('adc_admin_session_v2') || localStorage.getItem('adc_admin_session_v2');
      if (raw) {
        actor = JSON.parse(raw)?.email || 'admin';
      }
    } catch {}
  }
  const entry = {
    id: `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    actor: actor || 'admin',
    section,
    action,
    summary,
  };
  const nextLogs = [entry, ...(store.auditLogs || [])].slice(0, 60);
  return nextLogs;
}

export function resetToDefaults() {
  const seed = getInitialSeedData();
  seed.auditLogs = appendAuditLog('System', 'RESET', 'Restored factory default catalog and schedules');
  return saveContentStore(seed, true);
}

function formatSupabaseWriteError(err, tableLabel) {
  const msg = err?.message || String(err);
  if (isNetworkFetchError(err)) {
    return `Unable to reach the cloud database while syncing ${tableLabel}. Check your network connection.`;
  }
  if (
    err?.code === '42501' ||
    msg.toLowerCase().includes('row-level security') ||
    msg.toLowerCase().includes('permission denied')
  ) {
    return `Permission denied on ${tableLabel}: Sign in with an authorized administrator account to save changes.`;
  }
  if (err?.code === '42P01' || msg.toLowerCase().includes('does not exist')) {
    return `Cloud table ${tableLabel} is unavailable.`;
  }
  return `${tableLabel} sync failed: ${msg}`;
}

// Helper to delete a record in Supabase when deleted locally
async function deleteCloudRecord(table, id) {
  if (!isSupabaseConfigured() || !id) return;
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    const session = await getSupabaseAdminSession();
    if (!session.authenticated) return;
    const { error } = await supabase.from(table).delete().eq('id', String(id));
    if (error) {
      emitSyncStatus({ success: false, message: formatSupabaseWriteError(error, table), timestamp: Date.now() });
    }
  } catch (err) {
    console.warn(`Cloud delete notice (${table}):`, err.message);
  }
}

// Push complete local store to all Supabase tables
export async function pushToSupabase(store = getContentStore()) {
  const supabase = getSupabaseClient();
  if (!supabase) return { success: false, message: 'Supabase client not configured.' };

  const session = await getSupabaseAdminSession();
  if (!session.authenticated) {
    return {
      success: false,
      code: 'AUTH_REQUIRED',
      message: 'Cloud write skipped: Sign in as an authorized Supabase Admin user in /admin to push changes.',
    };
  }

  try {
    // 1. Shows
    if (store.allShows && store.allShows.length > 0) {
      const showsRows = store.allShows.map((s, idx) => ({
        id: String(s.id),
        title: s.title || 'Untitled Show',
        category: s.category || 'TV Shows',
        content_type: s.contentType || 'tv',
        episode_group_key: s.episodeGroupKey || resolveEpisodeGroupKey(s),
        image: s.image || '',
        backdrop: s.backdrop || s.image || '',
        poster: s.poster || s.image || '',
        year: parseInt(s.year, 10) || 2026,
        duration: s.duration || '',
        rating: s.rating || '13+',
        match_score: parseInt(s.matchScore, 10) || 95,
        genres: Array.isArray(s.genres) ? s.genres : [],
        description: s.description || '',
        director: s.director || '',
        starring: Array.isArray(s.starring) ? s.starring : [],
        is_original: Boolean(s.isOriginal),
        youtube_id: s.youtubeId || '',
        video_url: s.videoUrl || '',
        display_order: idx,
        is_published: true,
      }));
      const { error } = await supabase.from('adc_shows').upsert(showsRows, { onConflict: 'id' });
      if (error) throw new Error(formatSupabaseWriteError(error, 'adc_shows'));
    }

    // 2. Episodes
    if (store.episodes && typeof store.episodes === 'object') {
      const episodeRows = [];
      Object.entries(store.episodes).forEach(([showKey, list]) => {
        if (!Array.isArray(list)) return;
        list.forEach((ep, idx) => {
          episodeRows.push({
            id: String(ep.id || `${showKey}-ep-${idx}`),
            show_key: String(showKey),
            episode_number: parseInt(ep.episodeNumber, 10) || 1,
            title: ep.title || `Episode ${ep.episodeNumber || idx + 1}`,
            duration: ep.duration || '45m',
            thumbnail: ep.image || ep.backdrop || '',
            video_url: ep.videoUrl || '',
            youtube_id: ep.youtubeId || '',
            description: ep.description || '',
            air_date: ep.airDate || ep.publishedDate || '',
            display_order: idx,
          });
        });
      });
      if (episodeRows.length > 0) {
        const { error } = await supabase.from('adc_episodes').upsert(episodeRows, { onConflict: 'id' });
        if (error) throw new Error(formatSupabaseWriteError(error, 'adc_episodes'));
      }
    }

    // 3. Hero Shows
    if (store.heroShows && store.heroShows.length > 0) {
      const heroRows = store.heroShows.map((h, idx) => ({
        id: String(h.id),
        title: h.title || 'Featured Show',
        category: h.category || 'Spotlight',
        youtube_id: h.youtubeId || '',
        video_url: h.videoUrl || '',
        image: h.image || '',
        backdrop: h.backdrop || h.image || '',
        poster: h.poster || h.image || '',
        description: h.description || '',
        director: h.director || '',
        genres: Array.isArray(h.genres) ? h.genres : [],
        starring: Array.isArray(h.starring) ? h.starring : [],
        duration: h.duration || '',
        rating: h.rating || '13+',
        match_score: parseInt(h.matchScore, 10) || 98,
        display_order: idx,
        is_active: true,
      }));
      const { error } = await supabase.from('adc_hero_shows').upsert(heroRows, { onConflict: 'id' });
      if (error) throw new Error(formatSupabaseWriteError(error, 'adc_hero_shows'));
    }

    // 4. Live TV Channels
    if (store.liveChannels && store.liveChannels.length > 0) {
      const channelRows = store.liveChannels.map((ch, idx) => ({
        id: String(ch.id),
        name: ch.name || ch.channelName || 'Live Channel',
        short_name: ch.shortName || ch.name || '',
        logo_type: ch.logoType || '',
        logo_img: ch.logoImg || ch.image || '',
        category: ch.category || 'Nigeria',
        country: ch.country || 'Nigeria',
        video_id: ch.videoId || ch.youtubeId || '',
        stream_url: ch.streamUrl || '',
        fallback_embed: ch.fallbackEmbed || '',
        official_url: ch.officialUrl || '',
        is_active: ch.isActive !== false,
        display_order: idx,
      }));
      const { error } = await supabase.from('adc_live_channels').upsert(channelRows, { onConflict: 'id' });
      if (error) throw new Error(formatSupabaseWriteError(error, 'adc_live_channels'));
    }

    // 5. 24-Hour Program Schedules
    if (store.programSchedules && typeof store.programSchedules === 'object') {
      const scheduleRows = [];
      Object.entries(store.programSchedules).forEach(([channelId, slots]) => {
        if (!Array.isArray(slots)) return;
        slots.forEach((slot) => {
          const startMin = Math.max(0, Math.min(1439, parseInt(slot.startMinutes, 10) || 0));
          const endMin = Math.max(startMin + 1, Math.min(1440, parseInt(slot.endMinutes, 10) || startMin + 60));
          scheduleRows.push({
            id: String(slot.id || `${channelId}__${startMin}_${endMin}`),
            channel_id: String(channelId),
            start_minutes: startMin,
            end_minutes: endMin,
            time_slot: slot.timeSlot || formatTimeRangeWat(startMin, endMin),
            time_label: slot.time || minutesToWatLabel(startMin),
            duration_span: Number(slot.durationSpan) || Number(((endMin - startMin) / 60).toFixed(2)),
            title: slot.title || 'Live Broadcast',
            description: slot.description || '',
          });
        });
      });

      if (scheduleRows.length > 0) {
        // Clear stale slots per channel cleanly and upsert current schedule
        const { error: delErr } = await supabase.from('adc_program_schedules').delete().neq('id', '__never__');
        if (delErr) throw new Error(formatSupabaseWriteError(delErr, 'adc_program_schedules'));
        const { error: insErr } = await supabase.from('adc_program_schedules').upsert(scheduleRows, { onConflict: 'id' });
        if (insErr) throw new Error(formatSupabaseWriteError(insErr, 'adc_program_schedules'));
      }
    }

    // 6. Radio Stations
    if (store.radioStations && store.radioStations.length > 0) {
      const radioRows = store.radioStations.map((r, idx) => ({
        id: String(r.id),
        name: r.name,
        frequency: r.frequency || '',
        city: r.city || '',
        state: r.state || '',
        country: r.country || 'Nigeria',
        tagline: r.tagline || '',
        category: r.category || '',
        stream_url: r.streamUrl || '',
        backup_stream_url: r.backupStreamUrl || r.streamUrl || '',
        logo: r.logo || '',
        accent_color: r.accentColor || '#1d70b8',
        bg_color: r.bgColor || '',
        current_show: r.currentShow || '',
        host: r.host || '',
        time_slot: r.timeSlot || '',
        description: r.description || '',
        bitrate: r.bitrate || '128 kbps',
        genre: r.genre || '',
        is_live: r.isLive !== false,
        display_order: idx,
      }));
      const { error } = await supabase.from('adc_radio_stations').upsert(radioRows, { onConflict: 'id' });
      if (error) throw new Error(formatSupabaseWriteError(error, 'adc_radio_stations'));
    }

    // 7. Events
    if (store.events && store.events.length > 0) {
      const eventRows = store.events.map((ev, idx) => ({
        id: String(ev.id),
        title: ev.title || 'ADC Event',
        category: ev.category || 'Calabar Carnival',
        city: ev.city || '',
        date: ev.date || '',
        time: ev.time || '',
        venue: ev.venue || '',
        price: ev.price || 'Free',
        ticket_url: ev.ticketUrl || '',
        image: ev.image || '',
        backdrop: ev.backdrop || ev.image || '',
        description: ev.description || '',
        performer_highlights: Array.isArray(ev.performerHighlights) ? ev.performerHighlights : [],
        is_live_streamed: ev.isLiveStreamed !== false,
        display_order: idx,
      }));
      const { error } = await supabase.from('adc_events').upsert(eventRows, { onConflict: 'id' });
      if (error) throw new Error(formatSupabaseWriteError(error, 'adc_events'));
    }

    // 8. Event Hero Slides
    if (store.eventSlides && store.eventSlides.length > 0) {
      const slideRows = store.eventSlides.map((sl, idx) => ({
        id: String(sl.id),
        title: sl.title || 'Event Highlight',
        city: sl.city || '',
        date: sl.date || '',
        venue: sl.venue || '',
        category: sl.category || '',
        video_url: sl.videoUrl || '',
        poster: sl.poster || '',
        description: sl.description || '',
        event_id: sl.eventId || '',
        display_order: idx,
      }));
      const { error } = await supabase.from('adc_event_slides').upsert(slideRows, { onConflict: 'id' });
      if (error) throw new Error(formatSupabaseWriteError(error, 'adc_event_slides'));
    }

    // 9. Site Settings & Radio Sponsor Ads
    const settingsPayload = [
      { key: 'site_settings', value: store.siteSettings || DEFAULT_SITE_SETTINGS },
      { key: 'radio_ads', value: store.radioAds || defaultRadioAds },
    ];
    const { error: settingsErr } = await supabase.from('adc_site_settings').upsert(settingsPayload, { onConflict: 'key' });
    if (settingsErr) throw new Error(formatSupabaseWriteError(settingsErr, 'adc_site_settings'));

    // 10. Audit Log (latest entry)
    if (store.auditLogs && store.auditLogs.length > 0) {
      const latest = store.auditLogs[0];
      await supabase.from('adc_audit_logs').upsert(
        [
          {
            id: latest.id,
            actor_email: latest.actor || session.user.email,
            section: latest.section,
            action: latest.action,
            summary: latest.summary,
          },
        ],
        { onConflict: 'id' }
      );
    }

    return { success: true, message: 'All content, schedules, events, and settings synchronized to Supabase!' };
  } catch (err) {
    console.warn('Supabase sync notice:', err?.message || err);
    return {
      success: false,
      message: isNetworkFetchError(err)
        ? 'Network error: Unable to reach Supabase right now. Your changes are safely saved locally.'
        : err.message,
    };
  }
}

// Pull all content tables from Supabase (public read-only allowed by RLS)
export async function fetchFromSupabase({ silent = false } = {}) {
  const supabase = getSupabaseClient();
  if (!supabase) return { success: false, message: 'Supabase client not configured.' };

  try {
    const [
      showsRes,
      episodesRes,
      heroRes,
      channelsRes,
      schedulesRes,
      radioRes,
      eventsRes,
      slidesRes,
      settingsRes,
    ] = await Promise.all([
      supabase.from('adc_shows').select('*').order('display_order', { ascending: true }),
      supabase.from('adc_episodes').select('*').order('episode_number', { ascending: false }),
      supabase.from('adc_hero_shows').select('*').order('display_order', { ascending: true }),
      supabase.from('adc_live_channels').select('*').order('display_order', { ascending: true }),
      supabase.from('adc_program_schedules').select('*').order('start_minutes', { ascending: true }),
      supabase.from('adc_radio_stations').select('*').order('display_order', { ascending: true }),
      supabase.from('adc_events').select('*').order('display_order', { ascending: true }),
      supabase.from('adc_event_slides').select('*').order('display_order', { ascending: true }),
      supabase.from('adc_site_settings').select('*'),
    ]);

    if (showsRes.error) {
      if (isNetworkFetchError(showsRes.error)) {
        if (!silent) {
          console.warn('Supabase unreachable; using local catalog cache.');
        }
        return {
          success: false,
          isNetworkError: true,
          message: 'Could not reach the cloud database. Running on local catalog cache.',
        };
      }
      if (showsRes.error.code === '42P01' || showsRes.error.message?.includes('does not exist')) {
        return {
          success: false,
          tablesMissing: true,
          message: 'Cloud catalog tables are currently unavailable.',
        };
      }
      if (
        showsRes.error.code === '42501' ||
        showsRes.error.message?.toLowerCase().includes('permission denied')
      ) {
        return {
          success: false,
          tablesMissing: true,
          message: 'Cloud catalog read permission is restricted. Please verify database access policies.',
        };
      }
      return { success: false, message: showsRes.error.message };
    }

    const current = getContentStore();
    const updated = { ...current };
    let recordsLoaded = 0;

    if (showsRes.data && showsRes.data.length > 0) {
      recordsLoaded += showsRes.data.length;
      const mappedShows = showsRes.data.map((row) => ({
        id: row.id,
        title: row.title,
        category: row.category,
        contentType: row.content_type || 'tv',
        episodeGroupKey: row.episode_group_key || undefined,
        image: row.image,
        backdrop: row.backdrop || row.image,
        poster: row.poster || row.image,
        year: row.year,
        duration: row.duration,
        rating: row.rating,
        matchScore: row.match_score,
        genres: Array.isArray(row.genres) ? row.genres : [],
        description: row.description,
        director: row.director,
        starring: Array.isArray(row.starring) ? row.starring : [],
        isOriginal: Boolean(row.is_original),
        youtubeId: row.youtube_id,
        youtubeUrl: row.youtube_id ? `https://www.youtube.com/watch?v=${row.youtube_id}` : '',
        videoUrl: row.video_url,
      }));
      updated.allShows = mappedShows;
      const cats = categorizeShows(mappedShows);
      updated.tvShows = cats.tvShows;
      updated.podcasts = cats.podcasts;
      updated.comedyShows = cats.comedyShows;
      updated.upcomingEventsShows = cats.upcomingEventsShows;
    }

    if (episodesRes.data && episodesRes.data.length > 0) {
      recordsLoaded += episodesRes.data.length;
      const grouped = {};
      episodesRes.data.forEach((row) => {
        const key = row.show_key || 'morning-brew';
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push({
          id: row.id,
          episodeNumber: row.episode_number || 1,
          title: row.title,
          duration: row.duration || '45m',
          image: row.thumbnail || '',
          backdrop: row.thumbnail || '',
          videoUrl: row.video_url || '',
          youtubeId: row.youtube_id || '',
          youtubeUrl: row.youtube_id ? `https://www.youtube.com/watch?v=${row.youtube_id}` : '',
          description: row.description || '',
          airDate: row.air_date || '',
        });
      });
      updated.episodes = { ...current.episodes, ...grouped };
    }

    if (heroRes.data && heroRes.data.length > 0) {
      recordsLoaded += heroRes.data.length;
      updated.heroShows = heroRes.data.map((row) => ({
        id: row.id,
        title: row.title,
        category: row.category,
        youtubeId: row.youtube_id,
        youtubeUrl: row.youtube_id ? `https://www.youtube.com/watch?v=${row.youtube_id}` : '',
        videoUrl: row.video_url,
        image: row.image,
        backdrop: row.backdrop || row.image,
        poster: row.poster || row.image,
        description: row.description,
        director: row.director || '',
        genres: Array.isArray(row.genres) ? row.genres : [],
        starring: Array.isArray(row.starring) ? row.starring : [],
        duration: row.duration,
        rating: row.rating,
        matchScore: row.match_score,
      }));
    }

    if (channelsRes.data && channelsRes.data.length > 0) {
      recordsLoaded += channelsRes.data.length;
      updated.liveChannels = channelsRes.data.map((row) => ({
        id: row.id,
        name: row.name,
        shortName: row.short_name || row.name,
        logoType: row.logo_type || '',
        logoImg: row.logo_img || '',
        category: row.category || 'Nigeria',
        country: row.country || 'Nigeria',
        videoId: row.video_id || '',
        streamUrl: row.stream_url || '',
        fallbackEmbed: row.fallback_embed || '',
        officialUrl: row.official_url || '',
        isActive: row.is_active !== false,
      }));
    }

    if (schedulesRes.data && schedulesRes.data.length > 0) {
      recordsLoaded += schedulesRes.data.length;
      const schedMap = { ...current.programSchedules };
      const remoteByChannel = {};
      schedulesRes.data.forEach((row) => {
        if (!remoteByChannel[row.channel_id]) remoteByChannel[row.channel_id] = [];
        remoteByChannel[row.channel_id].push({
          id: row.id,
          startMinutes: row.start_minutes,
          endMinutes: row.end_minutes,
          timeSlot: row.time_slot || formatTimeRangeWat(row.start_minutes, row.end_minutes),
          time: row.time_label || minutesToWatLabel(row.start_minutes),
          durationSpan: Number(row.duration_span) || 1,
          title: row.title,
          description: row.description || '',
        });
      });
      Object.entries(remoteByChannel).forEach(([chId, list]) => {
        schedMap[chId] = list.sort((a, b) => a.startMinutes - b.startMinutes);
      });
      updated.programSchedules = schedMap;
    }

    if (radioRes.data && radioRes.data.length > 0) {
      recordsLoaded += radioRes.data.length;
      updated.radioStations = radioRes.data.map((row) => ({
        id: row.id,
        name: row.name,
        frequency: row.frequency,
        city: row.city,
        state: row.state || '',
        country: row.country || 'Nigeria',
        tagline: row.tagline || '',
        category: row.category || '',
        streamUrl: row.stream_url,
        backupStreamUrl: row.backup_stream_url || row.stream_url,
        logo: row.logo,
        accentColor: row.accent_color || '#1d70b8',
        bgColor: row.bg_color || 'from-blue-950 to-slate-900',
        currentShow: row.current_show,
        host: row.host,
        timeSlot: row.time_slot || '',
        description: row.description || '',
        bitrate: row.bitrate || '128 kbps',
        genre: row.genre,
        isLive: row.is_live !== false,
      }));
    }

    if (eventsRes.data && eventsRes.data.length > 0) {
      recordsLoaded += eventsRes.data.length;
      updated.events = eventsRes.data.map((row) => ({
        id: row.id,
        title: row.title,
        category: row.category || 'Calabar Carnival',
        city: row.city || '',
        date: row.date,
        time: row.time || '',
        venue: row.venue || '',
        price: row.price || 'Free',
        ticketUrl: row.ticket_url || '',
        image: row.image || '',
        backdrop: row.backdrop || row.image || '',
        description: row.description || '',
        performerHighlights: Array.isArray(row.performer_highlights) ? row.performer_highlights : [],
        isLiveStreamed: row.is_live_streamed !== false,
      }));
    }

    if (slidesRes.data && slidesRes.data.length > 0) {
      recordsLoaded += slidesRes.data.length;
      updated.eventSlides = slidesRes.data.map((row) => ({
        id: row.id,
        title: row.title,
        city: row.city || '',
        date: row.date || '',
        venue: row.venue || '',
        category: row.category || '',
        videoUrl: row.video_url || '',
        poster: row.poster || '',
        description: row.description || '',
        eventId: row.event_id || '',
      }));
    }

    if (settingsRes.data && settingsRes.data.length > 0) {
      settingsRes.data.forEach((row) => {
        if (row.key === 'site_settings' && row.value && typeof row.value === 'object') {
          updated.siteSettings = { ...DEFAULT_SITE_SETTINGS, ...row.value };
        }
        if (row.key === 'radio_ads' && Array.isArray(row.value)) {
          updated.radioAds = row.value;
        }
      });
    }

    if (recordsLoaded > 0) {
      saveContentStore(updated, false);
    }

    return {
      success: true,
      recordsLoaded,
      isEmptyCloud: recordsLoaded === 0,
      message:
        recordsLoaded > 0
          ? `Synchronized ${recordsLoaded} records from cloud.`
          : 'Cloud tables are connected and currently empty.',
    };
  } catch (err) {
    if (!silent) {
      console.warn('Supabase fetch notice:', err?.message || err);
    }
    return {
      success: false,
      isNetworkError: isNetworkFetchError(err),
      message: isNetworkFetchError(err)
        ? 'Could not reach Supabase (network error or paused project). Running on local catalog cache.'
        : err.message,
    };
  }
}

export async function hydrateFromSupabaseOnBoot() {
  if (hasBootHydrated || !isSupabaseConfigured()) return;
  hasBootHydrated = true;
  await fetchFromSupabase({ silent: true });
}

export function useContentStore() {
  const [store, setStore] = useState(getContentStore);

  useEffect(() => {
    const handleUpdate = (e) => {
      setStore(e.detail || getContentStore());
    };
    window.addEventListener(EVENT_NAME, handleUpdate);
    return () => {
      window.removeEventListener(EVENT_NAME, handleUpdate);
    };
  }, []);

  return store;
}

// ========================
// CRUD Operations
// ========================

// 1. Shows
export function upsertShow(showData) {
  const store = getContentStore();
  const id = showData.id || `adc-show-${Date.now().toString(36)}`;
  const ytClean = extractYouTubeId(showData.youtubeId || '');
  const completeShow = {
    ...showData,
    id,
    title: (showData.title || 'Untitled Show').trim(),
    youtubeId: ytClean,
    youtubeUrl: ytClean ? `https://www.youtube.com/watch?v=${ytClean}` : '',
    videoUrl: sanitizeMediaUrl(showData.videoUrl || ''),
    image: sanitizeMediaUrl(showData.image || '') || '/images/hero/lifestyle-thumb.png',
    backdrop: sanitizeMediaUrl(showData.backdrop || showData.image || '') || '/images/hero/lifestyle-thumb.png',
    poster: sanitizeMediaUrl(showData.poster || showData.image || '') || '/images/hero/lifestyle-thumb.png',
    episodeGroupKey: showData.episodeGroupKey || resolveEpisodeGroupKey({ ...showData, id }),
    year: parseInt(showData.year, 10) || 2026,
    matchScore: parseInt(showData.matchScore, 10) || 98,
    genres: Array.isArray(showData.genres)
      ? showData.genres
      : typeof showData.genres === 'string'
      ? showData.genres.split(',').map((g) => g.trim()).filter(Boolean)
      : [],
    starring: Array.isArray(showData.starring)
      ? showData.starring
      : typeof showData.starring === 'string'
      ? showData.starring.split(',').map((s) => s.trim()).filter(Boolean)
      : [],
  };

  const existingIndex = store.allShows.findIndex((s) => s.id === id);
  const newAllShows = [...store.allShows];
  if (existingIndex >= 0) {
    newAllShows[existingIndex] = completeShow;
  } else {
    newAllShows.unshift(completeShow);
  }

  const cats = categorizeShows(newAllShows);
  const newStore = {
    ...store,
    allShows: newAllShows,
    ...cats,
    auditLogs: appendAuditLog('Shows', existingIndex >= 0 ? 'UPDATE' : 'CREATE', `${completeShow.title} (${id})`),
  };

  saveContentStore(newStore, true);
  return completeShow;
}

export function deleteShow(showId) {
  const store = getContentStore();
  const target = store.allShows.find((s) => s.id === showId);
  const newAllShows = store.allShows.filter((s) => s.id !== showId);
  const newHeroShows = store.heroShows.filter((s) => s.id !== showId);
  const cats = categorizeShows(newAllShows);

  const newStore = {
    ...store,
    allShows: newAllShows,
    heroShows: newHeroShows,
    ...cats,
    auditLogs: appendAuditLog('Shows', 'DELETE', `Removed ${target?.title || showId}`),
  };

  saveContentStore(newStore, true);
  deleteCloudRecord('adc_shows', showId);
}

// 2. Episodes (Canonical show key resolution)
export function getEpisodesForShow(showOrKey) {
  const store = getContentStore();
  if (!showOrKey) return [];

  if (typeof showOrKey === 'object') {
    const key = resolveEpisodeGroupKey(showOrKey);
    return store.episodes[showOrKey.id] || store.episodes[key] || [];
  }

  const target = String(showOrKey).toLowerCase();
  if (store.episodes[showOrKey]) return store.episodes[showOrKey];
  if (store.episodes[target]) return store.episodes[target];

  const entry = Object.entries(store.episodes).find(
    ([key]) => key.toLowerCase() === target || target.includes(key.toLowerCase())
  );
  return entry ? entry[1] : [];
}

export function upsertEpisode(showKey, episodeData) {
  const store = getContentStore();
  const epId = episodeData.id || `ep-${Date.now().toString(36)}`;
  const ytClean = extractYouTubeId(episodeData.youtubeId || '');
  const fallbackThumb = ytClean ? `https://img.youtube.com/vi/${ytClean}/hqdefault.jpg` : '';
  const safeImage = sanitizeMediaUrl(episodeData.image || '') || fallbackThumb;

  const completeEpisode = {
    ...episodeData,
    id: epId,
    title: (episodeData.title || 'Untitled Episode').trim(),
    episodeNumber: parseInt(episodeData.episodeNumber, 10) || 1,
    youtubeId: ytClean,
    youtubeUrl: ytClean ? `https://www.youtube.com/watch?v=${ytClean}` : '',
    videoUrl: sanitizeMediaUrl(episodeData.videoUrl || ''),
    image: safeImage,
    backdrop: sanitizeMediaUrl(episodeData.backdrop || '') || safeImage,
  };

  const currentList = store.episodes[showKey] ? [...store.episodes[showKey]] : [];
  const idx = currentList.findIndex((ep) => ep.id === epId);
  if (idx >= 0) {
    currentList[idx] = completeEpisode;
  } else {
    currentList.unshift(completeEpisode);
  }

  currentList.sort((a, b) => (b.episodeNumber || 0) - (a.episodeNumber || 0));

  const newStore = {
    ...store,
    episodes: {
      ...store.episodes,
      [showKey]: currentList,
    },
    auditLogs: appendAuditLog('Episodes', idx >= 0 ? 'UPDATE' : 'CREATE', `${showKey}: Ep ${completeEpisode.episodeNumber} - ${completeEpisode.title}`),
  };

  saveContentStore(newStore, true);
  return completeEpisode;
}

export function deleteEpisode(showKey, episodeId) {
  const store = getContentStore();
  if (!store.episodes[showKey]) return;

  const currentList = store.episodes[showKey].filter((ep) => ep.id !== episodeId);
  const newStore = {
    ...store,
    episodes: {
      ...store.episodes,
      [showKey]: currentList,
    },
    auditLogs: appendAuditLog('Episodes', 'DELETE', `Removed episode ${episodeId} from ${showKey}`),
  };

  saveContentStore(newStore, true);
  deleteCloudRecord('adc_episodes', episodeId);
}

// 3. Hero Banners
export function upsertHeroBanner(bannerData) {
  const store = getContentStore();
  const id = bannerData.id || `hero-${Date.now().toString(36)}`;
  const ytClean = extractYouTubeId(bannerData.youtubeId || '');
  const safeImage = sanitizeMediaUrl(bannerData.image || '') || '/images/hero/morning-brew-1920x864.png';

  const completeBanner = {
    ...bannerData,
    id,
    title: (bannerData.title || 'Featured Spotlight').trim(),
    youtubeId: ytClean,
    youtubeUrl: ytClean ? `https://www.youtube.com/watch?v=${ytClean}` : '',
    videoUrl: sanitizeMediaUrl(bannerData.videoUrl || ''),
    image: safeImage,
    backdrop: sanitizeMediaUrl(bannerData.backdrop || '') || safeImage,
    poster: sanitizeMediaUrl(bannerData.poster || '') || safeImage,
    matchScore: parseInt(bannerData.matchScore, 10) || 98,
    genres: Array.isArray(bannerData.genres)
      ? bannerData.genres
      : typeof bannerData.genres === 'string'
      ? bannerData.genres.split(',').map((g) => g.trim()).filter(Boolean)
      : [],
    starring: Array.isArray(bannerData.starring)
      ? bannerData.starring
      : typeof bannerData.starring === 'string'
      ? bannerData.starring.split(',').map((s) => s.trim()).filter(Boolean)
      : [],
  };

  const currentList = [...store.heroShows];
  const idx = currentList.findIndex((b) => b.id === id);
  if (idx >= 0) {
    currentList[idx] = completeBanner;
  } else {
    currentList.push(completeBanner);
  }

  const newStore = {
    ...store,
    heroShows: currentList,
    auditLogs: appendAuditLog('Hero', idx >= 0 ? 'UPDATE' : 'CREATE', completeBanner.title),
  };

  saveContentStore(newStore, true);
  return completeBanner;
}

export function deleteHeroBanner(bannerId) {
  const store = getContentStore();
  const currentList = store.heroShows.filter((b) => b.id !== bannerId);
  const newStore = {
    ...store,
    heroShows: currentList,
    auditLogs: appendAuditLog('Hero', 'DELETE', `Removed hero banner ${bannerId}`),
  };
  saveContentStore(newStore, true);
  deleteCloudRecord('adc_hero_shows', bannerId);
}

export function reorderHeroBanners(reorderedList) {
  const store = getContentStore();
  const newStore = {
    ...store,
    heroShows: reorderedList,
    auditLogs: appendAuditLog('Hero', 'REORDER', `Reordered ${reorderedList.length} hero banners`),
  };
  saveContentStore(newStore, true);
}

// 4. Radio Stations & Sponsor Ads
export function upsertRadioStation(stationData) {
  const store = getContentStore();
  const id = stationData.id || `radio-${Date.now().toString(36)}`;
  const completeStation = {
    ...stationData,
    id,
    name: (stationData.name || 'Radio Station').trim(),
    streamUrl: sanitizeMediaUrl(stationData.streamUrl || '', false),
    backupStreamUrl: sanitizeMediaUrl(stationData.backupStreamUrl || stationData.streamUrl || '', false),
    logo: sanitizeMediaUrl(stationData.logo || '') || '/images/channels/coolfm.svg',
  };

  const currentList = [...store.radioStations];
  const idx = currentList.findIndex((r) => r.id === id);
  if (idx >= 0) {
    currentList[idx] = completeStation;
  } else {
    currentList.push(completeStation);
  }

  const newStore = {
    ...store,
    radioStations: currentList,
    auditLogs: appendAuditLog('Radio', idx >= 0 ? 'UPDATE' : 'CREATE', completeStation.name),
  };

  saveContentStore(newStore, true);
  return completeStation;
}

export function deleteRadioStation(stationId) {
  const store = getContentStore();
  const currentList = store.radioStations.filter((r) => r.id !== stationId);
  const newStore = {
    ...store,
    radioStations: currentList,
    auditLogs: appendAuditLog('Radio', 'DELETE', `Removed station ${stationId}`),
  };
  saveContentStore(newStore, true);
  deleteCloudRecord('adc_radio_stations', stationId);
}

export function upsertRadioAd(adData) {
  const store = getContentStore();
  const id = adData.id || `ad-${Date.now().toString(36)}`;
  const completeAd = {
    ...adData,
    id,
    title: (adData.title || 'Sponsor Ad').trim(),
    imageUrl: sanitizeMediaUrl(adData.imageUrl || ''),
    videoUrl: sanitizeMediaUrl(adData.videoUrl || ''),
    qrUrl: sanitizeMediaUrl(adData.qrUrl || '', false) || 'https://africandiasporachannels.com',
  };

  const currentList = [...(store.radioAds || [])];
  const idx = currentList.findIndex((a) => a.id === id);
  if (idx >= 0) {
    currentList[idx] = completeAd;
  } else {
    currentList.push(completeAd);
  }

  const newStore = {
    ...store,
    radioAds: currentList,
    auditLogs: appendAuditLog('Radio Ads', idx >= 0 ? 'UPDATE' : 'CREATE', completeAd.title),
  };

  saveContentStore(newStore, true);
  return completeAd;
}

export function deleteRadioAd(adId) {
  const store = getContentStore();
  const currentList = (store.radioAds || []).filter((a) => a.id !== adId);
  const newStore = {
    ...store,
    radioAds: currentList,
    auditLogs: appendAuditLog('Radio Ads', 'DELETE', `Removed sponsor ad ${adId}`),
  };
  saveContentStore(newStore, true);
}

// 5. Live Channels (manages both liveChannels guide and On Now Home row)
export function upsertLiveChannel(channelData) {
  const store = getContentStore();
  const id = channelData.id || `channel-${Date.now().toString(36)}`;
  const ytClean = extractYouTubeId(channelData.videoId || channelData.youtubeId || '');
  const safeLogo = sanitizeMediaUrl(channelData.logoImg || channelData.image || '') || '/images/channels/channelstv.png';
  const name = (channelData.name || channelData.channelName || channelData.title || 'Live Channel').trim();

  const completeChannel = {
    ...channelData,
    id,
    name,
    shortName: (channelData.shortName || name).trim(),
    videoId: ytClean,
    youtubeId: ytClean,
    streamUrl: sanitizeMediaUrl(channelData.streamUrl || '', false),
    fallbackEmbed: sanitizeMediaUrl(channelData.fallbackEmbed || '', false),
    officialUrl: sanitizeMediaUrl(channelData.officialUrl || '', false),
    logoImg: safeLogo,
    category: channelData.category || 'Nigeria',
    country: channelData.country || 'Nigeria',
    isActive: channelData.isActive !== false,
  };

  const currentLive = [...(store.liveChannels || [])];
  const liveIdx = currentLive.findIndex((c) => c.id === id);
  if (liveIdx >= 0) {
    currentLive[liveIdx] = completeChannel;
  } else {
    currentLive.push(completeChannel);
  }

  // Also sync matching entry in onNowShows for Home page "On Now" row
  const onNowItem = {
    id,
    title: name,
    channelName: name,
    category: 'Live TV',
    contentType: 'tv',
    isChannel: true,
    isLive: true,
    duration: 'LIVE NOW',
    rating: channelData.rating || 'PG',
    youtubeId: ytClean,
    youtubeUrl: ytClean ? `https://www.youtube.com/watch?v=${ytClean}` : '',
    streamUrl: completeChannel.streamUrl,
    image: safeLogo,
    backdrop: safeLogo,
    logoImg: safeLogo,
    description: channelData.description || `${name} 24/7 Live Broadcast`,
  };

  const currentOnNow = [...(store.onNowShows || [])];
  const onNowIdx = currentOnNow.findIndex((c) => c.id === id);
  if (onNowIdx >= 0) {
    currentOnNow[onNowIdx] = { ...currentOnNow[onNowIdx], ...onNowItem };
  } else {
    currentOnNow.push(onNowItem);
  }

  const newStore = {
    ...store,
    liveChannels: currentLive,
    onNowShows: currentOnNow,
    auditLogs: appendAuditLog('Live TV', liveIdx >= 0 ? 'UPDATE' : 'CREATE', name),
  };

  saveContentStore(newStore, true);
  return completeChannel;
}

export function deleteLiveChannel(channelId) {
  const store = getContentStore();
  const target = (store.liveChannels || []).find((c) => c.id === channelId);
  const newStore = {
    ...store,
    liveChannels: (store.liveChannels || []).filter((c) => c.id !== channelId),
    onNowShows: (store.onNowShows || []).filter((c) => c.id !== channelId),
    auditLogs: appendAuditLog('Live TV', 'DELETE', `Removed ${target?.name || channelId}`),
  };
  saveContentStore(newStore, true);
  deleteCloudRecord('adc_live_channels', channelId);
}

// 6. 24-Hour WAT TV Program Schedules
export function saveChannelSchedule(channelId, rawSlots) {
  if (!channelId) return { success: false, message: 'Channel ID is required.' };
  const normalized = (rawSlots || []).map((slot, idx) => {
    const startMinutes = parseInt(slot.startMinutes, 10);
    const endMinutes = parseInt(slot.endMinutes, 10);
    return {
      id: slot.id || `${channelId}__${startMinutes}_${endMinutes}_${idx}`,
      startMinutes,
      endMinutes,
      timeSlot: formatTimeRangeWat(startMinutes, endMinutes),
      time: minutesToWatLabel(startMinutes),
      durationSpan: Number(((endMinutes - startMinutes) / 60).toFixed(2)),
      title: (slot.title || '').trim(),
      description: (slot.description || '').trim(),
    };
  });

  // Validate boundaries & titles
  for (const s of normalized) {
    if (!s.title) {
      return { success: false, message: 'Every program slot must have a title.' };
    }
    if (Number.isNaN(s.startMinutes) || Number.isNaN(s.endMinutes) || s.startMinutes < 0 || s.endMinutes > 1440 || s.startMinutes >= s.endMinutes) {
      return { success: false, message: `Invalid time range for "${s.title}". Start time must be before end time within 00:00–24:00.` };
    }
  }

  // Sort chronologically and check overlaps
  normalized.sort((a, b) => a.startMinutes - b.startMinutes);
  for (let i = 1; i < normalized.length; i++) {
    const prev = normalized[i - 1];
    const curr = normalized[i];
    if (curr.startMinutes < prev.endMinutes) {
      return {
        success: false,
        message: `Time overlap detected between "${prev.title}" (${prev.timeSlot}) and "${curr.title}" (${curr.timeSlot}).`,
      };
    }
  }

  const store = getContentStore();
  const newStore = {
    ...store,
    programSchedules: {
      ...(store.programSchedules || {}),
      [channelId]: normalized,
    },
    auditLogs: appendAuditLog('Schedules', 'UPDATE', `Updated ${normalized.length} WAT slots for ${channelId}`),
  };

  saveContentStore(newStore, true);
  return { success: true, slots: normalized };
}

export function resetChannelScheduleToDefault(channelId) {
  const defaultSlots = CHANNEL_24H_SCHEDULES[channelId] || CHANNEL_24H_SCHEDULES['channels-tv'];
  const store = getContentStore();
  const newStore = {
    ...store,
    programSchedules: {
      ...(store.programSchedules || {}),
      [channelId]: defaultSlots,
    },
    auditLogs: appendAuditLog('Schedules', 'RESET', `Restored default WAT schedule for ${channelId}`),
  };
  saveContentStore(newStore, true);
  return defaultSlots;
}

// 7. Events & Event Slides
export function upsertEvent(eventData) {
  const store = getContentStore();
  const id = eventData.id || `event-${Date.now().toString(36)}`;
  const safeImage = sanitizeMediaUrl(eventData.image || '') || '/images/1st-dryrun.png';
  const completeEvent = {
    ...eventData,
    id,
    title: (eventData.title || 'Untitled Event').trim(),
    ticketUrl: sanitizeMediaUrl(eventData.ticketUrl || '', false),
    image: safeImage,
    backdrop: sanitizeMediaUrl(eventData.backdrop || '') || safeImage,
    performerHighlights: Array.isArray(eventData.performerHighlights)
      ? eventData.performerHighlights
      : typeof eventData.performerHighlights === 'string'
      ? eventData.performerHighlights.split(',').map((p) => p.trim()).filter(Boolean)
      : [],
    isLiveStreamed: eventData.isLiveStreamed !== false,
  };

  const currentList = [...(store.events || [])];
  const idx = currentList.findIndex((e) => e.id === id);
  if (idx >= 0) {
    currentList[idx] = completeEvent;
  } else {
    currentList.unshift(completeEvent);
  }

  const newStore = {
    ...store,
    events: currentList,
    auditLogs: appendAuditLog('Events', idx >= 0 ? 'UPDATE' : 'CREATE', completeEvent.title),
  };
  saveContentStore(newStore, true);
  return completeEvent;
}

export function deleteEvent(eventId) {
  const store = getContentStore();
  const newStore = {
    ...store,
    events: (store.events || []).filter((e) => e.id !== eventId),
    auditLogs: appendAuditLog('Events', 'DELETE', `Removed event ${eventId}`),
  };
  saveContentStore(newStore, true);
  deleteCloudRecord('adc_events', eventId);
}

export function upsertEventSlide(slideData) {
  const store = getContentStore();
  const id = slideData.id || `slide-${Date.now().toString(36)}`;
  const completeSlide = {
    ...slideData,
    id,
    title: (slideData.title || 'Event Video Teaser').trim(),
    videoUrl: sanitizeMediaUrl(slideData.videoUrl || ''),
    poster: sanitizeMediaUrl(slideData.poster || '') || '/images/1st-dryrun.png',
  };

  const currentList = [...(store.eventSlides || [])];
  const idx = currentList.findIndex((s) => s.id === id);
  if (idx >= 0) {
    currentList[idx] = completeSlide;
  } else {
    currentList.push(completeSlide);
  }

  const newStore = {
    ...store,
    eventSlides: currentList,
    auditLogs: appendAuditLog('Event Slides', idx >= 0 ? 'UPDATE' : 'CREATE', completeSlide.title),
  };
  saveContentStore(newStore, true);
  return completeSlide;
}

export function deleteEventSlide(slideId) {
  const store = getContentStore();
  const newStore = {
    ...store,
    eventSlides: (store.eventSlides || []).filter((s) => s.id !== slideId),
    auditLogs: appendAuditLog('Event Slides', 'DELETE', `Removed event slide ${slideId}`),
  };
  saveContentStore(newStore, true);
  deleteCloudRecord('adc_event_slides', slideId);
}

// 8. Site Settings (Contact emails, Offices, Footer social links & copyright)
export function saveSiteSettings(settingsData) {
  const store = getContentStore();
  const cleanSocial = {
    youtube: sanitizeMediaUrl(settingsData.socialLinks?.youtube || '', false),
    facebook: sanitizeMediaUrl(settingsData.socialLinks?.facebook || '', false),
    instagram: sanitizeMediaUrl(settingsData.socialLinks?.instagram || '', false),
    tiktok: sanitizeMediaUrl(settingsData.socialLinks?.tiktok || '', false),
  };

  const completeSettings = {
    ...DEFAULT_SITE_SETTINGS,
    ...store.siteSettings,
    ...settingsData,
    offices: Array.isArray(settingsData.offices)
      ? settingsData.offices
      : typeof settingsData.offices === 'string'
      ? settingsData.offices.split(',').map((o) => o.trim()).filter(Boolean)
      : DEFAULT_SITE_SETTINGS.offices,
    socialLinks: cleanSocial,
  };

  const newStore = {
    ...store,
    siteSettings: completeSettings,
    auditLogs: appendAuditLog('Site Settings', 'UPDATE', 'Updated contact emails, offices, and footer social links'),
  };
  saveContentStore(newStore, true);
  return completeSettings;
}

// 9. Backup & Restore
export function exportBackupJSON() {
  const store = getContentStore();
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(store, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `adc-catalog-backup-${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

function sanitizeBackupMedia(merged) {
  const safeShowList = (list) =>
    Array.isArray(list)
      ? list.map((item) => ({
          ...item,
          image: sanitizeMediaUrl(item?.image || '', { allowRelative: true }),
          backdrop: sanitizeMediaUrl(item?.backdrop || '', { allowRelative: true }),
          poster: sanitizeMediaUrl(item?.poster || '', { allowRelative: true }),
          videoUrl: sanitizeMediaUrl(item?.videoUrl || '', { allowRelative: true }),
        }))
      : [];

  const nextEpisodes = {};
  if (merged.episodes && typeof merged.episodes === 'object') {
    Object.entries(merged.episodes).forEach(([key, eps]) => {
      if (Array.isArray(eps)) {
        nextEpisodes[key] = eps.map((ep) => ({
          ...ep,
          image: sanitizeMediaUrl(ep?.image || '', { allowRelative: true }),
          backdrop: sanitizeMediaUrl(ep?.backdrop || '', { allowRelative: true }),
          videoUrl: sanitizeMediaUrl(ep?.videoUrl || '', { allowRelative: true }),
        }));
      }
    });
  }

  const nextSocial = {};
  if (merged.siteSettings?.socialLinks && typeof merged.siteSettings.socialLinks === 'object') {
    Object.entries(merged.siteSettings.socialLinks).forEach(([k, val]) => {
      nextSocial[k] = sanitizeMediaUrl(val || '', { allowRelative: false });
    });
  }

  const allShowsClean = safeShowList(merged.allShows);
  const cats = categorizeShows(allShowsClean);

  return {
    ...merged,
    allShows: allShowsClean,
    ...cats,
    heroShows: safeShowList(merged.heroShows),
    episodes: nextEpisodes,
    liveChannels: Array.isArray(merged.liveChannels)
      ? merged.liveChannels.map((ch) => ({
          ...ch,
          logoImg: sanitizeMediaUrl(ch?.logoImg || '', { allowRelative: true }),
          streamUrl: sanitizeMediaUrl(ch?.streamUrl || '', { allowRelative: false }),
          fallbackEmbed: sanitizeMediaUrl(ch?.fallbackEmbed || '', { allowRelative: false }),
          officialUrl: sanitizeMediaUrl(ch?.officialUrl || '', { allowRelative: false }),
        }))
      : [],
    radioStations: Array.isArray(merged.radioStations)
      ? merged.radioStations.map((st) => ({
          ...st,
          logo: sanitizeMediaUrl(st?.logo || '', { allowRelative: true }),
          streamUrl: sanitizeMediaUrl(st?.streamUrl || '', { allowRelative: false }),
          backupStreamUrl: sanitizeMediaUrl(st?.backupStreamUrl || '', { allowRelative: false }),
        }))
      : [],
    radioAds: Array.isArray(merged.radioAds)
      ? merged.radioAds.map((ad) => ({
          ...ad,
          ctaUrl: sanitizeMediaUrl(ad?.ctaUrl || '', { allowRelative: false }),
          image: sanitizeMediaUrl(ad?.image || '', { allowRelative: true }),
        }))
      : [],
    events: Array.isArray(merged.events)
      ? merged.events.map((ev) => ({
          ...ev,
          image: sanitizeMediaUrl(ev?.image || '', { allowRelative: true }),
          backdrop: sanitizeMediaUrl(ev?.backdrop || '', { allowRelative: true }),
          ticketUrl: sanitizeMediaUrl(ev?.ticketUrl || '', { allowRelative: false }),
        }))
      : [],
    eventSlides: Array.isArray(merged.eventSlides)
      ? merged.eventSlides.map((sl) => ({
          ...sl,
          videoUrl: sanitizeMediaUrl(sl?.videoUrl || '', { allowRelative: true }),
          poster: sanitizeMediaUrl(sl?.poster || '', { allowRelative: true }),
        }))
      : [],
    siteSettings: {
      ...DEFAULT_SITE_SETTINGS,
      ...(merged.siteSettings || {}),
      socialLinks: {
        ...DEFAULT_SITE_SETTINGS.socialLinks,
        ...nextSocial,
      },
    },
  };
}

export function importBackupJSON(jsonString) {
  try {
    const parsed = JSON.parse(jsonString);
    if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON format');
    const seed = getInitialSeedData();
    const merged = sanitizeBackupMedia({
      ...seed,
      ...parsed,
    });
    merged.auditLogs = appendAuditLog('Backup', 'RESTORE', 'Restored catalog from JSON backup');
    saveContentStore(merged, true);
    return { success: true, message: 'Backup successfully restored!' };
  } catch (err) {
    return { success: false, message: err.message || 'Failed to restore backup' };
  }
}
