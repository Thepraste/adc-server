import React, { useState } from 'react';
import {
  Play,
  Radio,
  Tv,
  Plus,
  Edit2,
  Trash2,
  X,
  Check,
  Signal,
  Megaphone,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Calendar,
  QrCode,
  Link2,
} from 'lucide-react';
import {
  upsertLiveChannel,
  reorderLiveChannels,
  toggleLiveChannelActive,
  toggleLiveChannelSchedule,
  deleteLiveChannel,
  upsertRadioStation,
  reorderRadioStations,
  toggleRadioStationActive,
  deleteRadioStation,
  upsertRadioAd,
  reorderRadioAds,
  toggleRadioAdActive,
  deleteRadioAd,
} from '../../services/contentStore';
import { extractYouTubeId, isValidUrlOrEmpty } from '../../utils/security';
import { copyTextToClipboard } from '../../utils/clipboard';

function slugifyStationId(value = '') {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function LiveChannelsManager({ store, onNotify }) {
  const [activeSubTab, setActiveSubTab] = useState('tv'); // 'tv' | 'radio' | 'ads'
  const tvChannels = store.liveChannels || [];
  const radioStations = store.radioStations || [];
  const radioAds = store.radioAds || [];

  // Modals
  const [isTvModalOpen, setIsTvModalOpen] = useState(false);
  const [editingChannel, setEditingChannel] = useState(null);
  const [deleteTvTarget, setDeleteTvTarget] = useState(null);
  const [tvError, setTvError] = useState('');
  const [tvPlacement, setTvPlacement] = useState('bottom');

  const [isRadioModalOpen, setIsRadioModalOpen] = useState(false);
  const [editingRadio, setEditingRadio] = useState(null);
  const [deleteRadioTarget, setDeleteRadioTarget] = useState(null);
  const [radioError, setRadioError] = useState('');
  const [radioPlacement, setRadioPlacement] = useState('bottom');
  const [radioIdManuallyEdited, setRadioIdManuallyEdited] = useState(false);
  const [copiedRadioId, setCopiedRadioId] = useState(null);

  const [isAdModalOpen, setIsAdModalOpen] = useState(false);
  const [editingAd, setEditingAd] = useState(null);
  const [deleteAdTarget, setDeleteAdTarget] = useState(null);
  const [adError, setAdError] = useState('');
  const [adPlacement, setAdPlacement] = useState('bottom');

  // TV Channel Form (matches LiveTvView + liveChannelsData schema)
  const [tvForm, setTvForm] = useState({
    id: '',
    name: '',
    shortName: '',
    category: 'Nigeria',
    country: 'Nigeria',
    videoId: '',
    streamUrl: '',
    logoImg: '',
    officialUrl: '',
    isActive: true,
    showSchedule: true,
  });

  // Radio Station Form
  const [radioForm, setRadioForm] = useState({
    id: '',
    name: '',
    frequency: '99.9 FM',
    city: 'Lagos',
    state: 'Lagos State',
    category: 'Music & Hits',
    genre: 'Afrobeats & Talk',
    streamUrl: '',
    backupStreamUrl: '',
    logo: '',
    currentShow: 'The Daily Drive',
    host: 'On-Air Host',
    accentColor: '#1d70b8',
    isLive: true,
  });

  // Radio Sponsor Ad Form
  const [adForm, setAdForm] = useState({
    id: '',
    type: 'image',
    title: '',
    subtitle: '',
    sponsor: '',
    imageUrl: '',
    videoUrl: '',
    qrUrl: 'https://africandiasporachannels.com',
    qrLabel: 'SCAN TO',
    dateDetail: '',
    phoneDetail: '',
    isActive: true,
    showQrCode: true,
    showQrLabel: true,
    showDateDetail: true,
    showPhoneDetail: true,
    showProgressBar: true,
    showHeader: true,
    showNavigation: true,
    autoPlay: true,
  });

  const handleMoveItem = (list, idx, dir, saveFn, itemLabel) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const next = [...list];
    [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
    saveFn(next);
    if (onNotify) onNotify('info', `Updated ${itemLabel} order`);
  };

  const handleOpenCreateTv = () => {
    setEditingChannel(null);
    setTvError('');
    setTvPlacement('bottom');
    setTvForm({
      id: `channel-${Date.now().toString(36)}`,
      name: '',
      shortName: '',
      category: 'Nigeria',
      country: 'Nigeria',
      videoId: '',
      streamUrl: '',
      logoImg: '/images/channels/channelstv.png',
      officialUrl: '',
      isActive: true,
      showSchedule: true,
    });
    setIsTvModalOpen(true);
  };

  const handleOpenEditTv = (ch) => {
    setEditingChannel(ch);
    setTvError('');
    setTvPlacement('keep');
    setTvForm({
      id: ch.id,
      name: ch.name || ch.channelName || ch.title || '',
      shortName: ch.shortName || ch.name || '',
      category: ch.category || 'Nigeria',
      country: ch.country || 'Nigeria',
      videoId: ch.videoId || ch.youtubeId || '',
      streamUrl: ch.streamUrl || '',
      logoImg: ch.logoImg || ch.image || '',
      officialUrl: ch.officialUrl || '',
      isActive: ch.isActive !== false,
      showSchedule: ch.showSchedule !== false,
    });
    setIsTvModalOpen(true);
  };

  const handleSaveTv = (e) => {
    e.preventDefault();
    setTvError('');
    if (!tvForm.name.trim()) {
      setTvError('Channel name is required.');
      return;
    }
    if (
      !isValidUrlOrEmpty(tvForm.streamUrl, false) ||
      !isValidUrlOrEmpty(tvForm.logoImg, true) ||
      !isValidUrlOrEmpty(tvForm.officialUrl, false)
    ) {
      setTvError('Stream URL, Official URL, and Logo path must be valid links.');
      return;
    }

    const ytClean = extractYouTubeId(tvForm.videoId);
    upsertLiveChannel(
      {
        ...tvForm,
        name: tvForm.name.trim(),
        shortName: (tvForm.shortName || tvForm.name).trim(),
        videoId: ytClean,
      },
      tvPlacement
    );
    setIsTvModalOpen(false);
    if (onNotify) onNotify('success', `Saved TV channel "${tvForm.name.trim()}"`);
  };

  const handleOpenCreateRadio = () => {
    setEditingRadio(null);
    setRadioError('');
    setRadioPlacement('bottom');
    setRadioIdManuallyEdited(false);
    setRadioForm({
      id: '',
      name: '',
      frequency: '99.9 FM',
      city: 'Lagos',
      state: 'Lagos State',
      category: 'Music & Hits',
      genre: 'Afrobeats & Talk',
      streamUrl: '',
      backupStreamUrl: '',
      logo: '/images/channels/coolfm.svg',
      currentShow: 'The Morning Rush',
      host: 'Morning Host',
      accentColor: '#1d70b8',
      isLive: true,
    });
    setIsRadioModalOpen(true);
  };

  const handleOpenEditRadio = (st) => {
    setEditingRadio(st);
    setRadioError('');
    setRadioPlacement('keep');
    setRadioIdManuallyEdited(true);
    setRadioForm({
      id: st.id,
      name: st.name || '',
      frequency: st.frequency || '',
      city: st.city || '',
      state: st.state || '',
      category: st.category || 'Music & Hits',
      genre: st.genre || '',
      streamUrl: st.streamUrl || '',
      backupStreamUrl: st.backupStreamUrl || '',
      logo: st.logo || '',
      currentShow: st.currentShow || '',
      host: st.host || '',
      accentColor: st.accentColor || '#1d70b8',
      isLive: st.isLive !== false && st.isActive !== false,
    });
    setIsRadioModalOpen(true);
  };

  const handleCopyRadioLink = async (station) => {
    if (!station?.id || typeof window === 'undefined') return;
    const url = `${window.location.origin}/radio/${encodeURIComponent(station.id)}`;
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopiedRadioId(station.id);
      setTimeout(() => setCopiedRadioId((curr) => (curr === station.id ? null : curr)), 2000);
      if (onNotify) onNotify('success', `Copied direct link: /radio/${station.id}`);
    }
  };

  const handleSaveRadio = (e) => {
    e.preventDefault();
    setRadioError('');
    if (!radioForm.name.trim() || !radioForm.streamUrl.trim()) {
      setRadioError('Station name and audio stream URL are required.');
      return;
    }
    const cleanId = slugifyStationId(radioForm.id || radioForm.name);
    if (!cleanId) {
      setRadioError('Please enter a valid Station ID (letters, numbers, and hyphens only).');
      return;
    }
    if (!editingRadio && radioStations.some((s) => s.id.toLowerCase() === cleanId.toLowerCase())) {
      setRadioError(`Station ID "${cleanId}" is already in use. Choose a unique ID for the route link.`);
      return;
    }
    if (!isValidUrlOrEmpty(radioForm.streamUrl, false) || !isValidUrlOrEmpty(radioForm.backupStreamUrl, false)) {
      setRadioError('Stream URLs must start with https:// or http://.');
      return;
    }

    upsertRadioStation(
      {
        ...radioForm,
        id: cleanId,
        name: radioForm.name.trim(),
        isActive: radioForm.isLive !== false,
      },
      radioPlacement
    );
    setIsRadioModalOpen(false);
    if (onNotify) onNotify('success', `Saved radio station "${radioForm.name.trim()}" (/radio/${cleanId})`);
  };

  const handleOpenCreateAd = () => {
    setEditingAd(null);
    setAdError('');
    setAdPlacement('bottom');
    setAdForm({
      id: `ad-${Date.now().toString(36)}`,
      type: 'image',
      title: '',
      subtitle: '',
      sponsor: '',
      imageUrl: '/images/1st-dryrun.png',
      videoUrl: '',
      qrUrl: 'https://africandiasporachannels.com',
      qrLabel: 'SCAN TO',
      dateDetail: '',
      phoneDetail: '',
      isActive: true,
      showQrCode: true,
      showQrLabel: true,
      showDateDetail: true,
      showPhoneDetail: true,
      showProgressBar: true,
      showHeader: true,
      showNavigation: true,
      autoPlay: true,
    });
    setIsAdModalOpen(true);
  };

  const handleOpenEditAd = (ad) => {
    setEditingAd(ad);
    setAdError('');
    setAdPlacement('keep');
    setAdForm({
      id: ad.id,
      type: ad.type || 'image',
      title: ad.title || '',
      subtitle: ad.subtitle || '',
      sponsor: ad.sponsor || '',
      imageUrl: ad.imageUrl || '',
      videoUrl: ad.videoUrl || '',
      qrUrl: ad.qrUrl || 'https://africandiasporachannels.com',
      qrLabel: ad.qrLabel || 'SCAN TO',
      dateDetail: ad.dateDetail || '',
      phoneDetail: ad.phoneDetail || '',
      isActive: ad.isActive !== false,
      showQrCode: ad.showQrCode !== false,
      showQrLabel: ad.showQrLabel !== false,
      showDateDetail: ad.showDateDetail !== false,
      showPhoneDetail: ad.showPhoneDetail !== false,
      showProgressBar: ad.showProgressBar !== false,
      showHeader: ad.showHeader !== false,
      showNavigation: ad.showNavigation !== false,
      autoPlay: ad.autoPlay !== false,
    });
    setIsAdModalOpen(true);
  };

  const handleSaveAd = (e) => {
    e.preventDefault();
    setAdError('');
    if (!adForm.title.trim()) {
      setAdError('Ad campaign title is required.');
      return;
    }
    if (
      !isValidUrlOrEmpty(adForm.imageUrl, true) ||
      !isValidUrlOrEmpty(adForm.videoUrl, true) ||
      !isValidUrlOrEmpty(adForm.qrUrl, false)
    ) {
      setAdError('Image, video, and QR target URLs must be valid links.');
      return;
    }

    upsertRadioAd(adForm, adPlacement);
    setIsAdModalOpen(false);
    if (onNotify) onNotify('success', `Saved radio sponsor ad "${adForm.title.trim()}"`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Signal className="w-5 h-5 text-amber-400" />
            <span>Live Television, Radio &amp; Sponsor Ads</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Manage Live TV feeds (YouTube Live / HLS .m3u8), FM radio streams, and full-stage radio sponsor campaigns.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeSubTab === 'tv' && (
            <button
              type="button"
              onClick={handleOpenCreateTv}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-2 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add TV Channel</span>
            </button>
          )}
          {activeSubTab === 'radio' && (
            <button
              type="button"
              onClick={handleOpenCreateRadio}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-2 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Radio Station</span>
            </button>
          )}
          {activeSubTab === 'ads' && (
            <button
              type="button"
              onClick={handleOpenCreateAd}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-2 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Sponsor Ad</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setActiveSubTab('tv')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
            activeSubTab === 'tv'
              ? 'bg-amber-500 text-neutral-950 shadow-sm'
              : 'bg-[#0E131C] text-neutral-300 hover:text-white hover:bg-neutral-800'
          }`}
        >
          <Tv className="w-4 h-4" />
          <span>Live TV Channels ({tvChannels.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('radio')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
            activeSubTab === 'radio'
              ? 'bg-amber-500 text-neutral-950 shadow-sm'
              : 'bg-[#0E131C] text-neutral-300 hover:text-white hover:bg-neutral-800'
          }`}
        >
          <Radio className="w-4 h-4" />
          <span>Radio Stations ({radioStations.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('ads')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
            activeSubTab === 'ads'
              ? 'bg-amber-500 text-neutral-950 shadow-sm'
              : 'bg-[#0E131C] text-neutral-300 hover:text-white hover:bg-neutral-800'
          }`}
        >
          <Megaphone className="w-4 h-4" />
          <span>Radio Sponsor Ads ({radioAds.length})</span>
        </button>
      </div>

      {/* Live TV Channels List */}
      {activeSubTab === 'tv' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tvChannels.map((ch, idx) => {
            const isEnabled = ch.isActive !== false;
            return (
              <div
                key={ch.id}
                className={`bg-[#0E131C] border rounded-xl p-4 flex flex-col justify-between group transition-all ${
                  isEnabled ? 'border-white/10 hover:border-white/20' : 'border-white/5 opacity-60'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 rounded-xl bg-black border border-white/10 p-1.5 flex items-center justify-center shrink-0">
                    <img
                      src={ch.logoImg || '/images/channels/channelstv.png'}
                      alt={ch.name}
                      className="max-h-full max-w-full object-contain"
                      onError={(e) => {
                        e.target.src = '/images/channels/channelstv.png';
                      }}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono text-neutral-500">#{idx + 1}</span>
                      <span className={`w-2 h-2 rounded-full ${isEnabled ? 'bg-emerald-500' : 'bg-neutral-600'}`} />
                      <span className="text-[10px] font-mono font-bold text-neutral-400 uppercase tracking-wider">
                        {ch.country || 'Nigeria'} · {isEnabled ? 'ACTIVE' : 'DISABLED'}
                      </span>
                    </div>
                    <h4 className="font-semibold text-white text-sm mt-0.5 truncate group-hover:text-amber-400 transition-colors">
                      {ch.name}
                    </h4>
                    <p className="text-xs text-neutral-500 font-mono truncate mt-0.5 flex items-center gap-1.5">
                      <span className="truncate">ID: {ch.id}</span>
                      {ch.showSchedule === false && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400 shrink-0">
                          No Schedule
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    {ch.streamUrl ? (
                      <span className="text-cyan-400 font-mono text-[11px] truncate max-w-[140px] inline-block">
                        HLS: {ch.streamUrl}
                      </span>
                    ) : ch.videoId ? (
                      <span className="text-red-400 font-mono text-[11px] flex items-center gap-1">
                        <Play className="w-3 h-3 fill-current shrink-0" />
                        <span className="truncate">YT: {ch.videoId}</span>
                      </span>
                    ) : (
                      <span className="text-neutral-500 text-[11px]">No feed URL</span>
                    )}
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveItem(tvChannels, idx, -1, reorderLiveChannels, 'Live TV')}
                      className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-25 text-neutral-300"
                      title="Move Before"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === tvChannels.length - 1}
                      onClick={() => handleMoveItem(tvChannels, idx, 1, reorderLiveChannels, 'Live TV')}
                      className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-25 text-neutral-300"
                      title="Move After"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = toggleLiveChannelSchedule(ch.id);
                        if (onNotify) {
                          onNotify(
                            'info',
                            `Program schedule ${next ? 'enabled' : 'hidden'} for "${ch.name}"`
                          );
                        }
                      }}
                      className={`p-1.5 rounded-lg transition-colors ${
                        ch.showSchedule !== false
                          ? 'hover:bg-white/10 text-amber-400'
                          : 'bg-white/5 hover:bg-white/10 text-neutral-500'
                      }`}
                      title={
                        ch.showSchedule !== false
                          ? 'Program Schedule ON — Click to turn OFF for this channel'
                          : 'Program Schedule OFF — Click to turn ON for this channel'
                      }
                    >
                      <Calendar className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = toggleLiveChannelActive(ch.id);
                        if (onNotify) onNotify('info', `${next ? 'Enabled' : 'Disabled'} "${ch.name}"`);
                      }}
                      className={`p-1.5 rounded-lg transition-colors ${
                        isEnabled
                          ? 'hover:bg-white/10 text-emerald-400'
                          : 'bg-white/5 hover:bg-white/10 text-neutral-400'
                      }`}
                      title={isEnabled ? 'Disable Channel (Hide without deleting)' : 'Enable Channel'}
                    >
                      {isEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEditTv(ch)}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-neutral-300 hover:text-white transition-colors"
                      title="Edit Channel"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTvTarget(ch)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/20 text-neutral-400 hover:text-rose-400 transition-colors"
                      title="Remove Channel"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Radio Stations List */}
      {activeSubTab === 'radio' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {radioStations.map((st, idx) => {
            const isEnabled = st.isLive !== false && st.isActive !== false;
            return (
              <div
                key={st.id}
                className={`bg-[#0E131C] border rounded-xl p-4 flex flex-col justify-between group transition-all ${
                  isEnabled ? 'border-white/10 hover:border-white/20' : 'border-white/5 opacity-60'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 rounded-xl bg-neutral-900 border border-white/10 p-1.5 flex items-center justify-center shrink-0">
                    <img
                      src={st.logo || '/images/channels/coolfm.svg'}
                      alt={st.name}
                      className="max-h-full max-w-full object-contain"
                      onError={(e) => {
                        e.target.src = '/images/channels/coolfm.svg';
                      }}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono text-neutral-500">#{idx + 1}</span>
                      <span className="text-[11px] font-mono font-bold text-amber-400">
                        {st.frequency || 'FM'}
                      </span>
                      <span className="text-neutral-600">·</span>
                      <span className="text-xs text-neutral-400 truncate">{st.city}</span>
                      {!isEnabled && (
                        <span className="text-[10px] font-mono uppercase text-neutral-400 bg-neutral-800 px-1.5 py-0.5 rounded">
                          Disabled
                        </span>
                      )}
                    </div>
                    <h4 className="font-semibold text-white text-sm mt-0.5 truncate group-hover:text-amber-400 transition-colors">
                      {st.name}
                    </h4>
                    <p className="text-xs text-neutral-400 line-clamp-1 mt-0.5">
                      {st.currentShow ? `${st.currentShow} (${st.host || 'Live'})` : st.genre}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleCopyRadioLink(st)}
                    className="text-amber-400/90 hover:text-amber-300 font-mono text-[11px] truncate max-w-[145px] flex items-center gap-1 cursor-pointer"
                    title={`Copy direct link: /radio/${st.id}`}
                  >
                    {copiedRadioId === st.id ? (
                      <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                    ) : (
                      <Link2 className="w-3 h-3 shrink-0" />
                    )}
                    <span className="truncate">/radio/{st.id}</span>
                  </button>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveItem(radioStations, idx, -1, reorderRadioStations, 'Radio')}
                      className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-25 text-neutral-300"
                      title="Move Before"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === radioStations.length - 1}
                      onClick={() => handleMoveItem(radioStations, idx, 1, reorderRadioStations, 'Radio')}
                      className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-25 text-neutral-300"
                      title="Move After"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = toggleRadioStationActive(st.id);
                        if (onNotify) onNotify('info', `${next ? 'Enabled' : 'Disabled'} "${st.name}"`);
                      }}
                      className={`p-1.5 rounded-lg transition-colors ${
                        isEnabled
                          ? 'hover:bg-white/10 text-emerald-400'
                          : 'bg-white/5 hover:bg-white/10 text-neutral-400'
                      }`}
                      title={isEnabled ? 'Disable Station' : 'Enable Station'}
                    >
                      {isEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEditRadio(st)}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-neutral-300 hover:text-white transition-colors"
                      title="Edit Radio Station"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteRadioTarget(st)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/20 text-neutral-400 hover:text-rose-400 transition-colors"
                      title="Remove Station"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Radio Sponsor Ads List */}
      {activeSubTab === 'ads' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {radioAds.map((ad, idx) => {
            const isEnabled = ad.isActive !== false;
            return (
              <div
                key={ad.id}
                className={`bg-[#0E131C] border rounded-xl p-4 flex items-center justify-between gap-4 transition-all ${
                  isEnabled ? 'border-white/10' : 'border-white/5 opacity-60'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={ad.imageUrl || '/images/1st-dryrun.png'}
                    alt={ad.title}
                    className="w-20 h-14 rounded-lg object-cover border border-white/10 shrink-0"
                    onError={(e) => {
                      e.target.src = '/images/1st-dryrun.png';
                    }}
                  />
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono uppercase text-amber-400 flex items-center gap-1.5">
                      <span className="text-neutral-500">#{idx + 1}</span>
                      <span>
                        {ad.type === 'video' ? 'Video Promo' : 'Flyer Ad'} · {ad.sponsor || 'Sponsor'}
                      </span>
                      {!isEnabled && (
                        <span className="text-neutral-400 bg-neutral-800 px-1.5 py-0.5 rounded">Disabled</span>
                      )}
                    </div>
                    <h4 className="font-semibold text-white text-sm truncate">{ad.title}</h4>
                    <p className="text-xs text-neutral-400 truncate">{ad.dateDetail || ad.subtitle}</p>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap text-[10px] font-mono">
                      <span
                        className={`px-1.5 py-0.5 rounded border ${
                          ad.showQrCode !== false
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : 'bg-neutral-800 text-neutral-500 border-white/5'
                        }`}
                      >
                        QR: {ad.showQrCode !== false ? 'ON' : 'OFF'}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded border ${
                          ad.showDateDetail !== false || ad.showPhoneDetail !== false
                            ? 'bg-blue-500/10 text-blue-300 border-blue-500/20'
                            : 'bg-neutral-800 text-neutral-500 border-white/5'
                        }`}
                      >
                        Details: {ad.showDateDetail !== false || ad.showPhoneDetail !== false ? 'ON' : 'OFF'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveItem(radioAds, idx, -1, reorderRadioAds, 'Sponsor Ads')}
                    className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-25 text-neutral-300"
                    title="Move Before"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === radioAds.length - 1}
                    onClick={() => handleMoveItem(radioAds, idx, 1, reorderRadioAds, 'Sponsor Ads')}
                    className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-25 text-neutral-300"
                    title="Move After"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = toggleRadioAdActive(ad.id);
                      if (onNotify) onNotify('info', `${next ? 'Enabled' : 'Disabled'} "${ad.title}"`);
                    }}
                    className={`p-1.5 rounded-lg transition-colors ${
                      isEnabled
                        ? 'hover:bg-white/10 text-emerald-400'
                        : 'bg-white/5 hover:bg-white/10 text-neutral-400'
                    }`}
                    title={isEnabled ? 'Disable Ad' : 'Enable Ad'}
                  >
                    {isEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEditAd(ad)}
                    className="p-1.5 rounded-lg hover:bg-white/10 text-neutral-300 hover:text-white"
                    title="Edit Ad"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteAdTarget(ad)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/20 text-neutral-400 hover:text-rose-400"
                    title="Delete Ad"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TV Channel Modal */}
      {isTvModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-[#0F141C] border border-white/10 rounded-2xl shadow-2xl p-6 text-white my-8">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Tv className="w-5 h-5 text-amber-400" />
                <span>{editingChannel ? 'Edit Live TV Channel' : 'Add Live TV Channel'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsTvModalOpen(false)}
                className="p-1 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTv} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Channel Name *</label>
                  <input
                    type="text"
                    required
                    value={tvForm.name}
                    onChange={(e) => setTvForm({ ...tvForm, name: e.target.value })}
                    placeholder="e.g. Carnival Calabar TV"
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Short Name</label>
                  <input
                    type="text"
                    value={tvForm.shortName}
                    onChange={(e) => setTvForm({ ...tvForm, shortName: e.target.value })}
                    placeholder="e.g. Carnival Calabar"
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Channel ID (Schedule Key)</label>
                  <input
                    type="text"
                    value={tvForm.id}
                    disabled={Boolean(editingChannel)}
                    onChange={(e) => setTvForm({ ...tvForm, id: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-neutral-400 font-mono text-[11px] disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Country / Region</label>
                  <input
                    type="text"
                    value={tvForm.country}
                    onChange={(e) => setTvForm({ ...tvForm, country: e.target.value, category: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="bg-neutral-900/70 p-4 rounded-xl border border-white/10 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Play className="w-3.5 h-3.5" />
                  <span>Live Broadcast Stream Feed</span>
                </div>

                <div>
                  <label className="block font-medium text-neutral-300 mb-1">
                    YouTube Live URL or 11-char Video ID
                  </label>
                  <input
                    type="text"
                    value={tvForm.videoId}
                    onChange={(e) => setTvForm({ ...tvForm, videoId: e.target.value })}
                    placeholder="e.g. jS53mdolW9Y"
                    className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-lg text-white font-mono text-[11px] focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block font-medium text-neutral-300 mb-1">
                    Direct HLS Stream URL (.m3u8) (Takes priority if provided)
                  </label>
                  <input
                    type="text"
                    value={tvForm.streamUrl}
                    onChange={(e) => setTvForm({ ...tvForm, streamUrl: e.target.value })}
                    placeholder="https://.../playlist.m3u8"
                    className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-lg text-white font-mono text-[11px] focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Channel Logo URL</label>
                  <input
                    type="text"
                    value={tvForm.logoImg}
                    onChange={(e) => setTvForm({ ...tvForm, logoImg: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Station Portal URL</label>
                  <input
                    type="text"
                    value={tvForm.officialUrl}
                    onChange={(e) => setTvForm({ ...tvForm, officialUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Channel Order / Placement</label>
                <select
                  value={tvPlacement}
                  onChange={(e) => setTvPlacement(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                >
                  {editingChannel && <option value="keep">Keep Current Position</option>}
                  <option value="top">Top (First Channel)</option>
                  <option value="bottom">End (Last Channel)</option>
                  {tvChannels
                    .filter((item) => item.id !== editingChannel?.id)
                    .map((item) => (
                      <React.Fragment key={item.id}>
                        <option value={`before:${item.id}`}>Before: {item.name}</option>
                        <option value={`after:${item.id}`}>After: {item.name}</option>
                      </React.Fragment>
                    ))}
                </select>
              </div>

              <div className="space-y-2.5 bg-neutral-900/50 border border-white/10 rounded-xl p-3.5">
                <label className="flex items-center gap-2 text-neutral-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tvForm.isActive}
                    onChange={(e) => setTvForm({ ...tvForm, isActive: e.target.checked })}
                    className="rounded border-white/20 bg-neutral-900 text-amber-500 focus:ring-amber-500"
                  />
                  <span>Channel visible &amp; active in Live TV Guide and On Now row</span>
                </label>

                <label className="flex items-center gap-2 text-neutral-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tvForm.showSchedule !== false}
                    onChange={(e) => setTvForm({ ...tvForm, showSchedule: e.target.checked })}
                    className="rounded border-white/20 bg-neutral-900 text-amber-500 focus:ring-amber-500"
                  />
                  <span>Show 24-hour program schedule on Live TV page (turn off if station has no schedule)</span>
                </label>
              </div>

              {tvError && (
                <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{tvError}</span>
                </div>
              )}

              <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsTvModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Channel</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Radio Station Modal */}
      {isRadioModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-[#0F141C] border border-white/10 rounded-2xl shadow-2xl p-6 text-white my-8">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Radio className="w-5 h-5 text-amber-400" />
                <span>{editingRadio ? 'Edit Radio Station' : 'Add Radio Station'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsRadioModalOpen(false)}
                className="p-1 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRadio} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Station Name *</label>
                  <input
                    type="text"
                    required
                    value={radioForm.name}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setRadioForm((prev) => ({
                        ...prev,
                        name: nextName,
                        id: !editingRadio && !radioIdManuallyEdited ? slugifyStationId(nextName) : prev.id,
                      }));
                    }}
                    placeholder="e.g. Cool FM Lagos"
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Frequency</label>
                  <input
                    type="text"
                    value={radioForm.frequency}
                    onChange={(e) => setRadioForm({ ...radioForm, frequency: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">
                  Station ID (Direct Route Link Slug) *
                </label>
                <input
                  type="text"
                  value={radioForm.id}
                  disabled={Boolean(editingRadio)}
                  onChange={(e) => {
                    setRadioIdManuallyEdited(true);
                    const raw = e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
                    setRadioForm({ ...radioForm, id: raw });
                  }}
                  onBlur={() => {
                    if (!editingRadio) {
                      setRadioForm((prev) => ({ ...prev, id: slugifyStationId(prev.id) }));
                    }
                  }}
                  placeholder="e.g. cool-fm-lagos"
                  className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-lg text-amber-300 font-mono text-[11px] focus:outline-none focus:border-amber-500 disabled:opacity-60"
                />
                <p className="text-[11px] text-neutral-400 mt-1 font-mono">
                  Direct Link Preview:{' '}
                  <span className="text-emerald-400">
                    /radio/{slugifyStationId(radioForm.id || radioForm.name) || 'your-station-id'}
                  </span>
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">City</label>
                  <input
                    type="text"
                    value={radioForm.city}
                    onChange={(e) => setRadioForm({ ...radioForm, city: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">State</label>
                  <input
                    type="text"
                    value={radioForm.state}
                    onChange={(e) => setRadioForm({ ...radioForm, state: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Category</label>
                  <input
                    type="text"
                    value={radioForm.category}
                    onChange={(e) => setRadioForm({ ...radioForm, category: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Live Audio Stream URL *</label>
                <input
                  type="url"
                  required
                  value={radioForm.streamUrl}
                  onChange={(e) => setRadioForm({ ...radioForm, streamUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-lg text-white font-mono text-[11px] focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Backup Audio Stream URL</label>
                <input
                  type="url"
                  value={radioForm.backupStreamUrl}
                  onChange={(e) => setRadioForm({ ...radioForm, backupStreamUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-lg text-white font-mono text-[11px] focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Current Show</label>
                  <input
                    type="text"
                    value={radioForm.currentShow}
                    onChange={(e) => setRadioForm({ ...radioForm, currentShow: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Host</label>
                  <input
                    type="text"
                    value={radioForm.host}
                    onChange={(e) => setRadioForm({ ...radioForm, host: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Station Order / Placement</label>
                <select
                  value={radioPlacement}
                  onChange={(e) => setRadioPlacement(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                >
                  {editingRadio && <option value="keep">Keep Current Position</option>}
                  <option value="top">Top (First Station)</option>
                  <option value="bottom">End (Last Station)</option>
                  {radioStations
                    .filter((item) => item.id !== editingRadio?.id)
                    .map((item) => (
                      <React.Fragment key={item.id}>
                        <option value={`before:${item.id}`}>Before: {item.name}</option>
                        <option value={`after:${item.id}`}>After: {item.name}</option>
                      </React.Fragment>
                    ))}
                </select>
              </div>

              <label className="flex items-center gap-2 text-neutral-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={radioForm.isLive}
                  onChange={(e) => setRadioForm({ ...radioForm, isLive: e.target.checked })}
                  className="rounded border-white/20 bg-neutral-900 text-amber-500 focus:ring-amber-500"
                />
                <span>Station active &amp; visible in Radio Directory</span>
              </label>

              {radioError && (
                <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300">
                  {radioError}
                </div>
              )}

              <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsRadioModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Station</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sponsor Ad Modal */}
      {isAdModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-[#0F141C] border border-white/10 rounded-2xl shadow-2xl p-6 text-white my-8">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-amber-400" />
                <span>{editingAd ? 'Edit Radio Sponsor Ad' : 'Add Radio Sponsor Ad'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAdModalOpen(false)}
                className="p-1 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAd} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Campaign Title *</label>
                  <input
                    type="text"
                    required
                    value={adForm.title}
                    onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Media Type</label>
                  <select
                    value={adForm.type}
                    onChange={(e) => setAdForm({ ...adForm, type: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="image">Flyer Image</option>
                    <option value="video">Promo Video (MP4)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Flyer / Poster Image URL</label>
                  <input
                    type="text"
                    value={adForm.imageUrl}
                    onChange={(e) => setAdForm({ ...adForm, imageUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Video URL (if type = video)</label>
                  <input
                    type="text"
                    value={adForm.videoUrl}
                    onChange={(e) => setAdForm({ ...adForm, videoUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">QR Code Destination URL</label>
                  <input
                    type="url"
                    value={adForm.qrUrl}
                    onChange={(e) => setAdForm({ ...adForm, qrUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white font-mono text-[11px] focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">QR Label</label>
                  <input
                    type="text"
                    value={adForm.qrLabel}
                    onChange={(e) => setAdForm({ ...adForm, qrLabel: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Event Date / Time Line</label>
                <input
                  type="text"
                  value={adForm.dateDetail}
                  onChange={(e) => setAdForm({ ...adForm, dateDetail: e.target.value })}
                  placeholder="Sun. Oct 18 | 10:00am WAT | Gate: Free Entry"
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Contact Phone Line</label>
                <input
                  type="text"
                  value={adForm.phoneDetail}
                  onChange={(e) => setAdForm({ ...adForm, phoneDetail: e.target.value })}
                  placeholder="234 803 700 1200 or 234 802 999 4411"
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Ad Order / Placement</label>
                <select
                  value={adPlacement}
                  onChange={(e) => setAdPlacement(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                >
                  {editingAd && <option value="keep">Keep Current Position</option>}
                  <option value="top">Top (First Ad)</option>
                  <option value="bottom">End (Last Ad)</option>
                  {radioAds
                    .filter((item) => item.id !== editingAd?.id)
                    .map((item) => (
                      <React.Fragment key={item.id}>
                        <option value={`before:${item.id}`}>Before: {item.title}</option>
                        <option value={`after:${item.id}`}>After: {item.title}</option>
                      </React.Fragment>
                    ))}
                </select>
              </div>

              {/* Feature Visibility Toggles for Radio Player Ad Stage */}
              <div className="bg-neutral-900/70 border border-white/10 rounded-xl p-4 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Ad Display &amp; Feature Toggles</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="flex items-center gap-2 text-neutral-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adForm.showQrCode !== false}
                      onChange={(e) => setAdForm({ ...adForm, showQrCode: e.target.checked })}
                      className="rounded border-white/20 bg-neutral-900 text-amber-500 focus:ring-amber-500"
                    />
                    <span>Show QR Code</span>
                  </label>
                  <label className="flex items-center gap-2 text-neutral-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adForm.showQrLabel !== false}
                      disabled={adForm.showQrCode === false}
                      onChange={(e) => setAdForm({ ...adForm, showQrLabel: e.target.checked })}
                      className="rounded border-white/20 bg-neutral-900 text-amber-500 focus:ring-amber-500 disabled:opacity-40"
                    />
                    <span>Show QR Label (&ldquo;SCAN TO&rdquo;)</span>
                  </label>
                  <label className="flex items-center gap-2 text-neutral-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adForm.showDateDetail !== false}
                      onChange={(e) => setAdForm({ ...adForm, showDateDetail: e.target.checked })}
                      className="rounded border-white/20 bg-neutral-900 text-amber-500 focus:ring-amber-500"
                    />
                    <span>Show Date / Time / Gate Line</span>
                  </label>
                  <label className="flex items-center gap-2 text-neutral-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adForm.showPhoneDetail !== false}
                      onChange={(e) => setAdForm({ ...adForm, showPhoneDetail: e.target.checked })}
                      className="rounded border-white/20 bg-neutral-900 text-amber-500 focus:ring-amber-500"
                    />
                    <span>Show Contact Phone Line</span>
                  </label>
                  <label className="flex items-center gap-2 text-neutral-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adForm.showProgressBar !== false}
                      onChange={(e) => setAdForm({ ...adForm, showProgressBar: e.target.checked })}
                      className="rounded border-white/20 bg-neutral-900 text-amber-500 focus:ring-amber-500"
                    />
                    <span>Show Progress Line</span>
                  </label>
                  <label className="flex items-center gap-2 text-neutral-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adForm.showHeader !== false}
                      onChange={(e) => setAdForm({ ...adForm, showHeader: e.target.checked })}
                      className="rounded border-white/20 bg-neutral-900 text-amber-500 focus:ring-amber-500"
                    />
                    <span>Show Top City / Label Header</span>
                  </label>
                  <label className="flex items-center gap-2 text-neutral-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adForm.showNavigation !== false}
                      onChange={(e) => setAdForm({ ...adForm, showNavigation: e.target.checked })}
                      className="rounded border-white/20 bg-neutral-900 text-amber-500 focus:ring-amber-500"
                    />
                    <span>Show Prev/Next Arrows &amp; Dots</span>
                  </label>
                  <label className="flex items-center gap-2 text-neutral-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adForm.autoPlay !== false}
                      onChange={(e) => setAdForm({ ...adForm, autoPlay: e.target.checked })}
                      className="rounded border-white/20 bg-neutral-900 text-amber-500 focus:ring-amber-500"
                    />
                    <span>Auto-Advance Carousel</span>
                  </label>
                </div>
              </div>

              <label className="flex items-center gap-2 text-neutral-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={adForm.isActive}
                  onChange={(e) => setAdForm({ ...adForm, isActive: e.target.checked })}
                  className="rounded border-white/20 bg-neutral-900 text-amber-500 focus:ring-amber-500"
                />
                <span>Sponsor ad active &amp; visible in Radio Player</span>
              </label>

              {adError && (
                <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300">
                  {adError}
                </div>
              )}

              <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAdModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Ad</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete TV Confirmation */}
      {deleteTvTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-[#0F141C] border border-white/10 rounded-2xl p-6 text-white text-center">
            <Trash2 className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">Delete Channel?</h3>
            <p className="text-xs text-neutral-400 mt-1 mb-5">
              Remove <span className="text-white font-semibold">"{deleteTvTarget.name}"</span> from live broadcasts?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteTvTarget(null)}
                className="flex-1 py-2 px-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteLiveChannel(deleteTvTarget.id);
                  setDeleteTvTarget(null);
                  if (onNotify) onNotify('success', 'TV channel deleted');
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Radio Confirmation */}
      {deleteRadioTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-[#0F141C] border border-white/10 rounded-2xl p-6 text-white text-center">
            <Trash2 className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">Delete Radio Station?</h3>
            <p className="text-xs text-neutral-400 mt-1 mb-5">
              Remove <span className="text-white font-semibold">"{deleteRadioTarget.name}"</span>?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteRadioTarget(null)}
                className="flex-1 py-2 px-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteRadioStation(deleteRadioTarget.id);
                  setDeleteRadioTarget(null);
                  if (onNotify) onNotify('success', 'Radio station deleted');
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Ad Confirmation */}
      {deleteAdTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-[#0F141C] border border-white/10 rounded-2xl p-6 text-white text-center">
            <Trash2 className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">Delete Sponsor Ad?</h3>
            <p className="text-xs text-neutral-400 mt-1 mb-5">
              Remove <span className="text-white font-semibold">"{deleteAdTarget.title}"</span>?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteAdTarget(null)}
                className="flex-1 py-2 px-3 rounded-xl bg-neutral-900 text-neutral-300 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteRadioAd(deleteAdTarget.id);
                  setDeleteAdTarget(null);
                  if (onNotify) onNotify('success', 'Sponsor ad deleted');
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
