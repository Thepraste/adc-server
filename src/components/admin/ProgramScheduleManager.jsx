import React, { useState, useMemo, useEffect } from 'react';
import {
  Clock,
  Calendar,
  Plus,
  Edit2,
  Trash2,
  RotateCcw,
  Check,
  X,
  AlertCircle,
  Tv,
  Play,
} from 'lucide-react';
import {
  saveChannelSchedule,
  resetChannelScheduleToDefault,
} from '../../services/contentStore';
import {
  getWestAfricaTime,
  formatWatTime,
  getChannelCurrentWatProgram,
  hhmmToMinutes,
  minutesToHhmm,
  formatTimeRangeWat,
} from '../../data/tvScheduleEngine';

export function ProgramScheduleManager({ store, onNotify }) {
  const channels = store.liveChannels || [];
  const [selectedChannelId, setSelectedChannelId] = useState(() => channels[0]?.id || 'carnival-calabar-tv');
  const [watNow, setWatNow] = useState(() => getWestAfricaTime());

  // Live WAT clock tick
  useEffect(() => {
    const t = setInterval(() => setWatNow(getWestAfricaTime()), 5000);
    return () => clearInterval(t);
  }, []);

  // Ensure selected channel stays valid
  useEffect(() => {
    if (channels.length > 0 && !channels.some((c) => c.id === selectedChannelId)) {
      setSelectedChannelId(channels[0].id);
    }
  }, [channels, selectedChannelId]);

  const selectedChannel = useMemo(
    () => channels.find((c) => c.id === selectedChannelId) || channels[0],
    [channels, selectedChannelId]
  );

  const scheduleSlots = useMemo(() => {
    const raw = (store.programSchedules && store.programSchedules[selectedChannelId]) || [];
    return [...raw].sort((a, b) => (a.startMinutes || 0) - (b.startMinutes || 0));
  }, [store.programSchedules, selectedChannelId]);

  const watPreview = useMemo(
    () => getChannelCurrentWatProgram(selectedChannelId, watNow, store.programSchedules),
    [selectedChannelId, watNow, store.programSchedules]
  );

  // Coverage stats (out of 1440 mins)
  const coveredMinutes = useMemo(() => {
    return scheduleSlots.reduce((sum, s) => sum + Math.max(0, (s.endMinutes || 0) - (s.startMinutes || 0)), 0);
  }, [scheduleSlots]);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [formError, setFormError] = useState('');
  const [deleteIndex, setDeleteIndex] = useState(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const [slotForm, setSlotForm] = useState({
    id: '',
    startTime: '08:00',
    endTime: '10:00',
    isMidnightEnd: false,
    title: '',
    description: '',
  });

  const handleOpenCreate = () => {
    const lastEnd = scheduleSlots.length > 0 ? scheduleSlots[scheduleSlots.length - 1].endMinutes : 0;
    const defaultStart = lastEnd >= 1440 ? 0 : lastEnd;
    const defaultEnd = Math.min(1440, defaultStart + 120);

    setEditingIndex(null);
    setFormError('');
    setSlotForm({
      id: `${selectedChannelId}__slot_${Date.now().toString(36)}`,
      startTime: minutesToHhmm(defaultStart, false),
      endTime: defaultEnd === 1440 ? '23:59' : minutesToHhmm(defaultEnd, true),
      isMidnightEnd: defaultEnd === 1440,
      title: '',
      description: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (slot, idx) => {
    setEditingIndex(idx);
    setFormError('');
    setSlotForm({
      id: slot.id || `${selectedChannelId}__${slot.startMinutes}_${slot.endMinutes}`,
      startTime: minutesToHhmm(slot.startMinutes, false),
      endTime: slot.endMinutes === 1440 ? '23:59' : minutesToHhmm(slot.endMinutes, true),
      isMidnightEnd: slot.endMinutes === 1440,
      title: slot.title || '',
      description: slot.description || '',
    });
    setIsModalOpen(true);
  };

  const handleSaveSlot = (e) => {
    e.preventDefault();
    setFormError('');

    const startMinutes = hhmmToMinutes(slotForm.startTime, false);
    const endMinutes = slotForm.isMidnightEnd ? 1440 : hhmmToMinutes(slotForm.endTime, true);

    if (!slotForm.title.trim()) {
      setFormError('Program title is required.');
      return;
    }
    if (startMinutes >= endMinutes) {
      setFormError('End time must be after start time (use "Ends at 12:00 AM Midnight" for final slot).');
      return;
    }

    const updatedSlot = {
      id: slotForm.id,
      startMinutes,
      endMinutes,
      timeSlot: formatTimeRangeWat(startMinutes, endMinutes),
      time: formatTimeRangeWat(startMinutes, endMinutes).split(' - ')[0],
      durationSpan: Number(((endMinutes - startMinutes) / 60).toFixed(2)),
      title: slotForm.title.trim(),
      description: slotForm.description.trim(),
    };

    const nextSlots = [...scheduleSlots];
    if (editingIndex !== null && editingIndex >= 0) {
      nextSlots[editingIndex] = updatedSlot;
    } else {
      nextSlots.push(updatedSlot);
    }

    const res = saveChannelSchedule(selectedChannelId, nextSlots);
    if (!res.success) {
      setFormError(res.message);
      return;
    }

    setIsModalOpen(false);
    if (onNotify) onNotify('success', `Saved schedule slot "${updatedSlot.title}"`);
  };

  const handleDeleteSlot = () => {
    if (deleteIndex === null) return;
    const target = scheduleSlots[deleteIndex];
    const nextSlots = scheduleSlots.filter((_, i) => i !== deleteIndex);
    const res = saveChannelSchedule(selectedChannelId, nextSlots);
    setDeleteIndex(null);
    if (res.success && onNotify) {
      onNotify('success', `Removed "${target?.title || 'slot'}" from schedule`);
    }
  };

  const handleConfirmReset = () => {
    resetChannelScheduleToDefault(selectedChannelId);
    setConfirmResetOpen(false);
    if (onNotify) onNotify('success', `Restored default 24-hour WAT schedule for ${selectedChannel?.name}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amber-400" />
            <span>24-Hour TV Program Schedules (WAT)</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Edit time slots, program titles, and show descriptions for every Live TV channel synchronized to West Africa Time.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-white/10 text-neutral-300 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Channel Default</span>
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Time Slot</span>
          </button>
        </div>
      </div>

      {/* Channel Switcher + Live WAT Clock & On-Now Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-[#0E131C] border border-white/10 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-black border border-white/10 p-1.5 flex items-center justify-center shrink-0">
                <img
                  src={selectedChannel?.logoImg || '/images/channels/channelstv.png'}
                  alt={selectedChannel?.name}
                  className="max-h-full max-w-full object-contain"
                  onError={(e) => {
                    e.target.src = '/images/channels/channelstv.png';
                  }}
                />
              </div>
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-amber-400">
                  Selected Broadcast Channel
                </div>
                <div className="font-bold text-white text-base">{selectedChannel?.name || selectedChannelId}</div>
              </div>
            </div>

            <select
              value={selectedChannelId}
              onChange={(e) => setSelectedChannelId(e.target.value)}
              className="px-3 py-2 bg-neutral-900 border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500"
            >
              {channels.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.name}
                </option>
              ))}
            </select>
          </div>

          {/* 24h Coverage Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
              <span className="text-neutral-400">
                24-Hour Day Coverage ({scheduleSlots.length} program slots)
              </span>
              <span className={coveredMinutes === 1440 ? 'text-emerald-400 font-semibold' : 'text-amber-400'}>
                {(coveredMinutes / 60).toFixed(1)}h / 24.0h
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-neutral-900 border border-white/5 overflow-hidden flex">
              {scheduleSlots.map((slot, i) => {
                const widthPct = ((slot.endMinutes - slot.startMinutes) / 1440) * 100;
                const leftPct = (slot.startMinutes / 1440) * 100;
                return (
                  <div
                    key={slot.id || i}
                    title={`${slot.title} (${slot.timeSlot})`}
                    className={`h-full border-r border-black/40 ${
                      watPreview.activeIndex === i ? 'bg-amber-400' : 'bg-cyan-500/70'
                    }`}
                    style={{
                      width: `${Math.max(1, widthPct)}%`,
                      marginLeft: i === 0 ? `${leftPct}%` : '0',
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Live WAT Clock & On-Now Program Card */}
        <div className="lg:col-span-5 bg-[#0E131C] border border-white/10 rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs">
            <span className="text-emerald-400 font-mono font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>ON AIR RIGHT NOW</span>
            </span>
            <span className="font-mono text-neutral-300 tabular-nums flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>{formatWatTime(watNow)} WAT</span>
            </span>
          </div>

          <div className="my-2">
            <h3 className="text-sm font-bold text-white line-clamp-1">
              {watPreview.activeProgram?.title}
            </h3>
            <p className="text-xs text-neutral-400 line-clamp-2 mt-1">
              {watPreview.activeProgram?.description}
            </p>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400 tabular-nums pt-2 border-t border-white/10">
            <span>{watPreview.activeProgram?.timeSlot}</span>
            <span className="text-amber-400">{watPreview.activeProgram?.timeLeft}</span>
          </div>
        </div>
      </div>

      {/* Program Slots Table */}
      <div className="bg-[#0E131C] border border-white/10 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Tv className="w-4 h-4 text-amber-400" />
            <span>Daily Broadcast Lineup — {selectedChannel?.name}</span>
          </h3>
          <span className="text-xs font-mono text-neutral-400 tabular-nums">
            {scheduleSlots.length} Slots
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-neutral-300">
            <thead className="bg-neutral-900/60 uppercase text-[10px] tracking-wider text-neutral-400 border-b border-white/10">
              <tr>
                <th className="py-3 px-4">Time Slot (WAT)</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Program Title & Synopsis</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {scheduleSlots.map((slot, idx) => {
                const isLiveNow = watPreview.activeIndex === idx;
                const mins = (slot.endMinutes || 0) - (slot.startMinutes || 0);
                const hrs = (mins / 60).toFixed(mins % 60 === 0 ? 0 : 1);

                return (
                  <tr
                    key={slot.id || idx}
                    className={`transition-colors ${
                      isLiveNow ? 'bg-amber-500/10' : 'hover:bg-white/[0.02]'
                    }`}
                  >
                    <td className="py-3.5 px-4 font-mono text-white whitespace-nowrap tabular-nums">
                      {slot.timeSlot || formatTimeRangeWat(slot.startMinutes, slot.endMinutes)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-neutral-400 whitespace-nowrap tabular-nums">
                      {hrs}h ({mins}m)
                    </td>
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="font-semibold text-white">{slot.title}</div>
                      <div className="text-[11px] text-neutral-400 line-clamp-2 mt-0.5">
                        {slot.description || 'No program synopsis provided.'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {isLiveNow ? (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-emerald-400">
                          <Play className="w-3 h-3 fill-current" />
                          <span>ON AIR</span>
                        </span>
                      ) : (
                        <span className="text-[11px] font-mono text-neutral-500">Scheduled</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(slot, idx)}
                          className="p-1.5 rounded-lg hover:bg-white/10 text-neutral-300 hover:text-white transition-colors"
                          title="Edit Program Slot"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteIndex(idx)}
                          className="p-1.5 rounded-lg hover:bg-rose-500/20 text-neutral-400 hover:text-rose-400 transition-colors"
                          title="Delete Slot"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {scheduleSlots.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-neutral-400">
                    No program slots defined for this channel yet. Click "Add Time Slot" to start building the 24-hour guide.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Slot Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0F141C] border border-white/10 rounded-2xl shadow-2xl p-6 text-white my-8">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-400" />
                <span>{editingIndex !== null ? 'Edit Program Slot' : 'Add Program Time Slot'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSlot} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-neutral-300 mb-1">Program Title *</label>
                <input
                  type="text"
                  required
                  value={slotForm.title}
                  onChange={(e) => setSlotForm({ ...slotForm, title: e.target.value })}
                  placeholder="e.g. Politics Today with Seun Okinbaloye"
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">Start Time (WAT)</label>
                  <input
                    type="time"
                    required
                    value={slotForm.startTime}
                    onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">End Time (WAT)</label>
                  <input
                    type="time"
                    disabled={slotForm.isMidnightEnd}
                    required={!slotForm.isMidnightEnd}
                    value={slotForm.isMidnightEnd ? '00:00' : slotForm.endTime}
                    onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white font-mono disabled:opacity-40 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-neutral-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={slotForm.isMidnightEnd}
                  onChange={(e) => setSlotForm({ ...slotForm, isMidnightEnd: e.target.checked })}
                  className="rounded border-white/20 bg-neutral-900 text-amber-500 focus:ring-amber-500"
                />
                <span>Ends at 12:00 AM Midnight (end of day 24:00)</span>
              </label>

              <div>
                <label className="block font-medium text-neutral-300 mb-1">Program Description</label>
                <textarea
                  rows={3}
                  value={slotForm.description}
                  onChange={(e) => setSlotForm({ ...slotForm, description: e.target.value })}
                  placeholder="Describe topics, hosts, and broadcast highlights..."
                  className="w-full px-3 py-2 bg-neutral-900 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500 leading-relaxed"
                />
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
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
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Time Slot</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Slot Confirmation Modal */}
      {deleteIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-[#0F141C] border border-white/10 rounded-2xl p-6 text-white text-center">
            <Trash2 className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">Delete Program Slot?</h3>
            <p className="text-xs text-neutral-400 mt-1 mb-5">
              Remove <span className="text-white font-semibold">"{scheduleSlots[deleteIndex]?.title}"</span> from this channel&apos;s WAT schedule?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteIndex(null)}
                className="flex-1 py-2 px-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteSlot}
                className="flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Channel Schedule Confirmation Modal */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-[#0F141C] border border-white/10 rounded-2xl p-6 text-white text-center">
            <RotateCcw className="w-10 h-10 text-amber-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">Reset Channel Schedule?</h3>
            <p className="text-xs text-neutral-400 mt-1 mb-5">
              Restore the default 24-hour WAT lineup for <span className="text-white font-semibold">{selectedChannel?.name}</span>?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="flex-1 py-2 px-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-semibold"
              >
                Restore Default
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
