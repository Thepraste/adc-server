import { useState, useEffect, useCallback } from 'react';
import { allShows } from '../data/episodesData';
import { DEFAULT_LIVE_CHANNELS } from '../data/liveChannelsData';
import { RADIO_STATIONS } from '../data/radioData';
import { getContentStore } from '../services/contentStore';

// Category slug mapping helpers
export const CATEGORY_SLUGS = {
  'on-now': 'On Now',
  'tv-shows': 'TV Shows',
  'popular-tv-shows': 'Popular TV Shows',
  'podcasts': 'Podcasts',
  'podcasts-talk-shows': 'Podcasts & Talk Shows',
  'comedy': 'Comedy',
  'upcoming-events': 'Upcoming Events',
  'upcoming-crack-up-comedy': 'Upcoming Crack Up Comedy',
};

export function slugifyText(value = '') {
  return String(value)
    .toLowerCase()
    .replace(/&/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function slugifyCategory(cat = '') {
  return slugifyText(cat);
}

export function parseCategorySlug(slug = '') {
  if (CATEGORY_SLUGS[slug]) return CATEGORY_SLUGS[slug];
  // Fallback: convert hyphens to title case
  return slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// Find a show by id, youtubeId, or title slug (reads live content store first, skips disabled items)
export function findShowByIdOrSlug(idOrSlug) {
  if (!idOrSlug) return null;
  const target = String(idOrSlug).toLowerCase().trim();
  const store = getContentStore();
  const dynamicShows = store?.allShows;
  const baseShows = Array.isArray(dynamicShows) && dynamicShows.length > 0 ? dynamicShows : allShows;
  const activeOnNow = (store?.onNowShows || []).filter((c) => c && c.isActive !== false);
  const sourceShows = [...baseShows.filter((s) => s && s.isActive !== false), ...activeOnNow];

  return (
    sourceShows.find(
      (s) =>
        (s.id && s.id.toLowerCase() === target) ||
        (s.youtubeId && s.youtubeId.toLowerCase() === target) ||
        (s.title && slugifyText(s.title) === target)
    ) || null
  );
}

// Find a Live TV channel by id, channelId, shortName, or name slug (skips disabled channels)
export function findLiveChannelByIdOrSlug(idOrSlug) {
  if (!idOrSlug) return null;
  const target = String(idOrSlug).toLowerCase().trim();
  const strippedOnNow = target.replace(/^on-now-/, '');
  const store = getContentStore();
  const dynamicChannels = store?.liveChannels;
  const baseChannels =
    Array.isArray(dynamicChannels) && dynamicChannels.length > 0
      ? dynamicChannels
      : DEFAULT_LIVE_CHANNELS;
  const activeChannels = baseChannels.filter((c) => c && c.isActive !== false);

  const directMatch =
    activeChannels.find(
      (c) =>
        (c.id && (c.id.toLowerCase() === target || c.id.toLowerCase() === strippedOnNow)) ||
        (c.channelId && c.channelId.toLowerCase() === target) ||
        (c.shortName && slugifyText(c.shortName) === target) ||
        (c.name && slugifyText(c.name) === target)
    ) || null;

  if (directMatch) return directMatch;

  // Fallback: map an On Now item ID to its underlying Live TV channel
  const onNowMatch = (store?.onNowShows || []).find(
    (item) => item && item.isActive !== false && item.id?.toLowerCase() === target
  );
  if (onNowMatch?.channelId) {
    return (
      activeChannels.find((c) => c.id?.toLowerCase() === onNowMatch.channelId.toLowerCase()) ||
      null
    );
  }

  return null;
}

// Find a Radio station by id, shortName, or name slug (skips disabled stations)
export function findRadioStationByIdOrSlug(idOrSlug) {
  if (!idOrSlug) return null;
  const target = String(idOrSlug).toLowerCase().trim();
  const store = getContentStore();
  const dynamicStations = store?.radioStations;
  const baseStations =
    Array.isArray(dynamicStations) && dynamicStations.length > 0
      ? dynamicStations
      : RADIO_STATIONS;
  const activeStations = baseStations.filter(
    (s) => s && s.isLive !== false && s.isActive !== false
  );

  return (
    activeStations.find(
      (s) =>
        (s.id && s.id.toLowerCase() === target) ||
        (s.name && slugifyText(s.name) === target) ||
        (s.shortName && slugifyText(s.shortName) === target)
    ) || null
  );
}

// Parse current URL path, hash, and search params
export function parseCurrentRoute() {
  if (typeof window === 'undefined') {
    return {
      path: '/',
      tab: 'Home',
      showId: null,
      category: null,
      watchId: null,
      channelId: null,
      stationId: null,
    };
  }

  // Support both standard paths and hash fallback (e.g. #/shows)
  let rawPath = window.location.pathname || '/';
  if (window.location.hash && window.location.hash.startsWith('#/')) {
    rawPath = window.location.hash.slice(1);
  }

  // Remove trailing slashes (except root)
  const normalized = rawPath.length > 1 && rawPath.endsWith('/') ? rawPath.slice(0, -1) : rawPath;
  const searchParams = new URLSearchParams(window.location.search);
  const watchParam = searchParams.get('watch');

  // Match /live-tv/:channelId, /tv/:channelId, or /live/:channelId
  const channelMatch = normalized.match(/^\/(?:live-tv|tv|live)\/([^/]+)/i);
  if (channelMatch) {
    const channelId = decodeURIComponent(channelMatch[1]);
    return {
      path: normalized,
      tab: 'Live TV',
      showId: null,
      category: null,
      watchId: watchParam,
      channelId,
      stationId: null,
    };
  }

  // Match /radio/:stationId
  const stationMatch = normalized.match(/^\/radio\/([^/]+)/i);
  if (stationMatch) {
    const stationId = decodeURIComponent(stationMatch[1]);
    return {
      path: normalized,
      tab: 'Radio',
      showId: null,
      category: null,
      watchId: watchParam,
      channelId: null,
      stationId,
    };
  }

  // Match /show/:id or /shows/:id
  const showMatch = normalized.match(/^\/shows?\/([^/]+)/i);
  if (showMatch) {
    const showId = decodeURIComponent(showMatch[1]);
    return {
      path: normalized,
      tab: 'Shows',
      showId,
      category: null,
      watchId: watchParam,
      channelId: null,
      stationId: null,
    };
  }

  // Match /category/:cat
  const catMatch = normalized.match(/^\/category\/([^/]+)/i);
  if (catMatch) {
    const slug = decodeURIComponent(catMatch[1]);
    return {
      path: normalized,
      tab: 'Shows',
      showId: null,
      category: parseCategorySlug(slug),
      watchId: watchParam,
      channelId: null,
      stationId: null,
    };
  }

  // Match /watch/:id
  const watchMatch = normalized.match(/^\/watch\/([^/]+)/i);
  if (watchMatch) {
    const watchId = decodeURIComponent(watchMatch[1]);
    return {
      path: normalized,
      tab: 'Home',
      showId: null,
      category: null,
      watchId,
      channelId: null,
      stationId: null,
    };
  }

  // Match /admin or /admin/:section
  const clean = normalized.toLowerCase();
  if (clean === '/admin' || clean.startsWith('/admin/')) {
    const adminSection = normalized.slice('/admin'.length).replace(/^\/+/, '') || 'overview';
    return {
      path: normalized,
      tab: 'Admin',
      adminSection,
      showId: null,
      category: null,
      watchId: watchParam,
      channelId: null,
      stationId: null,
    };
  }

  // Tab routes
  if (clean === '/live' || clean === '/live-tv' || clean === '/tv') {
    return {
      path: '/live-tv',
      tab: 'Live TV',
      showId: null,
      category: null,
      watchId: watchParam,
      channelId: null,
      stationId: null,
    };
  }
  if (clean === '/shows') {
    return {
      path: '/shows',
      tab: 'Shows',
      showId: null,
      category: null,
      watchId: watchParam,
      channelId: null,
      stationId: null,
    };
  }
  if (clean === '/radio') {
    return {
      path: '/radio',
      tab: 'Radio',
      showId: null,
      category: null,
      watchId: watchParam,
      channelId: null,
      stationId: null,
    };
  }
  if (clean === '/events') {
    return {
      path: '/events',
      tab: 'Events',
      showId: null,
      category: null,
      watchId: watchParam,
      channelId: null,
      stationId: null,
    };
  }
  if (clean === '/contact') {
    return {
      path: '/contact',
      tab: 'Contact',
      showId: null,
      category: null,
      watchId: watchParam,
      channelId: null,
      stationId: null,
    };
  }

  // Default Home
  return {
    path: '/',
    tab: 'Home',
    showId: null,
    category: null,
    watchId: watchParam,
    channelId: null,
    stationId: null,
  };
}

// Navigate programmatically without page reloads
export function navigateTo(targetUrl, replace = false) {
  if (typeof window === 'undefined') return;

  const current = window.location.pathname + window.location.search + window.location.hash;
  if (current === targetUrl) return;

  if (replace) {
    window.history.replaceState(null, '', targetUrl);
  } else {
    window.history.pushState(null, '', targetUrl);
  }

  // Notify router subscribers
  window.dispatchEvent(new Event('popstate'));
}

// Custom hook for subscribing to route changes
export function useRouter() {
  const [route, setRoute] = useState(parseCurrentRoute);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseCurrentRoute());
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  const navigate = useCallback((url, replace = false) => {
    navigateTo(url, replace);
  }, []);

  return { route, navigate };
}
