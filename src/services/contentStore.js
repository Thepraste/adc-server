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

export const SHOW_CATEGORIES = [
  'TV Shows',
  'Popular TV Shows',
  'Podcasts & Talk Shows',
  'Podcasts',
  'Comedy',
  'Upcoming Events',
  'Upcoming Crack Up Comedy',
];

export const LIVE_CHANNEL_ON_NOW_ID_MAP = {
  'carnival-calabar-tv': 'on-now-cctv',
  'leased-channel': 'on-now-leased-channel',
  'crbc': 'on-now-crbc',
  'channels-tv': 'on-now-channels-tv',
  'arise-news': 'on-now-arise-news',
  'tvc-news': 'on-now-tvc-news',
  'silverbird-tv': 'on-now-silverbird',
  'wazobia-max': 'on-now-wazobia',
  'news-central': 'on-now-news-central',
  'trust-tv': 'on-now-trust-tv',
};

const ON_NOW_TO_CHANNEL_ID_MAP = Object.fromEntries(
  Object.entries(LIVE_CHANNEL_ON_NOW_ID_MAP).map(([chId, onNowId]) => [onNowId, chId])
);

function isLiveChannelShowItem(item) {
  if (!item) return false;
  const cat = (item.category || '').toLowerCase();
  const idLower = (item.id || '').toLowerCase();
  return Boolean(item.isChannel || cat === 'live tv' || idLower.startsWith('on-now-'));
}

export function deriveOnNowShowsFromLiveChannels(liveChannels = [], existingOnNow = defaultOnNowShows) {
  const safeChannels = Array.isArray(liveChannels) ? liveChannels : [];
  const basePool = [
    ...(Array.isArray(existingOnNow) ? existingOnNow : []),
    ...defaultOnNowShows,
  ];

  return safeChannels.map((ch) => {
    const mappedOnNowId = LIVE_CHANNEL_ON_NOW_ID_MAP[ch.id] || `on-now-${ch.id}`;
    const matchedBase =
      basePool.find((o) => o.id === ch.id) ||
      basePool.find((o) => o.id === mappedOnNowId) ||
      basePool.find((o) => o.channelId === ch.id) ||
      basePool.find(
        (o) =>
          ON_NOW_TO_CHANNEL_ID_MAP[o.id] === ch.id ||
          (o.channelName && ch.name && o.channelName.toLowerCase() === ch.name.toLowerCase())
      ) ||
      {};

    const ytId = extractYouTubeId(ch.videoId || ch.youtubeId || '');
    const logo = sanitizeMediaUrl(ch.logoImg || ch.image || matchedBase.logoImg || matchedBase.image || '') || '/images/channels/channelstv.png';
    const name = (ch.name || ch.channelName || matchedBase.title || 'Live Channel').trim();
    const safeStreamUrl = sanitizeMediaUrl(ch.streamUrl || '', false);

    return {
      ...matchedBase,
      id: mappedOnNowId,
      channelId: ch.id,
      title: name,
      channelName: name,
      category: 'Live TV',
      contentType: 'tv',
      isChannel: true,
      isLive: true,
      isActive: ch.isActive !== false,
      duration: 'LIVE NOW',
      rating: ch.rating || matchedBase.rating || 'PG',
      matchScore: ch.matchScore || matchedBase.matchScore || 98,
      year: ch.year || matchedBase.year || 2026,
      genres: Array.isArray(matchedBase.genres) && matchedBase.genres.length > 0
        ? matchedBase.genres
        : ['Live TV', ch.country || 'Nigeria', '24/7 Broadcast'],
      youtubeId: ytId,
      youtubeUrl: ytId ? `https://www.youtube.com/watch?v=${ytId}` : '',
      liveUrl: ytId ? `https://www.youtube.com/live/${ytId}` : '',
      streamUrl: safeStreamUrl,
      fallbackEmbed: sanitizeMediaUrl(ch.fallbackEmbed || matchedBase.fallbackEmbed || '', false),
      image: logo,
      backdrop: logo,
      logoImg: logo,
      officialUrl: sanitizeMediaUrl(ch.officialUrl || matchedBase.officialUrl || '', false),
      description: ch.description || matchedBase.description || `${name} 24/7 Live Broadcast`,
    };
  });
}

function applyItemPlacement(list, item, idKey, placement = 'keep', existingIndex = -1) {
  const clean = [...list];
  if (existingIndex >= 0 && placement === 'keep') {
    clean[existingIndex] = item;
    return clean;
  }

  const filtered = clean.filter((entry) => entry?.[idKey] !== item?.[idKey]);

  if (placement === 'top') {
    return [item, ...filtered];
  }
  if (placement === 'bottom') {
    return [...filtered, item];
  }
  if (typeof placement === 'string' && placement.startsWith('before:')) {
    const targetId = placement.slice('before:'.length);
    const idx = filtered.findIndex((entry) => entry?.[idKey] === targetId);
    if (idx >= 0) {
      filtered.splice(idx, 0, item);
      return filtered;
    }
  }
  if (typeof placement === 'string' && placement.startsWith('after:')) {
    const targetId = placement.slice('after:'.length);
    const idx = filtered.findIndex((entry) => entry?.[idKey] === targetId);
    if (idx >= 0) {
      filtered.splice(idx + 1, 0, item);
      return filtered;
    }
  }

  if (existingIndex >= 0) {
    const clamped = Math.min(existingIndex, filtered.length);
    filtered.splice(clamped, 0, item);
    return filtered;
  }

  return [item, ...filtered];
}

function categorizeShows(allShowsList) {
  const safeList = Array.isArray(allShowsList) ? allShowsList : [];
  const activeShows = safeList.filter(
    (s) => s && s.isActive !== false && !isLiveChannelShowItem(s)
  );
  return {
    tvShows: activeShows.filter((s) => {
      const cat = (s.category || '').toLowerCase();
      return (
        !cat.includes('comedy') &&
        !cat.includes('event') &&
        !cat.includes('podcast') &&
        !cat.includes('talk')
      );
    }),
    podcasts: activeShows.filter((s) => {
      const cat = (s.category || '').toLowerCase();
      return cat.includes('podcast') || cat.includes('talk');
    }),
    comedyShows: activeShows.filter((s) => (s.category || '').toLowerCase().includes('comedy')),
    upcomingEventsShows: activeShows.filter((s) => (s.category || '').toLowerCase().includes('event')),
  };
}

// Helper to build initial seed state
function getInitialSeedData() {
  const liveChannels = DEFAULT_LIVE_CHANNELS.map((c) => ({ ...c, isActive: c.isActive !== false }));
  const allShows = defaultAllShows.map((s) => ({ ...s, isActive: s.isActive !== false }));
  return {
    heroShows: defaultHeroShows.map((h) => ({ ...h, isActive: h.isActive !== false })),
    onNowShows: deriveOnNowShowsFromLiveChannels(liveChannels, defaultOnNowShows),
    tvShows: defaultTvShows,
    podcasts: defaultPodcasts,
    comedyShows: defaultComedyShows,
    upcomingEventsShows: defaultUpcomingEventsShows,
    upcomingCrackUpComedyShows: defaultUpcomingCrackUpComedyShows,
    allShows,
    episodes: defaultEpisodes,
    liveChannels,
    programSchedules: CHANNEL_24H_SCHEDULES,
    radioStations: defaultRadioStations.map((r) => ({ ...r, isLive: r.isLive !== false, isActive: r.isActive !== false })),
    radioAds: defaultRadioAds.map((a) => ({ ...a, isActive: a.isActive !== false })),
    events: DEFAULT_UPCOMING_EVENTS.map((e) => ({ ...e, isActive: e.isActive !== false })),
    eventSlides: DEFAULT_EVENT_SLIDES.map((s) => ({ ...s, isActive: s.isActive !== false })),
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
      const liveChannels =
        Array.isArray(parsed.liveChannels) && parsed.liveChannels.length > 0
          ? parsed.liveChannels
          : seed.liveChannels;
      const allShows =
        Array.isArray(parsed.allShows) && parsed.allShows.length > 0
          ? parsed.allShows
          : seed.allShows;
      const cats = categorizeShows(allShows);
      cachedStore = {
        heroShows: Array.isArray(parsed.heroShows) && parsed.heroShows.length > 0 ? parsed.heroShows : seed.heroShows,
        onNowShows: deriveOnNowShowsFromLiveChannels(
          liveChannels,
          Array.isArray(parsed.onNowShows) ? parsed.onNowShows : seed.onNowShows
        ),
        tvShows: cats.tvShows,
        podcasts: cats.podcasts,
        comedyShows: cats.comedyShows,
        upcomingEventsShows: cats.upcomingEventsShows,
        upcomingCrackUpComedyShows: cats.upcomingEventsShows,
        allShows,
        episodes: parsed.episodes && typeof parsed.episodes === 'object' ? { ...seed.episodes, ...parsed.episodes } : seed.episodes,
        liveChannels,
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
        is_published: s.isActive !== false,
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
        is_active: h.isActive !== false,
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
        is_live: r.isLive !== false && r.isActive !== false,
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

    // 9. Site Settings, Radio Sponsor Ads & Catalog Visibility (Disabled IDs for tables without is_active)
    const disabledEpisodes = [];
    Object.values(store.episodes || {}).forEach((list) => {
      if (Array.isArray(list)) {
        list.forEach((ep) => {
          if (ep?.isActive === false && ep.id) disabledEpisodes.push(String(ep.id));
        });
      }
    });
    const catalogVisibility = {
      disabledEpisodes,
      disabledEvents: (store.events || []).filter((e) => e?.isActive === false).map((e) => String(e.id)),
      disabledEventSlides: (store.eventSlides || []).filter((s) => s?.isActive === false).map((s) => String(s.id)),
      disabledRadioAds: (store.radioAds || []).filter((a) => a?.isActive === false).map((a) => String(a.id)),
      disabledChannelSchedules: (store.liveChannels || [])
        .filter((ch) => ch?.showSchedule === false)
        .map((ch) => String(ch.id)),
      heroLinkMeta: Object.fromEntries(
        (store.heroShows || [])
          .filter((h) => h && h.id && (h.linkType || h.linkTarget || h.ctaLabel))
          .map((h) => [
            String(h.id),
            {
              linkType: h.linkType || 'show',
              linkTarget: h.linkTarget || '',
              ctaLabel: h.ctaLabel || '',
            },
          ])
      ),
      eventsExplicitlyEmpty: Array.isArray(store.events) && store.events.length === 0,
    };

    const settingsPayload = [
      { key: 'site_settings', value: store.siteSettings || DEFAULT_SITE_SETTINGS },
      { key: 'radio_ads', value: store.radioAds || defaultRadioAds },
      { key: 'catalog_visibility', value: catalogVisibility },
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
      supabase
        .from('adc_episodes')
        .select('*')
        .order('display_order', { ascending: true })
        .order('episode_number', { ascending: false }),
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

    // Parse settings & visibility flags first so they can hydrate episodes/events/slides/ads cleanly
    const visibility = {
      disabledEpisodes: new Set(),
      disabledEvents: new Set(),
      disabledEventSlides: new Set(),
      disabledRadioAds: new Set(),
      disabledChannelSchedules: new Set(),
      heroLinkMeta: {},
      eventsExplicitlyEmpty: false,
    };
    if (settingsRes.data && settingsRes.data.length > 0) {
      settingsRes.data.forEach((row) => {
        if (row.key === 'site_settings' && row.value && typeof row.value === 'object') {
          updated.siteSettings = { ...DEFAULT_SITE_SETTINGS, ...row.value };
        }
        if (row.key === 'radio_ads' && Array.isArray(row.value)) {
          updated.radioAds = row.value.map((ad) => ({
            ...ad,
            isActive: ad?.isActive !== false,
          }));
        }
        if (row.key === 'catalog_visibility' && row.value && typeof row.value === 'object') {
          (row.value.disabledEpisodes || []).forEach((id) => visibility.disabledEpisodes.add(String(id)));
          (row.value.disabledEvents || []).forEach((id) => visibility.disabledEvents.add(String(id)));
          (row.value.disabledEventSlides || []).forEach((id) => visibility.disabledEventSlides.add(String(id)));
          (row.value.disabledRadioAds || []).forEach((id) => visibility.disabledRadioAds.add(String(id)));
          (row.value.disabledChannelSchedules || []).forEach((id) =>
            visibility.disabledChannelSchedules.add(String(id))
          );
          if (row.value.heroLinkMeta && typeof row.value.heroLinkMeta === 'object') {
            visibility.heroLinkMeta = row.value.heroLinkMeta;
          }
          if (row.value.eventsExplicitlyEmpty === true) {
            visibility.eventsExplicitlyEmpty = true;
          }
        }
      });
    }

    if (visibility.disabledRadioAds.size > 0 && Array.isArray(updated.radioAds)) {
      updated.radioAds = updated.radioAds.map((ad) => ({
        ...ad,
        isActive: !visibility.disabledRadioAds.has(String(ad.id)) && ad.isActive !== false,
      }));
    }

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
        isActive: row.is_published !== false,
      }));
      updated.allShows = mappedShows;
      const cats = categorizeShows(mappedShows);
      updated.tvShows = cats.tvShows;
      updated.podcasts = cats.podcasts;
      updated.comedyShows = cats.comedyShows;
      updated.upcomingEventsShows = cats.upcomingEventsShows;
      updated.upcomingCrackUpComedyShows = cats.upcomingEventsShows;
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
          displayOrder: row.display_order,
          isActive: !visibility.disabledEpisodes.has(String(row.id)),
        });
      });
      updated.episodes = { ...current.episodes, ...grouped };
    }

    if (heroRes.data && heroRes.data.length > 0) {
      recordsLoaded += heroRes.data.length;
      updated.heroShows = heroRes.data.map((row) => {
        const meta = visibility.heroLinkMeta?.[String(row.id)] || {};
        return {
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
          isActive: row.is_active !== false,
          linkType: meta.linkType || 'show',
          linkTarget: meta.linkTarget || '',
          ctaLabel: meta.ctaLabel || '',
        };
      });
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
        showSchedule: !visibility.disabledChannelSchedules.has(String(row.id)),
      }));
      // Keep Home & Shows "On Now" row in exact sync with Live TV Channels
      updated.onNowShows = deriveOnNowShowsFromLiveChannels(updated.liveChannels, updated.onNowShows);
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
        bg_color: row.bg_color || 'from-blue-950 to-slate-900',
        bgColor: row.bg_color || 'from-blue-950 to-slate-900',
        currentShow: row.current_show,
        host: row.host,
        timeSlot: row.time_slot || '',
        description: row.description || '',
        bitrate: row.bitrate || '128 kbps',
        genre: row.genre,
        isLive: row.is_live !== false,
        isActive: row.is_live !== false,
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
        isActive: !visibility.disabledEvents.has(String(row.id)),
      }));
    } else if (visibility.eventsExplicitlyEmpty) {
      updated.events = [];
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
        isActive: !visibility.disabledEventSlides.has(String(row.id)),
      }));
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
export function upsertShow(showData, placement = 'keep') {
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
    isActive: showData.isActive !== false,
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
  const effectivePlacement = existingIndex >= 0 ? placement : (placement === 'keep' ? 'top' : placement);
  const newAllShows = applyItemPlacement(store.allShows, completeShow, 'id', effectivePlacement, existingIndex);

  const cats = categorizeShows(newAllShows);
  const newStore = {
    ...store,
    allShows: newAllShows,
    ...cats,
    upcomingCrackUpComedyShows: cats.upcomingEventsShows,
    auditLogs: appendAuditLog('Shows', existingIndex >= 0 ? 'UPDATE' : 'CREATE', `${completeShow.title} (${id})`),
  };

  saveContentStore(newStore, true);
  return completeShow;
}

export function reorderShows(reorderedList) {
  const store = getContentStore();
  const safeList = Array.isArray(reorderedList) ? reorderedList : store.allShows;
  const cats = categorizeShows(safeList);
  const newStore = {
    ...store,
    allShows: safeList,
    ...cats,
    upcomingCrackUpComedyShows: cats.upcomingEventsShows,
    auditLogs: appendAuditLog('Shows', 'REORDER', `Updated display order across ${safeList.length} shows`),
  };
  saveContentStore(newStore, true);
  return safeList;
}

export function toggleShowActive(showId) {
  const store = getContentStore();
  let toggledTitle = showId;
  let nextActive = true;
  const newAllShows = (store.allShows || []).map((s) => {
    if (s.id === showId) {
      nextActive = s.isActive === false;
      toggledTitle = s.title || showId;
      return { ...s, isActive: nextActive };
    }
    return s;
  });
  const cats = categorizeShows(newAllShows);
  const newStore = {
    ...store,
    allShows: newAllShows,
    ...cats,
    upcomingCrackUpComedyShows: cats.upcomingEventsShows,
    auditLogs: appendAuditLog('Shows', nextActive ? 'ENABLE' : 'DISABLE', `${nextActive ? 'Enabled' : 'Disabled'} ${toggledTitle}`),
  };
  saveContentStore(newStore, true);
  return nextActive;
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
    upcomingCrackUpComedyShows: cats.upcomingEventsShows,
    auditLogs: appendAuditLog('Shows', 'DELETE', `Removed ${target?.title || showId}`),
  };

  saveContentStore(newStore, true);
  deleteCloudRecord('adc_shows', showId);
}

// 2. Episodes (Canonical show key resolution)
export function getEpisodesForShow(showOrKey, { includeDisabled = false } = {}) {
  const store = getContentStore();
  if (!showOrKey) return [];

  let list = [];
  if (typeof showOrKey === 'object') {
    const key = resolveEpisodeGroupKey(showOrKey);
    list = store.episodes[showOrKey.id] || store.episodes[key] || [];
  } else {
    const target = String(showOrKey).toLowerCase();
    if (store.episodes[showOrKey]) list = store.episodes[showOrKey];
    else if (store.episodes[target]) list = store.episodes[target];
    else {
      const entry = Object.entries(store.episodes).find(
        ([key]) => key.toLowerCase() === target || target.includes(key.toLowerCase())
      );
      list = entry ? entry[1] : [];
    }
  }

  return includeDisabled ? list : list.filter((ep) => ep.isActive !== false);
}

export function upsertEpisode(showKey, episodeData, placement = 'keep') {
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
    isActive: episodeData.isActive !== false,
  };

  const currentList = store.episodes[showKey] ? [...store.episodes[showKey]] : [];
  const idx = currentList.findIndex((ep) => ep.id === epId);
  const effectivePlacement = idx >= 0 ? placement : (placement === 'keep' ? 'top' : placement);
  const updatedList = applyItemPlacement(currentList, completeEpisode, 'id', effectivePlacement, idx);

  const newStore = {
    ...store,
    episodes: {
      ...store.episodes,
      [showKey]: updatedList,
    },
    auditLogs: appendAuditLog('Episodes', idx >= 0 ? 'UPDATE' : 'CREATE', `${showKey}: Ep ${completeEpisode.episodeNumber} - ${completeEpisode.title}`),
  };

  saveContentStore(newStore, true);
  return completeEpisode;
}

export function reorderEpisodes(showKey, reorderedList) {
  const store = getContentStore();
  const safeList = Array.isArray(reorderedList) ? reorderedList : store.episodes[showKey] || [];
  const newStore = {
    ...store,
    episodes: {
      ...store.episodes,
      [showKey]: safeList,
    },
    auditLogs: appendAuditLog('Episodes', 'REORDER', `Reordered ${safeList.length} episodes in ${showKey}`),
  };
  saveContentStore(newStore, true);
  return safeList;
}

export function toggleEpisodeActive(showKey, episodeId) {
  const store = getContentStore();
  const list = store.episodes?.[showKey] || [];
  let nextActive = true;
  let epTitle = episodeId;
  const updatedList = list.map((ep) => {
    if (ep.id === episodeId) {
      nextActive = ep.isActive === false;
      epTitle = ep.title || episodeId;
      return { ...ep, isActive: nextActive };
    }
    return ep;
  });
  const newStore = {
    ...store,
    episodes: {
      ...store.episodes,
      [showKey]: updatedList,
    },
    auditLogs: appendAuditLog('Episodes', nextActive ? 'ENABLE' : 'DISABLE', `${showKey}: ${epTitle}`),
  };
  saveContentStore(newStore, true);
  return nextActive;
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
export function upsertHeroBanner(bannerData, placement = 'keep') {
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
    isActive: bannerData.isActive !== false,
    linkType: bannerData.linkType || 'show',
    linkTarget: typeof bannerData.linkTarget === 'string'
      ? (bannerData.linkType === 'external' || bannerData.linkType === 'video'
          ? sanitizeMediaUrl(bannerData.linkTarget, true)
          : bannerData.linkTarget.trim())
      : '',
    ctaLabel: (bannerData.ctaLabel || '').trim(),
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
  const effectivePlacement = idx >= 0 ? placement : (placement === 'keep' ? 'bottom' : placement);
  const updatedList = applyItemPlacement(currentList, completeBanner, 'id', effectivePlacement, idx);

  const newStore = {
    ...store,
    heroShows: updatedList,
    auditLogs: appendAuditLog('Hero', idx >= 0 ? 'UPDATE' : 'CREATE', completeBanner.title),
  };

  saveContentStore(newStore, true);
  return completeBanner;
}

export function toggleHeroBannerActive(bannerId) {
  const store = getContentStore();
  let nextActive = true;
  let title = bannerId;
  const currentList = (store.heroShows || []).map((b) => {
    if (b.id === bannerId) {
      nextActive = b.isActive === false;
      title = b.title || bannerId;
      return { ...b, isActive: nextActive };
    }
    return b;
  });
  const newStore = {
    ...store,
    heroShows: currentList,
    auditLogs: appendAuditLog('Hero', nextActive ? 'ENABLE' : 'DISABLE', `${nextActive ? 'Enabled' : 'Disabled'} ${title}`),
  };
  saveContentStore(newStore, true);
  return nextActive;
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
export function upsertRadioStation(stationData, placement = 'keep') {
  const store = getContentStore();
  const sanitizedId = String(stationData.id || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  const id = sanitizedId || `radio-${Date.now().toString(36)}`;
  const activeFlag = stationData.isLive !== false && stationData.isActive !== false;
  const completeStation = {
    ...stationData,
    id,
    name: (stationData.name || 'Radio Station').trim(),
    streamUrl: sanitizeMediaUrl(stationData.streamUrl || '', false),
    backupStreamUrl: sanitizeMediaUrl(stationData.backupStreamUrl || stationData.streamUrl || '', false),
    logo: sanitizeMediaUrl(stationData.logo || '') || '/images/channels/coolfm.svg',
    isLive: activeFlag,
    isActive: activeFlag,
  };

  const currentList = [...store.radioStations];
  const idx = currentList.findIndex((r) => r.id === id);
  const effectivePlacement = idx >= 0 ? placement : (placement === 'keep' ? 'bottom' : placement);
  const updatedList = applyItemPlacement(currentList, completeStation, 'id', effectivePlacement, idx);

  const newStore = {
    ...store,
    radioStations: updatedList,
    auditLogs: appendAuditLog('Radio', idx >= 0 ? 'UPDATE' : 'CREATE', completeStation.name),
  };

  saveContentStore(newStore, true);
  return completeStation;
}

export function reorderRadioStations(reorderedList) {
  const store = getContentStore();
  const safeList = Array.isArray(reorderedList) ? reorderedList : store.radioStations;
  const newStore = {
    ...store,
    radioStations: safeList,
    auditLogs: appendAuditLog('Radio', 'REORDER', `Reordered ${safeList.length} radio stations`),
  };
  saveContentStore(newStore, true);
  return safeList;
}

export function toggleRadioStationActive(stationId) {
  const store = getContentStore();
  let nextActive = true;
  let name = stationId;
  const updatedList = (store.radioStations || []).map((r) => {
    if (r.id === stationId) {
      const currentActive = r.isLive !== false && r.isActive !== false;
      nextActive = !currentActive;
      name = r.name || stationId;
      return { ...r, isLive: nextActive, isActive: nextActive };
    }
    return r;
  });
  const newStore = {
    ...store,
    radioStations: updatedList,
    auditLogs: appendAuditLog('Radio', nextActive ? 'ENABLE' : 'DISABLE', `${nextActive ? 'Enabled' : 'Disabled'} ${name}`),
  };
  saveContentStore(newStore, true);
  return nextActive;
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

export function upsertRadioAd(adData, placement = 'keep') {
  const store = getContentStore();
  const id = adData.id || `ad-${Date.now().toString(36)}`;
  const completeAd = {
    ...adData,
    id,
    title: (adData.title || 'Sponsor Ad').trim(),
    imageUrl: sanitizeMediaUrl(adData.imageUrl || ''),
    videoUrl: sanitizeMediaUrl(adData.videoUrl || ''),
    qrUrl: sanitizeMediaUrl(adData.qrUrl || '', false) || 'https://africandiasporachannels.com',
    isActive: adData.isActive !== false,
    showQrCode: adData.showQrCode !== false,
    showQrLabel: adData.showQrLabel !== false,
    showDateDetail: adData.showDateDetail !== false,
    showPhoneDetail: adData.showPhoneDetail !== false,
    showProgressBar: adData.showProgressBar !== false,
    showHeader: adData.showHeader !== false,
    showNavigation: adData.showNavigation !== false,
    autoPlay: adData.autoPlay !== false,
  };

  const currentList = [...(store.radioAds || [])];
  const idx = currentList.findIndex((a) => a.id === id);
  const effectivePlacement = idx >= 0 ? placement : (placement === 'keep' ? 'bottom' : placement);
  const updatedList = applyItemPlacement(currentList, completeAd, 'id', effectivePlacement, idx);

  const newStore = {
    ...store,
    radioAds: updatedList,
    auditLogs: appendAuditLog('Radio Ads', idx >= 0 ? 'UPDATE' : 'CREATE', completeAd.title),
  };

  saveContentStore(newStore, true);
  return completeAd;
}

export function reorderRadioAds(reorderedList) {
  const store = getContentStore();
  const safeList = Array.isArray(reorderedList) ? reorderedList : store.radioAds;
  const newStore = {
    ...store,
    radioAds: safeList,
    auditLogs: appendAuditLog('Radio Ads', 'REORDER', `Reordered ${safeList.length} sponsor ads`),
  };
  saveContentStore(newStore, true);
  return safeList;
}

export function toggleRadioAdActive(adId) {
  const store = getContentStore();
  let nextActive = true;
  let title = adId;
  const updatedList = (store.radioAds || []).map((a) => {
    if (a.id === adId) {
      nextActive = a.isActive === false;
      title = a.title || adId;
      return { ...a, isActive: nextActive };
    }
    return a;
  });
  const newStore = {
    ...store,
    radioAds: updatedList,
    auditLogs: appendAuditLog('Radio Ads', nextActive ? 'ENABLE' : 'DISABLE', `${nextActive ? 'Enabled' : 'Disabled'} ${title}`),
  };
  saveContentStore(newStore, true);
  return nextActive;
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
export function upsertLiveChannel(channelData, placement = 'keep') {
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
    showSchedule: channelData.showSchedule !== false,
  };

  const currentLive = [...(store.liveChannels || [])];
  const liveIdx = currentLive.findIndex((c) => c.id === id);
  const effectivePlacement = liveIdx >= 0 ? placement : (placement === 'keep' ? 'bottom' : placement);
  const updatedLive = applyItemPlacement(currentLive, completeChannel, 'id', effectivePlacement, liveIdx);
  const updatedOnNow = deriveOnNowShowsFromLiveChannels(updatedLive, store.onNowShows);

  const newStore = {
    ...store,
    liveChannels: updatedLive,
    onNowShows: updatedOnNow,
    auditLogs: appendAuditLog('Live TV', liveIdx >= 0 ? 'UPDATE' : 'CREATE', name),
  };

  saveContentStore(newStore, true);
  return completeChannel;
}

export function reorderLiveChannels(reorderedList) {
  const store = getContentStore();
  const safeList = Array.isArray(reorderedList) ? reorderedList : store.liveChannels;
  const updatedOnNow = deriveOnNowShowsFromLiveChannels(safeList, store.onNowShows);
  const newStore = {
    ...store,
    liveChannels: safeList,
    onNowShows: updatedOnNow,
    auditLogs: appendAuditLog('Live TV', 'REORDER', `Reordered ${safeList.length} Live TV channels`),
  };
  saveContentStore(newStore, true);
  return safeList;
}

export function toggleLiveChannelActive(channelId) {
  const store = getContentStore();
  let nextActive = true;
  let name = channelId;
  const updatedLive = (store.liveChannels || []).map((ch) => {
    if (ch.id === channelId) {
      nextActive = ch.isActive === false;
      name = ch.name || channelId;
      return { ...ch, isActive: nextActive };
    }
    return ch;
  });
  const updatedOnNow = deriveOnNowShowsFromLiveChannels(updatedLive, store.onNowShows);
  const newStore = {
    ...store,
    liveChannels: updatedLive,
    onNowShows: updatedOnNow,
    auditLogs: appendAuditLog('Live TV', nextActive ? 'ENABLE' : 'DISABLE', `${nextActive ? 'Enabled' : 'Disabled'} ${name}`),
  };
  saveContentStore(newStore, true);
  return nextActive;
}

export function toggleLiveChannelSchedule(channelId) {
  const store = getContentStore();
  let nextShowSchedule = true;
  let name = channelId;
  const updatedLive = (store.liveChannels || []).map((ch) => {
    if (ch.id === channelId) {
      nextShowSchedule = ch.showSchedule === false;
      name = ch.name || channelId;
      return { ...ch, showSchedule: nextShowSchedule };
    }
    return ch;
  });
  const updatedOnNow = deriveOnNowShowsFromLiveChannels(updatedLive, store.onNowShows);
  const newStore = {
    ...store,
    liveChannels: updatedLive,
    onNowShows: updatedOnNow,
    auditLogs: appendAuditLog(
      'Live TV',
      'SCHEDULE_TOGGLE',
      `${nextShowSchedule ? 'Enabled' : 'Disabled'} program schedule for ${name}`
    ),
  };
  saveContentStore(newStore, true);
  return nextShowSchedule;
}

export function deleteLiveChannel(channelId) {
  const store = getContentStore();
  const target = (store.liveChannels || []).find((c) => c.id === channelId);
  const mappedOnNowId = LIVE_CHANNEL_ON_NOW_ID_MAP[channelId] || `on-now-${channelId}`;
  const updatedLive = (store.liveChannels || []).filter((c) => c.id !== channelId);
  const newStore = {
    ...store,
    liveChannels: updatedLive,
    onNowShows: (store.onNowShows || []).filter(
      (c) => c.id !== channelId && c.id !== mappedOnNowId && c.channelId !== channelId
    ),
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
export function upsertEvent(eventData, placement = 'keep') {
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
    isActive: eventData.isActive !== false,
  };

  const currentList = [...(store.events || [])];
  const idx = currentList.findIndex((e) => e.id === id);
  const effectivePlacement = idx >= 0 ? placement : (placement === 'keep' ? 'top' : placement);
  const updatedList = applyItemPlacement(currentList, completeEvent, 'id', effectivePlacement, idx);

  const newStore = {
    ...store,
    events: updatedList,
    auditLogs: appendAuditLog('Events', idx >= 0 ? 'UPDATE' : 'CREATE', completeEvent.title),
  };
  saveContentStore(newStore, true);
  return completeEvent;
}

export function reorderEvents(reorderedList) {
  const store = getContentStore();
  const safeList = Array.isArray(reorderedList) ? reorderedList : store.events;
  const newStore = {
    ...store,
    events: safeList,
    auditLogs: appendAuditLog('Events', 'REORDER', `Reordered ${safeList.length} upcoming events`),
  };
  saveContentStore(newStore, true);
  return safeList;
}

export function toggleEventActive(eventId) {
  const store = getContentStore();
  let nextActive = true;
  let title = eventId;
  const updatedList = (store.events || []).map((ev) => {
    if (ev.id === eventId) {
      nextActive = ev.isActive === false;
      title = ev.title || eventId;
      return { ...ev, isActive: nextActive };
    }
    return ev;
  });
  const newStore = {
    ...store,
    events: updatedList,
    auditLogs: appendAuditLog('Events', nextActive ? 'ENABLE' : 'DISABLE', `${nextActive ? 'Enabled' : 'Disabled'} ${title}`),
  };
  saveContentStore(newStore, true);
  return nextActive;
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

export function upsertEventSlide(slideData, placement = 'keep') {
  const store = getContentStore();
  const id = slideData.id || `slide-${Date.now().toString(36)}`;
  const completeSlide = {
    ...slideData,
    id,
    title: (slideData.title || 'Event Video Teaser').trim(),
    videoUrl: sanitizeMediaUrl(slideData.videoUrl || ''),
    poster: sanitizeMediaUrl(slideData.poster || '') || '/images/1st-dryrun.png',
    isActive: slideData.isActive !== false,
  };

  const currentList = [...(store.eventSlides || [])];
  const idx = currentList.findIndex((s) => s.id === id);
  const effectivePlacement = idx >= 0 ? placement : (placement === 'keep' ? 'bottom' : placement);
  const updatedList = applyItemPlacement(currentList, completeSlide, 'id', effectivePlacement, idx);

  const newStore = {
    ...store,
    eventSlides: updatedList,
    auditLogs: appendAuditLog('Event Slides', idx >= 0 ? 'UPDATE' : 'CREATE', completeSlide.title),
  };
  saveContentStore(newStore, true);
  return completeSlide;
}

export function reorderEventSlides(reorderedList) {
  const store = getContentStore();
  const safeList = Array.isArray(reorderedList) ? reorderedList : store.eventSlides;
  const newStore = {
    ...store,
    eventSlides: safeList,
    auditLogs: appendAuditLog('Event Slides', 'REORDER', `Reordered ${safeList.length} event slides`),
  };
  saveContentStore(newStore, true);
  return safeList;
}

export function toggleEventSlideActive(slideId) {
  const store = getContentStore();
  let nextActive = true;
  let title = slideId;
  const updatedList = (store.eventSlides || []).map((sl) => {
    if (sl.id === slideId) {
      nextActive = sl.isActive === false;
      title = sl.title || slideId;
      return { ...sl, isActive: nextActive };
    }
    return sl;
  });
  const newStore = {
    ...store,
    eventSlides: updatedList,
    auditLogs: appendAuditLog('Event Slides', nextActive ? 'ENABLE' : 'DISABLE', `${nextActive ? 'Enabled' : 'Disabled'} ${title}`),
  };
  saveContentStore(newStore, true);
  return nextActive;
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
          image: sanitizeMediaUrl(item?.image || '', true),
          backdrop: sanitizeMediaUrl(item?.backdrop || '', true),
          poster: sanitizeMediaUrl(item?.poster || '', true),
          videoUrl: sanitizeMediaUrl(item?.videoUrl || '', true),
          streamUrl: sanitizeMediaUrl(item?.streamUrl || '', false),
        }))
      : [];

  const nextEpisodes = {};
  if (merged.episodes && typeof merged.episodes === 'object') {
    Object.entries(merged.episodes).forEach(([key, eps]) => {
      if (Array.isArray(eps)) {
        nextEpisodes[key] = eps.map((ep) => ({
          ...ep,
          image: sanitizeMediaUrl(ep?.image || '', true),
          backdrop: sanitizeMediaUrl(ep?.backdrop || '', true),
          videoUrl: sanitizeMediaUrl(ep?.videoUrl || '', true),
        }));
      }
    });
  }

  const nextSocial = {};
  if (merged.siteSettings?.socialLinks && typeof merged.siteSettings.socialLinks === 'object') {
    Object.entries(merged.siteSettings.socialLinks).forEach(([k, val]) => {
      nextSocial[k] = sanitizeMediaUrl(val || '', false);
    });
  }

  const allShowsClean = safeShowList(merged.allShows);
  const cats = categorizeShows(allShowsClean);
  const cleanLiveChannels = Array.isArray(merged.liveChannels)
    ? merged.liveChannels.map((ch) => ({
        ...ch,
        logoImg: sanitizeMediaUrl(ch?.logoImg || '', true),
        streamUrl: sanitizeMediaUrl(ch?.streamUrl || '', false),
        fallbackEmbed: sanitizeMediaUrl(ch?.fallbackEmbed || '', false),
        officialUrl: sanitizeMediaUrl(ch?.officialUrl || '', false),
      }))
    : [];

  return {
    ...merged,
    allShows: allShowsClean,
    ...cats,
    onNowShows: deriveOnNowShowsFromLiveChannels(cleanLiveChannels, safeShowList(merged.onNowShows)),
    heroShows: safeShowList(merged.heroShows),
    episodes: nextEpisodes,
    liveChannels: cleanLiveChannels,
    radioStations: Array.isArray(merged.radioStations)
      ? merged.radioStations.map((st) => ({
          ...st,
          logo: sanitizeMediaUrl(st?.logo || '', true),
          streamUrl: sanitizeMediaUrl(st?.streamUrl || '', false),
          backupStreamUrl: sanitizeMediaUrl(st?.backupStreamUrl || '', false),
        }))
      : [],
    radioAds: Array.isArray(merged.radioAds)
      ? merged.radioAds.map((ad) => ({
          ...ad,
          ctaUrl: sanitizeMediaUrl(ad?.ctaUrl || '', false),
          qrUrl: sanitizeMediaUrl(ad?.qrUrl || '', false),
          image: sanitizeMediaUrl(ad?.image || '', true),
          imageUrl: sanitizeMediaUrl(ad?.imageUrl || '', true),
          videoUrl: sanitizeMediaUrl(ad?.videoUrl || '', true),
        }))
      : [],
    events: Array.isArray(merged.events)
      ? merged.events.map((ev) => ({
          ...ev,
          image: sanitizeMediaUrl(ev?.image || '', true),
          backdrop: sanitizeMediaUrl(ev?.backdrop || '', true),
          ticketUrl: sanitizeMediaUrl(ev?.ticketUrl || '', false),
        }))
      : [],
    eventSlides: Array.isArray(merged.eventSlides)
      ? merged.eventSlides.map((sl) => ({
          ...sl,
          videoUrl: sanitizeMediaUrl(sl?.videoUrl || '', true),
          poster: sanitizeMediaUrl(sl?.poster || '', true),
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
