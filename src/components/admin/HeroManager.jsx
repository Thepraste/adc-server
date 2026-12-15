import React, { useState } from 'react';
import {
  Sparkles,
  Plus,
  Edit2,
  Trash2,
  ArrowUp,
  ArrowDown,
  Play,
  X,
  Check,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  upsertHeroBanner,
  deleteHeroBanner,
  reorderHeroBanners,
  toggleHeroBannerActive,
} from '../../services/contentStore';
import { extractYouTubeId, isValidUrlOrEmpty } from '../../utils/security';

export function HeroManager({ store, onNotify }) {
  const heroList = store.heroShows || [];
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formError, setFormError] = useState('');
  const [placement, setPlacement] = useState('top');

  const [formData, setFormData] = useState({
    id: '',
    title: '',
    category: 'The Morning Brew with Coco and Mimi',
    image: '',
    backdrop: '',
    poster: '',
    youtubeId: '',
    videoUrl: '',
    duration: '1h 05m',
    rating: '13+',
    matchScore: 98,
    description: '',
    director: 'ADC Broadcast Studio',
    starring: 'Coco, Mimi',
    genres: 'Morning Talk Show, Current Affairs',
    isActive: true,
  });

  const handleOpenCreate = () => {
    setFormError('');
    setEditingBanner(null);
    setPlacement('top');
    setFormData({
      id: `hero-${Date.now().toString(36)}`,
      title: '',
      category: 'Featured Spotlight',
      image: '/images/hero/morning-brew-1920x864.png',
      backdrop: '/images/hero/morning-brew-1920x864.png',
      poster: '/images/hero/morning-brew-1920x864.png',
      youtubeId: '',
      videoUrl: '',
      duration: '45m',
      rating: '13+',
      matchScore: 98,
      description: '',
      director: 'ADC Productions',
      starring: '',
      genres: 'Diaspora, Entertainment',
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (banner) => {
    setFormError('');
    setEditingBanner(banner);
    setPlacement('keep');
    setFormData({
      id: banner.id,
      title: banner.title || '',
      category: banner.category || '',
      image: banner.image || '',
      backdrop: banner.backdrop || banner.image || '',
      poster: banner.poster || banner.image || '',
      youtubeId: banner.youtubeId || '',
      videoUrl: banner.videoUrl || '',
      duration: banner.duration || '45m',
      rating: banner.rating || '13+',
      matchScore: banner.matchScore || 98,
      description: banner.description || '',
      director: banner.director || '',
      starring: Array.isArray(banner.starring) ? banner.starring.join(', ') : banner.starring || '',
      genres: Array.isArray(banner.genres) ? banner.genres.join(', ') : banner.genres || '',
      isActive: banner.isActive !== false,
    });
    setIsModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    setFormError('');
    if (!formData.title.trim()) {
      setFormError('Headline / Title is required.');
      return;
    }
    if (!isValidUrlOrEmpty(formData.videoUrl, false) || !isValidUrlOrEmpty(formData.image, true)) {
      setFormError('Video URL and Banner Image URL must be valid links.');
      return;
    }

    const ytClean = extractYouTubeId(formData.youtubeId);
    let autoImage = formData.image;
    if (ytClean && (!autoImage || autoImage.includes('img.youtube.com'))) {
      autoImage = `https://img.youtube.com/vi/${ytClean}/maxresdefault.jpg`;
    }

    upsertHeroBanner(
      {
        ...formData,
        title: formData.title.trim(),
        youtubeId: ytClean,
        image: autoImage || formData.image,
        backdrop: autoImage || formData.backdrop || formData.image,
        poster: autoImage || formData.poster || formData.image,
        isActive: formData.isActive !== false,
      },
      placement
    );
    setIsModalOpen(false);
    if (onNotify) onNotify('success', `Saved hero slide "${formData.title.trim()}"`);
  };

  const handleMove = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= heroList.length) return;
    const reordered = [...heroList];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    reorderHeroBanners(reordered);
    if (onNotify) onNotify('success', 'Hero carousel order updated');
  };

  const handleToggleActive = (banner) => {
    const nextActive = toggleHeroBannerActive(banner.id);
    if (onNotify) {
      onNotify(
        'info',
        `"${banner.title}" is now ${nextActive ? 'visible on the homepage' : 'disabled and hidden publicly'}`
      );
    }
  };

  const handleDelete = () => {
    if (deleteTarget) {
      deleteHeroBanner(deleteTarget.id);
      setDeleteTarget(null);
      if (onNotify) onNotify('success', 'Hero slide removed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <span>Hero Showcase &amp; Spotlight Banners</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Reorder top featured slides, disable temporarily, or update trailers.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-2 transition-colors shrink-0 shadow-sm whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add Hero Spotlight</span>
        </button>
      </div>

      <div className="space-y-4">
        {heroList.map((banner, index) => {
          const isDisabled = banner.isActive === false;
          return (
            <div
              key={banner.id}
              className={`bg-[#0E131C] border rounded-2xl overflow-hidden flex flex-col md:flex-row items-stretch transition-all group ${
                isDisabled
                  ? 'border-amber-500/30 opacity-75'
                  : 'border-white/10 hover:border-white/20'
              }`}
            >
              <div className="bg-neutral-900/60 p-3 sm:p-4 flex md:flex-col items-center justify-between md:justify-center gap-2 border-b md:border-b-0 md:border-r border-white/10 shrink-0">
                <span className="font-mono text-xs font-bold text-neutral-400 tabular-nums">#{index + 1}</span>
                <div className="flex md:flex-col gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => handleMove(index, -1)}
                    className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 disabled:opacity-30 disabled:pointer-events-none text-neutral-300 hover:text-white transition-colors"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={index === heroList.length - 1}
                    onClick={() => handleMove(index, 1)}
                    className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 disabled:opacity-30 disabled:pointer-events-none text-neutral-300 hover:text-white transition-colors"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="relative w-full md:w-72 aspect-video bg-neutral-900 shrink-0 overflow-hidden">
                <img
                  src={banner.backdrop || banner.image || '/images/hero/morning-brew-1920x864.png'}
                  alt={banner.title}
                  className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
                    isDisabled ? 'grayscale-[60%] opacity-70' : ''
                  }`}
                  onError={(e) => {
                    e.target.src = '/images/hero/morning-brew-1920x864.png';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-2 left-2 flex items-center gap-1.5 text-[10px] font-mono tabular-nums">
                  <span className="px-2 py-0.5 rounded bg-amber-500 text-neutral-950 font-bold">
                    {banner.matchScore || 98}% MATCH
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-black/70 text-white border border-white/10">
                    {banner.rating || '13+'}
                  </span>
                  {isDisabled && (
                    <span className="px-2 py-0.5 rounded bg-neutral-900 text-amber-400 border border-amber-500/40 font-sans font-semibold">
                      Disabled
                    </span>
                  )}
                </div>
              </div>

              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono text-amber-400">
                    <span>{banner.category || 'Spotlight'}</span>
                    <span>·</span>
                    <span className="text-neutral-500 tabular-nums">{banner.duration || '45m'}</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white mt-1 group-hover:text-amber-400 transition-colors">
                    {banner.title}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1 line-clamp-2 leading-relaxed">
                    {banner.description || 'No hero description provided.'}
                  </p>

                  {banner.youtubeId && (
                    <div className="mt-2 text-[11px] font-mono text-red-400 flex items-center gap-1">
                      <Play className="w-3 h-3 fill-current" />
                      <span>YouTube Trailer: {banner.youtubeId}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-neutral-500 font-mono">ID: {banner.id}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(banner)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        isDisabled
                          ? 'bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 border border-amber-500/30'
                          : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-amber-300'
                      }`}
                      title={isDisabled ? 'Enable on Homepage' : 'Disable on Homepage'}
                    >
                      {isDisabled ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{isDisabled ? 'Enable' : 'Disable'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(banner)}
                      className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit Slide</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(banner)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/20 text-neutral-400 hover:text-rose-400 transition-colors"
                      title="Remove Slide"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-[#0F141C] border border-white/10 rounded-2xl shadow-2xl p-6 text-white my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <span>{editingBanner ? 'Edit Hero Spotlight' : 'Add Hero Spotlight Slide'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Headline / Title *</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Category / Tagline</label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Carousel Order / Placement</label>
                <select
                  value={placement}
                  onChange={(e) => setPlacement(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                >
                  {editingBanner && <option value="keep">Keep Current Slide Position</option>}
                  <option value="top">First Slide (Top)</option>
                  <option value="bottom">End of Carousel</option>
                  {heroList
                    .filter((b) => b.id !== formData.id)
                    .map((b) => (
                      <option key={`before-${b.id}`} value={`before:${b.id}`}>
                        Before: {b.title}
                      </option>
                    ))}
                  {heroList
                    .filter((b) => b.id !== formData.id)
                    .map((b) => (
                      <option key={`after-${b.id}`} value={`after:${b.id}`}>
                        After: {b.title}
                      </option>
                    ))}
                </select>
              </div>

              <div className="bg-neutral-900/70 p-4 rounded-xl border border-white/10 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Play className="w-3.5 h-3.5" />
                  <span>Spotlight Video Trailer</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-neutral-300 mb-1">YouTube Video ID or URL</label>
                    <input
                      type="text"
                      value={formData.youtubeId}
                      onChange={(e) => setFormData({ ...formData, youtubeId: e.target.value })}
                      className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-lg text-white font-mono text-[11px] focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-neutral-300 mb-1">Direct MP4 / HLS Video URL</label>
                    <input
                      type="text"
                      value={formData.videoUrl}
                      onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                      className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-lg text-white font-mono text-[11px] focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">
                  1920x864 High-Res Banner Backdrop Image URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.image}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value, backdrop: e.target.value, poster: e.target.value })}
                    className="flex-1 px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                  {formData.image && (
                    <img
                      src={formData.image}
                      alt="Banner Preview"
                      className="w-16 h-9 rounded object-cover border border-white/10 shrink-0"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Spotlight Synopsis</label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500 leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Match Score %</label>
                  <input
                    type="number"
                    min="50"
                    max="100"
                    value={formData.matchScore}
                    onChange={(e) => setFormData({ ...formData, matchScore: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Duration</label>
                  <input
                    type="text"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Age Rating</label>
                  <select
                    value={formData.rating}
                    onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="ALL">All Ages</option>
                    <option value="PG">PG</option>
                    <option value="13+">13+</option>
                    <option value="16+">16+</option>
                    <option value="18+">18+</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2.5 pt-1 text-neutral-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.isActive !== false}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4 accent-amber-500 rounded"
                />
                <span>Visible &amp; active in Homepage Hero Carousel</span>
              </label>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Hero Spotlight</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-[#0F141C] border border-white/10 rounded-2xl p-6 text-white text-center">
            <Trash2 className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">Remove Hero Spotlight?</h3>
            <p className="text-xs text-neutral-400 mt-1 mb-5">
              Remove <span className="text-white font-semibold">&ldquo;{deleteTarget.title}&rdquo;</span> from the top carousel?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2 px-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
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
