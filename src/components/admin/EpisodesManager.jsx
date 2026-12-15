import React, { useState, useMemo, useEffect } from 'react';
import {
  ListVideo,
  Plus,
  Edit2,
  Trash2,
  Play,
  X,
  Check,
  Calendar,
  Clock,
  ExternalLink,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  upsertEpisode,
  deleteEpisode,
  reorderEpisodes,
  toggleEpisodeActive,
} from '../../services/contentStore';
import { resolveEpisodeGroupKey } from '../../data/episodesData';
import { extractYouTubeId, isValidUrlOrEmpty } from '../../utils/security';

export function EpisodesManager({ store, initialShowId = null, onNotify }) {
  const showsList = useMemo(() => store.allShows || [], [store.allShows]);

  const [selectedShowId, setSelectedShowId] = useState(() => {
    if (initialShowId && showsList.some((s) => s.id === initialShowId)) {
      return initialShowId;
    }
    return showsList[0]?.id || 'adc-hero-morning-brew';
  });

  useEffect(() => {
    if (initialShowId && showsList.some((s) => s.id === initialShowId)) {
      setSelectedShowId(initialShowId);
    }
  }, [initialShowId, showsList]);

  const selectedShow = useMemo(
    () => showsList.find((s) => s.id === selectedShowId) || showsList[0],
    [showsList, selectedShowId]
  );

  // Use canonical episode-group key shared with ShowDetailView
  const showKey = useMemo(() => {
    if (!selectedShow) return 'morning-brew';
    if (store.episodes && store.episodes[selectedShow.id]?.length > 0) {
      return selectedShow.id;
    }
    return resolveEpisodeGroupKey(selectedShow);
  }, [selectedShow, store.episodes]);

  // Preserve admin-defined order directly (no forced auto-sort override)
  const currentEpisodes = useMemo(() => {
    return (store.episodes && store.episodes[showKey]) || [];
  }, [store.episodes, showKey]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEpisode, setEditingEpisode] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formError, setFormError] = useState('');
  const [placement, setPlacement] = useState('top');

  const [formData, setFormData] = useState({
    id: '',
    episodeNumber: 1,
    title: '',
    duration: '45m',
    youtubeId: '',
    videoUrl: '',
    image: '',
    description: '',
    airDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    isActive: true,
  });

  const handleOpenCreate = () => {
    const nextEpNum =
      currentEpisodes.length > 0
        ? Math.max(...currentEpisodes.map((e) => e.episodeNumber || 0)) + 1
        : 1;
    setEditingEpisode(null);
    setFormError('');
    setPlacement('top');
    setFormData({
      id: `ep-${Date.now().toString(36)}`,
      episodeNumber: nextEpNum,
      title: '',
      duration: '45m',
      youtubeId: '',
      videoUrl: '',
      image: '',
      description: '',
      airDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (ep) => {
    setEditingEpisode(ep);
    setFormError('');
    setPlacement('keep');
    setFormData({
      id: ep.id,
      episodeNumber: ep.episodeNumber || 1,
      title: ep.title || '',
      duration: ep.duration || '45m',
      youtubeId: ep.youtubeId || '',
      videoUrl: ep.videoUrl || '',
      image: ep.image || ep.backdrop || '',
      description: ep.description || '',
      airDate: ep.airDate || ep.publishedDate || '',
      isActive: ep.isActive !== false,
    });
    setIsModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    setFormError('');
    if (!formData.title.trim()) {
      setFormError('Episode title is required.');
      return;
    }
    if (!isValidUrlOrEmpty(formData.videoUrl, false) || !isValidUrlOrEmpty(formData.image, true)) {
      setFormError('Video URL and Thumbnail URL must be valid links.');
      return;
    }

    const ytClean = extractYouTubeId(formData.youtubeId);
    let autoThumbnail = formData.image;
    if (ytClean && (!autoThumbnail || autoThumbnail.includes('img.youtube.com'))) {
      autoThumbnail = `https://img.youtube.com/vi/${ytClean}/hqdefault.jpg`;
    }

    upsertEpisode(
      showKey,
      {
        ...formData,
        title: formData.title.trim(),
        youtubeId: ytClean,
        image: autoThumbnail || formData.image || selectedShow?.image || '',
        backdrop: autoThumbnail || formData.image || selectedShow?.backdrop || '',
        isActive: formData.isActive !== false,
      },
      placement
    );

    setIsModalOpen(false);
    if (onNotify) onNotify('success', `Saved episode "${formData.title.trim()}"`);
  };

  const handleMoveEpisode = (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= currentEpisodes.length) return;
    const reordered = [...currentEpisodes];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    reorderEpisodes(showKey, reordered);
    if (onNotify) onNotify('success', `Moved "${moved.title}" ${direction < 0 ? 'up' : 'down'}`);
  };

  const handleToggleEpisode = (ep) => {
    const nextActive = toggleEpisodeActive(showKey, ep.id);
    if (onNotify) {
      onNotify(
        'info',
        `"${ep.title}" is now ${nextActive ? 'visible on the website' : 'disabled and hidden publicly'}`
      );
    }
  };

  const handleDelete = () => {
    if (deleteTarget) {
      deleteEpisode(showKey, deleteTarget.id);
      setDeleteTarget(null);
      if (onNotify) onNotify('success', 'Episode deleted');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">Episodes &amp; Streaming Library</h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Reorder episodes, control visibility, and manage YouTube or MP4/HLS streams for each show.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-2 transition-colors shrink-0 shadow-sm whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add Episode to Show</span>
        </button>
      </div>

      {/* Show Selector Card */}
      <div className="bg-[#0E131C] border border-white/10 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={selectedShow?.image || '/images/hero/lifestyle-thumb.png'}
            alt={selectedShow?.title}
            className="w-16 h-12 rounded-lg object-cover border border-white/10 shrink-0"
            onError={(e) => {
              e.target.src = '/images/hero/lifestyle-thumb.png';
            }}
          />
          <div>
            <div className="text-[11px] font-medium text-amber-400 uppercase tracking-wider">
              Active Show Selection · Group: <span className="font-mono">{showKey}</span>
            </div>
            <div className="font-bold text-white text-base mt-0.5">{selectedShow?.title}</div>
            <div className="text-xs text-neutral-400 flex items-center gap-2 mt-0.5">
              <span>{selectedShow?.category || 'TV Shows'}</span>
              <span>·</span>
              <span className="font-mono tabular-nums">{currentEpisodes.length} Episodes recorded</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs text-neutral-400 font-medium whitespace-nowrap">Switch Show:</label>
          <select
            value={selectedShowId}
            onChange={(e) => setSelectedShowId(e.target.value)}
            className="px-3 py-2 bg-neutral-900 border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500 max-w-xs"
          >
            {showsList.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Episodes List */}
      <div className="bg-[#0E131C] border border-white/10 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <ListVideo className="w-4 h-4 text-amber-400" />
            <span>Episodes for &ldquo;{selectedShow?.title}&rdquo;</span>
          </h3>
          <span className="text-xs font-mono text-neutral-400 tabular-nums">
            Total: {currentEpisodes.length}
          </span>
        </div>

        <div className="divide-y divide-white/5">
          {currentEpisodes.map((ep, idx) => {
            const isDisabled = ep.isActive === false;
            return (
              <div
                key={ep.id}
                className={`p-4 hover:bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors group ${
                  isDisabled ? 'opacity-65 bg-amber-950/10' : ''
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <span className="text-[10px] font-mono text-neutral-500 tabular-nums">#{idx + 1}</span>
                    <div className="w-8 h-8 rounded-lg bg-neutral-900 border border-white/10 flex items-center justify-center font-mono font-bold text-xs text-amber-400 tabular-nums">
                      {ep.episodeNumber || '—'}
                    </div>
                  </div>

                  <div className="relative w-24 h-16 rounded-lg bg-neutral-900 overflow-hidden border border-white/10 shrink-0">
                    <img
                      src={ep.image || ep.backdrop || selectedShow?.image || '/images/hero/lifestyle-thumb.png'}
                      alt={ep.title}
                      className={`w-full h-full object-cover group-hover:scale-105 transition-transform ${
                        isDisabled ? 'grayscale-[60%]' : ''
                      }`}
                      onError={(e) => {
                        e.target.src = '/images/hero/lifestyle-thumb.png';
                      }}
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play className="w-5 h-5 text-white fill-current" />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-semibold text-sm text-white line-clamp-1 group-hover:text-amber-400 transition-colors">
                        {ep.title}
                      </h4>
                      {isDisabled && (
                        <span className="px-2 py-0.5 rounded bg-neutral-900 text-[10px] font-semibold text-amber-400 border border-amber-500/40">
                          Disabled
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-neutral-400 line-clamp-2 mt-0.5 leading-relaxed">
                      {ep.description || 'No episode description.'}
                    </p>
                    <div className="flex items-center gap-3 text-[11px] text-neutral-500 font-mono mt-1.5 tabular-nums flex-wrap">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-neutral-400" />
                        <span>{ep.duration || '45m'}</span>
                      </span>
                      {(ep.airDate || ep.publishedDate) && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-neutral-400" />
                          <span>{ep.airDate || ep.publishedDate}</span>
                        </span>
                      )}
                      {ep.youtubeId ? (
                        <span className="text-red-400 flex items-center gap-1">
                          <Play className="w-3 h-3 fill-current" />
                          <span>YT: {ep.youtubeId}</span>
                        </span>
                      ) : ep.videoUrl ? (
                        <span className="text-cyan-400">Direct MP4/HLS</span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveEpisode(idx, -1)}
                    className="p-2 rounded-lg hover:bg-white/10 text-neutral-400 hover:text-white disabled:opacity-25 disabled:pointer-events-none text-xs transition-colors"
                    title="Move Before Previous"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === currentEpisodes.length - 1}
                    onClick={() => handleMoveEpisode(idx, 1)}
                    className="p-2 rounded-lg hover:bg-white/10 text-neutral-400 hover:text-white disabled:opacity-25 disabled:pointer-events-none text-xs transition-colors"
                    title="Move After Next"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleEpisode(ep)}
                    className={`p-2 rounded-lg text-xs transition-colors ${
                      isDisabled
                        ? 'bg-amber-500/15 text-amber-400 hover:bg-amber-500/25'
                        : 'hover:bg-white/10 text-neutral-400 hover:text-amber-300'
                    }`}
                    title={isDisabled ? 'Enable Episode' : 'Disable Episode'}
                  >
                    {isDisabled ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  {ep.youtubeId && (
                    <a
                      href={`https://www.youtube.com/watch?v=${ep.youtubeId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-lg hover:bg-white/10 text-neutral-400 hover:text-white text-xs transition-colors"
                      title="Watch on YouTube"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(ep)}
                    className="p-2 rounded-lg hover:bg-white/10 text-neutral-300 hover:text-white text-xs transition-colors"
                    title="Edit Episode"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ep)}
                    className="p-2 rounded-lg hover:bg-rose-500/20 text-neutral-400 hover:text-rose-400 text-xs transition-colors"
                    title="Delete Episode"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}

          {currentEpisodes.length === 0 && (
            <div className="text-center py-12 p-6">
              <ListVideo className="w-8 h-8 text-neutral-600 mx-auto mb-2" />
              <h4 className="text-sm font-semibold text-white">No episodes yet</h4>
              <p className="text-xs text-neutral-400 mt-1 mb-4">
                Click below to add the first episode for this show.
              </p>
              <button
                type="button"
                onClick={handleOpenCreate}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Add Episode 1</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Edit / Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-[#0F141C] border border-white/10 rounded-2xl shadow-2xl p-6 text-white my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <ListVideo className="w-5 h-5 text-amber-400" />
                <span>{editingEpisode ? 'Edit Episode' : 'Add New Episode'}</span>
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
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Ep Number</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.episodeNumber}
                    onChange={(e) => setFormData({ ...formData, episodeNumber: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-medium text-neutral-300 mb-1">Episode Title *</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g. Special Interview with Dr. Patrick"
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Order / Placement in Episode List</label>
                <select
                  value={placement}
                  onChange={(e) => setPlacement(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                >
                  {editingEpisode && <option value="keep">Keep Current Position</option>}
                  <option value="top">First Episode (Top)</option>
                  <option value="bottom">End of List</option>
                  {currentEpisodes
                    .filter((item) => item.id !== formData.id)
                    .map((item) => (
                      <option key={`before-${item.id}`} value={`before:${item.id}`}>
                        Before: Ep {item.episodeNumber || '—'} — {item.title}
                      </option>
                    ))}
                  {currentEpisodes
                    .filter((item) => item.id !== formData.id)
                    .map((item) => (
                      <option key={`after-${item.id}`} value={`after:${item.id}`}>
                        After: Ep {item.episodeNumber || '—'} — {item.title}
                      </option>
                    ))}
                </select>
              </div>

              <div className="bg-neutral-900/70 p-4 rounded-xl border border-white/10 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Play className="w-3.5 h-3.5" />
                  <span>Streaming Source</span>
                </div>

                <div>
                  <label className="block font-medium text-neutral-300 mb-1">
                    YouTube Video ID or Full Link
                  </label>
                  <input
                    type="text"
                    value={formData.youtubeId}
                    onChange={(e) => setFormData({ ...formData, youtubeId: e.target.value })}
                    placeholder="e.g. j0OGhoFSjZ8 or https://www.youtube.com/watch?v=..."
                    className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-lg text-white font-mono text-[11px] focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block font-medium text-neutral-300 mb-1">
                    Direct MP4 / HLS Stream URL (Optional fallback)
                  </label>
                  <input
                    type="text"
                    value={formData.videoUrl}
                    onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                    placeholder="https://.../stream.m3u8"
                    className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-lg text-white font-mono text-[11px] focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Duration</label>
                  <input
                    type="text"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    placeholder="e.g. 42m or 1h 05m"
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Air Date / Broadcast Date</label>
                  <input
                    type="text"
                    value={formData.airDate}
                    onChange={(e) => setFormData({ ...formData, airDate: e.target.value })}
                    placeholder="e.g. Oct 24, 2026"
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">
                  Custom Thumbnail URL (optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.image}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                    placeholder="Auto-generated from YouTube if blank"
                    className="flex-1 px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                  {formData.image && (
                    <img
                      src={formData.image}
                      alt="Preview"
                      className="w-12 h-8 rounded object-cover border border-white/10"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Episode Synopsis</label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Key moments, topics discussed, special guests..."
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500 leading-relaxed"
                />
              </div>

              <label className="flex items-center gap-2.5 pt-1 text-neutral-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.isActive !== false}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4 accent-amber-500 rounded"
                />
                <span>Visible &amp; active on the public website</span>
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
                  <span>Save Episode</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-[#0F141C] border border-white/10 rounded-2xl p-6 text-white text-center">
            <Trash2 className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">Delete Episode?</h3>
            <p className="text-xs text-neutral-400 mt-1 mb-5">
              Are you sure you want to delete <span className="text-white font-semibold">&ldquo;Episode {deleteTarget.episodeNumber}: {deleteTarget.title}&rdquo;</span>?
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
