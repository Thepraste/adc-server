import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Play,
  Film,
  ListVideo,
  X,
  Check,
  AlertCircle,
} from 'lucide-react';
import { upsertShow, deleteShow } from '../../services/contentStore';
import { resolveEpisodeGroupKey } from '../../data/episodesData';
import { extractYouTubeId, isValidUrlOrEmpty } from '../../utils/security';

export function ShowsManager({ store, onNavigateToEpisodes, initialEditShow = null, onNotify }) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [editingShow, setEditingShow] = useState(initialEditShow);
  const [isModalOpen, setIsModalOpen] = useState(Boolean(initialEditShow));
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formError, setFormError] = useState('');

  const [formData, setFormData] = useState({
    id: '',
    title: '',
    category: 'TV Shows',
    contentType: 'tv',
    episodeGroupKey: '',
    image: '',
    backdrop: '',
    poster: '',
    year: 2026,
    duration: '45m',
    rating: '13+',
    matchScore: 98,
    genres: 'African Culture, Entertainment',
    description: '',
    director: 'ADC Productions',
    starring: '',
    youtubeId: '',
    videoUrl: '',
    isOriginal: true,
  });

  const categories = useMemo(() => {
    const set = new Set();
    (store.allShows || []).forEach((s) => {
      if (s.category) set.add(s.category);
    });
    return ['ALL', ...Array.from(set)];
  }, [store.allShows]);

  const filteredShows = useMemo(() => {
    return (store.allShows || []).filter((s) => {
      const matchesSearch =
        !search ||
        s.title?.toLowerCase().includes(search.toLowerCase()) ||
        s.id?.toLowerCase().includes(search.toLowerCase()) ||
        s.category?.toLowerCase().includes(search.toLowerCase());

      const matchesCat =
        selectedCategory === 'ALL' ||
        s.category?.toLowerCase() === selectedCategory.toLowerCase();

      return matchesSearch && matchesCat;
    });
  }, [store.allShows, search, selectedCategory]);

  const handleOpenCreate = () => {
    setFormError('');
    setFormData({
      id: `adc-show-${Date.now().toString(36)}`,
      title: '',
      category: 'TV Shows',
      contentType: 'tv',
      episodeGroupKey: '',
      image: '/images/hero/morning-brew-1920x864.png',
      backdrop: '/images/hero/morning-brew-1920x864.png',
      poster: '/images/hero/morning-brew-1920x864.png',
      year: 2026,
      duration: '45m',
      rating: '13+',
      matchScore: 98,
      genres: 'Diaspora, Culture, Entertainment',
      description: '',
      director: 'ADC Broadcast Studio',
      starring: '',
      youtubeId: '',
      videoUrl: '',
      isOriginal: true,
    });
    setEditingShow(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (show) => {
    setFormError('');
    setEditingShow(show);
    setFormData({
      id: show.id,
      title: show.title || '',
      category: show.category || 'TV Shows',
      contentType: show.contentType || 'tv',
      episodeGroupKey: show.episodeGroupKey || resolveEpisodeGroupKey(show),
      image: show.image || '',
      backdrop: show.backdrop || show.image || '',
      poster: show.poster || show.image || '',
      year: show.year || 2026,
      duration: show.duration || '45m',
      rating: show.rating || '13+',
      matchScore: show.matchScore || 98,
      genres: Array.isArray(show.genres) ? show.genres.join(', ') : show.genres || '',
      description: show.description || '',
      director: show.director || '',
      starring: Array.isArray(show.starring) ? show.starring.join(', ') : show.starring || '',
      youtubeId: show.youtubeId || '',
      videoUrl: show.videoUrl || '',
      isOriginal: Boolean(show.isOriginal),
    });
    setIsModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    setFormError('');
    if (!formData.title.trim()) {
      setFormError('Show title is required.');
      return;
    }
    if (!isValidUrlOrEmpty(formData.videoUrl, false) || !isValidUrlOrEmpty(formData.image, true)) {
      setFormError('Video URL and Poster Image URL must be valid links.');
      return;
    }

    const ytClean = extractYouTubeId(formData.youtubeId);
    let autoThumbnail = formData.image;
    if (ytClean && (!autoThumbnail || autoThumbnail.includes('img.youtube.com'))) {
      autoThumbnail = `https://img.youtube.com/vi/${ytClean}/hqdefault.jpg`;
    }

    upsertShow({
      ...formData,
      title: formData.title.trim(),
      youtubeId: ytClean,
      image: autoThumbnail || formData.image,
      backdrop: formData.backdrop || autoThumbnail || formData.image,
      poster: formData.poster || autoThumbnail || formData.image,
    });
    setIsModalOpen(false);
    if (onNotify) onNotify('success', `Saved show "${formData.title.trim()}"`);
  };

  const handleDelete = () => {
    if (deleteTarget) {
      deleteShow(deleteTarget.id);
      setDeleteTarget(null);
      if (onNotify) onNotify('success', 'Show removed from catalog');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">Shows &amp; Series Catalog</h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Create, edit details, adjust media streaming links, and assign episodes.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-2 transition-colors shrink-0 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>New Show / Title</span>
        </button>
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shows by title, category, or ID..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#0E131C] border border-white/10 rounded-xl text-white text-xs placeholder-neutral-500 focus:outline-none focus:border-amber-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-amber-500 text-neutral-950 font-semibold'
                  : 'bg-[#0E131C] border border-white/10 text-neutral-300 hover:text-white hover:bg-neutral-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Shows */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredShows.map((show) => {
          const epKey = resolveEpisodeGroupKey(show);
          const episodeCount = (store.episodes?.[show.id] || store.episodes?.[epKey] || []).length;
          return (
            <div
              key={show.id}
              className="bg-[#0E131C] border border-white/10 hover:border-white/20 rounded-xl overflow-hidden flex flex-col group transition-all"
            >
              <div className="relative aspect-video bg-neutral-900 overflow-hidden">
                <img
                  src={show.image || '/images/hero/lifestyle-thumb.png'}
                  alt={show.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  onError={(e) => {
                    e.target.src = '/images/hero/lifestyle-thumb.png';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />

                <div className="absolute top-2 left-2 flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded bg-black/70 text-[10px] font-mono font-medium text-white border border-white/10">
                    {show.rating || '13+'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/90 text-[10px] font-mono font-bold text-neutral-950 tabular-nums">
                    {show.matchScore || 98}%
                  </span>
                </div>

                <div className="absolute top-2 right-2">
                  {show.youtubeId ? (
                    <span className="px-2 py-0.5 rounded bg-red-600/90 text-[10px] font-medium text-white flex items-center gap-1">
                      <Play className="w-2.5 h-2.5 fill-current" />
                      <span>YouTube</span>
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-cyan-600/90 text-[10px] font-medium text-white">
                      Direct Stream
                    </span>
                  )}
                </div>

                <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-xs text-neutral-300">
                  <span className="font-mono text-[11px] text-amber-300 font-medium">
                    {show.category || 'TV Shows'}
                  </span>
                  <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
                    {show.year || 2026} · {show.duration || '45m'}
                  </span>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-semibold text-white text-sm line-clamp-1 group-hover:text-amber-400 transition-colors">
                    {show.title}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1 line-clamp-2 leading-relaxed">
                    {show.description || 'No synopsis provided.'}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateToEpisodes(show.id)}
                    className="text-xs text-neutral-400 hover:text-amber-300 flex items-center gap-1.5 transition-colors tabular-nums"
                  >
                    <ListVideo className="w-3.5 h-3.5 text-amber-400" />
                    <span>{episodeCount} Episodes</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(show)}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-neutral-300 hover:text-white transition-colors"
                      title="Edit Show Details"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(show)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/20 text-neutral-400 hover:text-rose-400 transition-colors"
                      title="Delete Show"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredShows.length === 0 && (
        <div className="text-center py-12 border border-dashed border-white/10 rounded-2xl bg-[#0E131C] p-6">
          <Film className="w-8 h-8 text-neutral-600 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-white">No shows found</h3>
          <p className="text-xs text-neutral-400 mt-1">Try adjusting your search or category filter.</p>
        </div>
      )}

      {/* Edit / Create Show Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-[#0F141C] border border-white/10 rounded-2xl shadow-2xl p-6 text-white my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Film className="w-5 h-5 text-amber-400" />
                <span>{editingShow ? 'Edit Show Details' : 'Create New Show'}</span>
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
                  <label className="block font-medium text-neutral-300 mb-1">Title *</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g. The Morning Brew with Coco and Mimi"
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Unique Identifier (ID)</label>
                  <input
                    type="text"
                    value={formData.id}
                    disabled={Boolean(editingShow)}
                    onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900/60 font-mono text-[11px] border border-white/10 rounded-lg text-neutral-400 disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Category</label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="TV Shows, Podcasts, Comedy..."
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Duration</label>
                  <input
                    type="text"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    placeholder="e.g. 45m or 1h 20m"
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Year</label>
                  <input
                    type="number"
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="bg-neutral-900/70 p-4 rounded-xl border border-white/10 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Play className="w-3.5 h-3.5" />
                  <span>Streaming Source &amp; Video Links</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-neutral-300 mb-1">
                      YouTube Video ID or Full Link
                    </label>
                    <input
                      type="text"
                      value={formData.youtubeId}
                      onChange={(e) => setFormData({ ...formData, youtubeId: e.target.value })}
                      placeholder="e.g. j0OGhoFSjZ8 or https://youtu.be/..."
                      className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500 font-mono text-[11px]"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-neutral-300 mb-1">
                      Direct MP4 / HLS Stream URL (Optional)
                    </label>
                    <input
                      type="text"
                      value={formData.videoUrl}
                      onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                      placeholder="https://.../video.mp4 or .m3u8"
                      className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500 font-mono text-[11px]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Poster / Backdrop Image URL</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.image}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value, backdrop: e.target.value, poster: e.target.value })}
                    placeholder="/images/hero/... or https://..."
                    className="flex-1 px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                  {formData.image && (
                    <img
                      src={formData.image}
                      alt="Preview"
                      className="w-12 h-9 rounded object-cover border border-white/10 shrink-0"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Synopsis / Description</label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Overview of the show, themes, and diaspora focus..."
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500 leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Genres (comma separated)</label>
                  <input
                    type="text"
                    value={formData.genres}
                    onChange={(e) => setFormData({ ...formData, genres: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Director / Studio</label>
                  <input
                    type="text"
                    value={formData.director}
                    onChange={(e) => setFormData({ ...formData, director: e.target.value })}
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
                  className="px-4 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Show Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-[#0F141C] border border-white/10 rounded-2xl p-6 text-white text-center">
            <Trash2 className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">Delete Show?</h3>
            <p className="text-xs text-neutral-400 mt-1 mb-5">
              Are you sure you want to remove <span className="text-white font-semibold">&ldquo;{deleteTarget.title}&rdquo;</span>? This will also remove it from public rows.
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
