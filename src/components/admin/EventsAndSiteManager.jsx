import React, { useState, useEffect } from 'react';
import {
  Calendar,
  MapPin,
  Film,
  Globe,
  Plus,
  Edit2,
  Trash2,
  X,
  Check,
  Mail,
  Share2,
  AlertCircle,
} from 'lucide-react';
import {
  upsertEvent,
  deleteEvent,
  upsertEventSlide,
  deleteEventSlide,
  saveSiteSettings,
} from '../../services/contentStore';
import { isValidUrlOrEmpty } from '../../utils/security';

export function EventsAndSiteManager({ store, onNotify }) {
  const [activeTab, setActiveTab] = useState('events'); // 'events' | 'slides' | 'site'
  const eventsList = store.events || [];
  const slidesList = store.eventSlides || [];

  // Events modal state
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [deleteEventTarget, setDeleteEventTarget] = useState(null);
  const [eventError, setEventError] = useState('');
  const [eventForm, setEventForm] = useState({
    id: '',
    title: '',
    category: 'Calabar Carnival',
    city: 'Calabar',
    date: 'OCT 18, 2026',
    time: '10:00 AM WAT',
    venue: '',
    price: 'Free Public Access',
    ticketUrl: '',
    image: '/images/1st-dryrun.png',
    description: '',
    performerHighlights: '',
    isLiveStreamed: true,
  });

  // Slides modal state
  const [isSlideModalOpen, setIsSlideModalOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState(null);
  const [deleteSlideTarget, setDeleteSlideTarget] = useState(null);
  const [slideError, setSlideError] = useState('');
  const [slideForm, setSlideForm] = useState({
    id: '',
    title: '',
    city: 'Calabar',
    date: 'OCT 18, 2026',
    venue: '',
    category: 'Carnival Calabar',
    videoUrl: '',
    poster: '/images/1st-dryrun.png',
    description: '',
    eventId: '',
  });

  // Site Settings Form
  const [siteForm, setSiteForm] = useState(() => ({
    directEmail: store.siteSettings?.directEmail || 'info@africandiasporachannels.com',
    adsEmail: store.siteSettings?.adsEmail || 'ads@africandiasporachannels.com',
    offices: Array.isArray(store.siteSettings?.offices)
      ? store.siteSettings.offices.join(', ')
      : 'Detroit, MI, London, UK, Calabar, Nigeria',
    copyrightText:
      store.siteSettings?.copyrightText || '© 2026 African Diaspora Channels (ADC). All rights reserved.',
    youtube: store.siteSettings?.socialLinks?.youtube || '',
    facebook: store.siteSettings?.socialLinks?.facebook || '',
    instagram: store.siteSettings?.socialLinks?.instagram || '',
    tiktok: store.siteSettings?.socialLinks?.tiktok || '',
  }));
  const [siteError, setSiteError] = useState('');

  useEffect(() => {
    if (!store.siteSettings) return;
    setSiteForm({
      directEmail: store.siteSettings.directEmail || '',
      adsEmail: store.siteSettings.adsEmail || '',
      offices: Array.isArray(store.siteSettings.offices)
        ? store.siteSettings.offices.join(', ')
        : '',
      copyrightText: store.siteSettings.copyrightText || '',
      youtube: store.siteSettings.socialLinks?.youtube || '',
      facebook: store.siteSettings.socialLinks?.facebook || '',
      instagram: store.siteSettings.socialLinks?.instagram || '',
      tiktok: store.siteSettings.socialLinks?.tiktok || '',
    });
  }, [store.siteSettings]);

  const handleOpenCreateEvent = () => {
    setEditingEvent(null);
    setEventError('');
    setEventForm({
      id: `event-${Date.now().toString(36)}`,
      title: '',
      category: 'Calabar Carnival',
      city: 'Calabar',
      date: 'DEC 28, 2026',
      time: '4:00 PM WAT',
      venue: '',
      price: 'Free Public Access',
      ticketUrl: '',
      image: '/images/1st-dryrun.png',
      description: '',
      performerHighlights: '',
      isLiveStreamed: true,
    });
    setIsEventModalOpen(true);
  };

  const handleOpenEditEvent = (ev) => {
    setEditingEvent(ev);
    setEventError('');
    setEventForm({
      id: ev.id,
      title: ev.title || '',
      category: ev.category || 'Calabar Carnival',
      city: ev.city || '',
      date: ev.date || '',
      time: ev.time || '',
      venue: ev.venue || '',
      price: ev.price || 'Free Public Access',
      ticketUrl: ev.ticketUrl || '',
      image: ev.image || '',
      description: ev.description || '',
      performerHighlights: Array.isArray(ev.performerHighlights)
        ? ev.performerHighlights.join(', ')
        : ev.performerHighlights || '',
      isLiveStreamed: ev.isLiveStreamed !== false,
    });
    setIsEventModalOpen(true);
  };

  const handleSaveEvent = (e) => {
    e.preventDefault();
    setEventError('');
    if (!eventForm.title.trim()) {
      setEventError('Event title is required.');
      return;
    }
    if (!isValidUrlOrEmpty(eventForm.image) || !isValidUrlOrEmpty(eventForm.ticketUrl, false)) {
      setEventError('Please enter valid http(s) or relative image/ticket URLs.');
      return;
    }
    upsertEvent(eventForm);
    setIsEventModalOpen(false);
    if (onNotify) onNotify('success', `Saved event "${eventForm.title.trim()}"`);
  };

  const handleOpenCreateSlide = () => {
    setEditingSlide(null);
    setSlideError('');
    setSlideForm({
      id: `slide-${Date.now().toString(36)}`,
      title: '',
      city: 'Calabar',
      date: 'DEC 28, 2026',
      venue: '',
      category: 'Carnival Calabar',
      videoUrl: '',
      poster: '/images/1st-dryrun.png',
      description: '',
      eventId: eventsList[0]?.id || '',
    });
    setIsSlideModalOpen(true);
  };

  const handleOpenEditSlide = (sl) => {
    setEditingSlide(sl);
    setSlideError('');
    setSlideForm({
      id: sl.id,
      title: sl.title || '',
      city: sl.city || '',
      date: sl.date || '',
      venue: sl.venue || '',
      category: sl.category || '',
      videoUrl: sl.videoUrl || '',
      poster: sl.poster || '',
      description: sl.description || '',
      eventId: sl.eventId || '',
    });
    setIsSlideModalOpen(true);
  };

  const handleSaveSlide = (e) => {
    e.preventDefault();
    setSlideError('');
    if (!slideForm.title.trim()) {
      setSlideError('Slide title is required.');
      return;
    }
    if (!isValidUrlOrEmpty(slideForm.videoUrl) || !isValidUrlOrEmpty(slideForm.poster)) {
      setSlideError('Video URL and Poster URL must be valid links.');
      return;
    }
    upsertEventSlide(slideForm);
    setIsSlideModalOpen(false);
    if (onNotify) onNotify('success', `Saved event hero slide "${slideForm.title.trim()}"`);
  };

  const handleSaveSite = (e) => {
    e.preventDefault();
    setSiteError('');
    const urlsToCheck = [siteForm.youtube, siteForm.facebook, siteForm.instagram, siteForm.tiktok];
    if (urlsToCheck.some((u) => !isValidUrlOrEmpty(u, false))) {
      setSiteError('All social media URLs must start with https:// or http://.');
      return;
    }

    saveSiteSettings({
      directEmail: siteForm.directEmail.trim(),
      adsEmail: siteForm.adsEmail.trim(),
      offices: siteForm.offices,
      copyrightText: siteForm.copyrightText.trim(),
      socialLinks: {
        youtube: siteForm.youtube.trim(),
        facebook: siteForm.facebook.trim(),
        instagram: siteForm.instagram.trim(),
        tiktok: siteForm.tiktok.trim(),
      },
    });
    if (onNotify) onNotify('success', 'Saved Contact & Footer site settings');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-amber-400" />
            <span>Events, Hero Video Teasers &amp; Site Settings</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Update upcoming events, Calabar Carnival promos, contact inboxes, office locations, and footer social links.
          </p>
        </div>

        {activeTab === 'events' && (
          <button
            type="button"
            onClick={handleOpenCreateEvent}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Upcoming Event</span>
          </button>
        )}
        {activeTab === 'slides' && (
          <button
            type="button"
            onClick={handleOpenCreateSlide}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Event Hero Video</span>
          </button>
        )}
      </div>

      {/* Sub Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('events')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
            activeTab === 'events'
              ? 'bg-amber-500 text-neutral-950'
              : 'bg-[#0E131C] text-neutral-300 hover:text-white hover:bg-neutral-800'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Upcoming Events ({eventsList.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('slides')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
            activeTab === 'slides'
              ? 'bg-amber-500 text-neutral-950'
              : 'bg-[#0E131C] text-neutral-300 hover:text-white hover:bg-neutral-800'
          }`}
        >
          <Film className="w-4 h-4" />
          <span>Events Hero Video Slider ({slidesList.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('site')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
            activeTab === 'site'
              ? 'bg-amber-500 text-neutral-950'
              : 'bg-[#0E131C] text-neutral-300 hover:text-white hover:bg-neutral-800'
          }`}
        >
          <Share2 className="w-4 h-4" />
          <span>Contact &amp; Footer Settings</span>
        </button>
      </div>

      {/* Tab 1: Upcoming Events */}
      {activeTab === 'events' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {eventsList.map((ev) => (
            <div
              key={ev.id}
              className="bg-[#0E131C] border border-white/10 rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-video bg-neutral-900 relative overflow-hidden">
                  <img
                    src={ev.image || '/images/1st-dryrun.png'}
                    alt={ev.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = '/images/1st-dryrun.png';
                    }}
                  />
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 text-[10px] font-mono text-amber-300 border border-white/10">
                    {ev.category}
                  </div>
                  <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/75 text-[10px] font-mono text-white border border-white/10 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-rose-400" />
                    <span>{ev.city}</span>
                  </div>
                </div>
                <div className="p-4 space-y-1.5">
                  <div className="text-[11px] font-mono text-amber-400">
                    {ev.date} · {ev.time}
                  </div>
                  <h3 className="text-sm font-bold text-white">{ev.title}</h3>
                  <p className="text-xs text-neutral-400 line-clamp-2">{ev.description}</p>
                </div>
              </div>

              <div className="px-4 py-3 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="font-mono text-neutral-300">{ev.price || 'Free'}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEditEvent(ev)}
                    className="p-1.5 rounded-lg hover:bg-white/10 text-neutral-300 hover:text-white"
                    title="Edit Event"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteEventTarget(ev)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/20 text-neutral-400 hover:text-rose-400"
                    title="Delete Event"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Events Hero Video Slides */}
      {activeTab === 'slides' && (
        <div className="space-y-4">
          {slidesList.map((sl) => (
            <div
              key={sl.id}
              className="bg-[#0E131C] border border-white/10 rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <img
                  src={sl.poster || '/images/1st-dryrun.png'}
                  alt={sl.title}
                  className="w-32 h-20 rounded-xl object-cover border border-white/10 shrink-0"
                  onError={(e) => {
                    e.target.src = '/images/1st-dryrun.png';
                  }}
                />
                <div className="space-y-1">
                  <div className="text-[11px] font-mono text-amber-400">
                    {sl.category} · {sl.city} · {sl.date}
                  </div>
                  <h3 className="text-sm font-bold text-white">{sl.title}</h3>
                  <p className="text-xs text-neutral-400 line-clamp-2 max-w-2xl">{sl.description}</p>
                  {sl.videoUrl && (
                    <div className="text-[11px] font-mono text-cyan-400 truncate max-w-lg">
                      MP4: {sl.videoUrl}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 self-end md:self-center">
                <button
                  type="button"
                  onClick={() => handleOpenEditSlide(sl)}
                  className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-white flex items-center gap-1.5"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Slide</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteSlideTarget(sl)}
                  className="p-1.5 rounded-lg hover:bg-rose-500/20 text-neutral-400 hover:text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Contact & Footer Settings */}
      {activeTab === 'site' && (
        <form onSubmit={handleSaveSite} className="bg-[#0E131C] border border-white/10 rounded-2xl p-6 space-y-5 max-w-3xl text-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-white border-b border-white/10 pb-3">
            <Mail className="w-4 h-4 text-amber-400" />
            <span>Contact Inboxes, Regional Offices &amp; Social Media Links</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium text-neutral-300 mb-1">Direct Contact Email</label>
              <input
                type="email"
                required
                value={siteForm.directEmail}
                onChange={(e) => setSiteForm({ ...siteForm, directEmail: e.target.value })}
                className="w-full px-3 py-2.5 bg-neutral-900 border border-white/10 rounded-xl text-white font-mono focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block font-medium text-neutral-300 mb-1">Advertising &amp; Sponsors Email</label>
              <input
                type="email"
                required
                value={siteForm.adsEmail}
                onChange={(e) => setSiteForm({ ...siteForm, adsEmail: e.target.value })}
                className="w-full px-3 py-2.5 bg-neutral-900 border border-white/10 rounded-xl text-white font-mono focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-neutral-300 mb-1">Broadcast Offices (comma separated)</label>
            <input
              type="text"
              value={siteForm.offices}
              onChange={(e) => setSiteForm({ ...siteForm, offices: e.target.value })}
              placeholder="Detroit, MI, London, UK, Calabar, Nigeria"
              className="w-full px-3 py-2.5 bg-neutral-900 border border-white/10 rounded-xl text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block font-medium text-neutral-300 mb-1">Footer Copyright Text</label>
            <input
              type="text"
              value={siteForm.copyrightText}
              onChange={(e) => setSiteForm({ ...siteForm, copyrightText: e.target.value })}
              className="w-full px-3 py-2.5 bg-neutral-900 border border-white/10 rounded-xl text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
            <div>
              <label className="block font-medium text-neutral-300 mb-1">YouTube Channel URL</label>
              <input
                type="url"
                value={siteForm.youtube}
                onChange={(e) => setSiteForm({ ...siteForm, youtube: e.target.value })}
                className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-xl text-white font-mono text-[11px] focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block font-medium text-neutral-300 mb-1">Facebook Page URL</label>
              <input
                type="url"
                value={siteForm.facebook}
                onChange={(e) => setSiteForm({ ...siteForm, facebook: e.target.value })}
                className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-xl text-white font-mono text-[11px] focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block font-medium text-neutral-300 mb-1">Instagram Profile URL</label>
              <input
                type="url"
                value={siteForm.instagram}
                onChange={(e) => setSiteForm({ ...siteForm, instagram: e.target.value })}
                className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-xl text-white font-mono text-[11px] focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block font-medium text-neutral-300 mb-1">TikTok Profile URL</label>
              <input
                type="url"
                value={siteForm.tiktok}
                onChange={(e) => setSiteForm({ ...siteForm, tiktok: e.target.value })}
                className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-xl text-white font-mono text-[11px] focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {siteError && (
            <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{siteError}</span>
            </div>
          )}

          <div className="pt-3 border-t border-white/10 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Save Site Settings</span>
            </button>
          </div>
        </form>
      )}

      {/* Event Modal */}
      {isEventModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-[#0F141C] border border-white/10 rounded-2xl shadow-2xl p-6 text-white my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
              <h3 className="text-lg font-bold text-white">
                {editingEvent ? 'Edit Event' : 'Add Upcoming Event'}
              </h3>
              <button
                type="button"
                onClick={() => setIsEventModalOpen(false)}
                className="p-1 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Event Title *</label>
                  <input
                    type="text"
                    required
                    value={eventForm.title}
                    onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Category</label>
                  <input
                    type="text"
                    value={eventForm.category}
                    onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}
                    placeholder="Calabar Carnival or Comedy"
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">City</label>
                  <input
                    type="text"
                    value={eventForm.city}
                    onChange={(e) => setEventForm({ ...eventForm, city: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Date</label>
                  <input
                    type="text"
                    value={eventForm.date}
                    onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                    placeholder="OCT 18, 2026"
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Time</label>
                  <input
                    type="text"
                    value={eventForm.time}
                    onChange={(e) => setEventForm({ ...eventForm, time: e.target.value })}
                    placeholder="10:00 AM WAT"
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Venue</label>
                  <input
                    type="text"
                    value={eventForm.venue}
                    onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Ticket Price / Entry</label>
                  <input
                    type="text"
                    value={eventForm.price}
                    onChange={(e) => setEventForm({ ...eventForm, price: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Poster Image URL</label>
                  <input
                    type="text"
                    value={eventForm.image}
                    onChange={(e) => setEventForm({ ...eventForm, image: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">External Ticket URL (optional)</label>
                  <input
                    type="text"
                    value={eventForm.ticketUrl}
                    onChange={(e) => setEventForm({ ...eventForm, ticketUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Featuring / Bands (comma separated)</label>
                <input
                  type="text"
                  value={eventForm.performerHighlights}
                  onChange={(e) => setEventForm({ ...eventForm, performerHighlights: e.target.value })}
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Event Description</label>
                <textarea
                  rows={3}
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              {eventError && (
                <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300">
                  {eventError}
                </div>
              )}

              <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsEventModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Event</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Event Slide Modal */}
      {isSlideModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-[#0F141C] border border-white/10 rounded-2xl shadow-2xl p-6 text-white my-8">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
              <h3 className="text-lg font-bold text-white">
                {editingSlide ? 'Edit Event Video Slide' : 'Add Event Video Slide'}
              </h3>
              <button
                type="button"
                onClick={() => setIsSlideModalOpen(false)}
                className="p-1 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSlide} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Slide Title *</label>
                  <input
                    type="text"
                    required
                    value={slideForm.title}
                    onChange={(e) => setSlideForm({ ...slideForm, title: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">City</label>
                  <input
                    type="text"
                    value={slideForm.city}
                    onChange={(e) => setSlideForm({ ...slideForm, city: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Date Label</label>
                  <input
                    type="text"
                    value={slideForm.date}
                    onChange={(e) => setSlideForm({ ...slideForm, date: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Venue</label>
                  <input
                    type="text"
                    value={slideForm.venue}
                    onChange={(e) => setSlideForm({ ...slideForm, venue: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Teaser Video MP4 URL</label>
                <input
                  type="text"
                  value={slideForm.videoUrl}
                  onChange={(e) => setSlideForm({ ...slideForm, videoUrl: e.target.value })}
                  placeholder="https://.../teaser.mp4"
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white font-mono text-[11px] focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Poster Image URL</label>
                <input
                  type="text"
                  value={slideForm.poster}
                  onChange={(e) => setSlideForm({ ...slideForm, poster: e.target.value })}
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={slideForm.description}
                  onChange={(e) => setSlideForm({ ...slideForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              {slideError && (
                <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300">
                  {slideError}
                </div>
              )}

              <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsSlideModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Slide</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmations */}
      {deleteEventTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-[#0F141C] border border-white/10 rounded-2xl p-6 text-white text-center">
            <Trash2 className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">Delete Event?</h3>
            <p className="text-xs text-neutral-400 mt-1 mb-5">
              Remove <span className="text-white font-semibold">"{deleteEventTarget.title}"</span>?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteEventTarget(null)}
                className="flex-1 py-2 px-3 rounded-xl bg-neutral-900 text-neutral-300 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteEvent(deleteEventTarget.id);
                  setDeleteEventTarget(null);
                  if (onNotify) onNotify('success', 'Event deleted');
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteSlideTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-[#0F141C] border border-white/10 rounded-2xl p-6 text-white text-center">
            <Trash2 className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">Delete Video Slide?</h3>
            <p className="text-xs text-neutral-400 mt-1 mb-5">
              Remove <span className="text-white font-semibold">"{deleteSlideTarget.title}"</span>?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteSlideTarget(null)}
                className="flex-1 py-2 px-3 rounded-xl bg-neutral-900 text-neutral-300 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteEventSlide(deleteSlideTarget.id);
                  setDeleteSlideTarget(null);
                  if (onNotify) onNotify('success', 'Event slide deleted');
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
