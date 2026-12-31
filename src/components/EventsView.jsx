import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Calendar, MapPin, Ticket, Clock, Play, Pause, Volume2, VolumeX } from 'lucide-react';
import { upcomingCrackUpComedyShows } from '../data/showsData';
import { DEFAULT_EVENT_SLIDES, DEFAULT_UPCOMING_EVENTS } from '../data/liveChannelsData';
import { useContentStore } from '../services/contentStore';
import { sanitizeMediaUrl } from '../utils/security';

export function EventsView({ onPlayMovie, onOpenDetails, onShowToast }) {
  const store = useContentStore();
  const baseSlides = store.eventSlides && store.eventSlides.length > 0 ? store.eventSlides : DEFAULT_EVENT_SLIDES;
  const slides = baseSlides.filter((sl) => sl && sl.isActive !== false);
  const upcomingEvents = useMemo(() => {
    const base = Array.isArray(store.events) ? store.events : DEFAULT_UPCOMING_EVENTS;
    return base
      .filter((ev) => ev && ev.isActive !== false)
      .map((ev) => ({
        ...ev,
        movieRef: ev.movieRef || (ev.id === 'event-1' ? upcomingCrackUpComedyShows[0] : null),
      }));
  }, [store.events]);

  const [activeCategory, setActiveCategory] = useState('All');

  // Hero Video Slider State
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlayingVideo, setIsPlayingVideo] = useState(true);
  const [videoProgress, setVideoProgress] = useState(0);
  const videoRef = useRef(null);

  const eventCategories = useMemo(() => {
    const cats = Array.from(new Set(upcomingEvents.map((ev) => ev.category).filter(Boolean)));
    return ['All', ...cats];
  }, [upcomingEvents]);

  const safeSlideIndex = currentSlideIndex < slides.length ? currentSlideIndex : 0;
  const currentSlide = slides[safeSlideIndex] || slides[0];

  const handleVideoEnded = () => {
    if (slides.length <= 1) return;
    setCurrentSlideIndex((prev) => (prev + 1) % slides.length);
    setVideoProgress(0);
  };

  const handleTimeUpdate = () => {
    if (videoRef.current && videoRef.current.duration) {
      const progress = (videoRef.current.currentTime / videoRef.current.duration) * 100;
      setVideoProgress(progress);
    }
  };

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current
        .play()
        .then(() => {
          setIsPlayingVideo(true);
        })
        .catch(() => {
          setIsPlayingVideo(false);
        });
    }
  }, [safeSlideIndex, currentSlide?.videoUrl]);

  const togglePlayPause = () => {
    if (videoRef.current) {
      if (isPlayingVideo) {
        videoRef.current.pause();
        setIsPlayingVideo(false);
      } else {
        videoRef.current.play();
        setIsPlayingVideo(true);
      }
    }
  };

  const filteredEvents =
    activeCategory === 'All'
      ? upcomingEvents
      : upcomingEvents.filter((ev) => ev.category === activeCategory);

  return (
    <div className="w-full min-h-screen bg-black text-white pb-20 animate-in fade-in duration-300">
      {/* 1. HERO VIDEO SLIDER */}
      {currentSlide && (
        <div className="relative w-full aspect-[16/9] sm:aspect-[21/9] min-h-[440px] max-h-[640px] overflow-hidden bg-neutral-950 border-b border-neutral-800 group">
          {currentSlide.videoUrl ? (
            <video
              key={currentSlide.videoUrl}
              ref={videoRef}
              src={sanitizeMediaUrl(currentSlide.videoUrl)}
              poster={sanitizeMediaUrl(currentSlide.poster)}
              autoPlay
              muted={isMuted}
              playsInline
              loop={slides.length === 1}
              onEnded={handleVideoEnded}
              onTimeUpdate={handleTimeUpdate}
              className="w-full h-full object-cover md:object-fill opacity-60"
            />
          ) : (
            <img
              src={sanitizeMediaUrl(currentSlide.poster) || '/images/1st-dryrun.png'}
              alt={currentSlide.title}
              className="w-full h-full object-cover opacity-60"
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/40 to-transparent" />

          {currentSlide.videoUrl && (
            <div className="absolute top-4 right-4 sm:right-8 flex items-center gap-2 z-20">
              <button
                type="button"
                onClick={togglePlayPause}
                className="p-2 rounded-full bg-black/70 hover:bg-black/90 text-white border border-white/20 backdrop-blur-md transition-all cursor-pointer"
                title={isPlayingVideo ? 'Pause Video' : 'Play Video'}
              >
                {isPlayingVideo ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              </button>
              <button
                type="button"
                onClick={() => setIsMuted(!isMuted)}
                className="p-2 rounded-full bg-black/70 hover:bg-black/90 text-white border border-white/20 backdrop-blur-md transition-all cursor-pointer"
                title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          )}

          <div className="absolute inset-0 flex items-center px-4 sm:px-8 md:px-16 max-w-5xl z-10">
            <div className="space-y-3 sm:space-y-4 pt-12 sm:pt-6">
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white leading-tight tracking-tight drop-shadow-md">
                {currentSlide.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-semibold text-neutral-300">
                <span className="flex items-center gap-1.5 text-red-400 font-bold">
                  <Calendar className="w-4 h-4" />
                  {currentSlide.date}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-neutral-400" />
                  {currentSlide.venue}
                </span>
              </div>

              <p className="text-neutral-300 text-xs sm:text-sm md:text-base line-clamp-2 max-w-2xl leading-relaxed">
                {currentSlide.description}
              </p>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const matchingEvent = upcomingEvents.find((e) => e.id === currentSlide.eventId);
                    if (matchingEvent?.movieRef && onPlayMovie) {
                      onPlayMovie(matchingEvent.movieRef);
                    } else if (matchingEvent && onOpenDetails) {
                      onOpenDetails(matchingEvent);
                    } else if (onShowToast) {
                      onShowToast(`Streaming full trailer for ${currentSlide.title}`);
                    }
                  }}
                  className="px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-500 text-white font-extrabold text-sm flex items-center gap-2 transition-all cursor-pointer shadow-lg active:scale-95"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Watch Full Show</span>
                </button>
              </div>
            </div>
          </div>

          <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-neutral-900/80 z-30">
            <div className="h-full bg-red-600 transition-all duration-150" style={{ width: `${videoProgress}%` }} />
          </div>

          <div className="absolute bottom-3 right-4 sm:right-8 flex items-center gap-2 z-20">
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => {
                  setCurrentSlideIndex(idx);
                  setVideoProgress(0);
                }}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  safeSlideIndex === idx ? 'w-6 bg-red-600' : 'w-2 bg-neutral-600 hover:bg-neutral-400'
                }`}
                title={`Switch to ${slide.city}: ${slide.title}`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="max-w-[1920px] mx-auto px-4 sm:px-8 md:px-12 pt-8 pb-4">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
          {eventCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeCategory === cat
                  ? 'bg-red-600 text-white shadow-md'
                  : 'bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Events Grid */}
      <div className="max-w-[1920px] mx-auto px-4 sm:px-8 md:px-12 py-4">
        {filteredEvents.length === 0 ? (
          <div className="text-center py-16 px-4 rounded-2xl bg-[#121212] border border-neutral-800">
            <Calendar className="w-10 h-10 text-neutral-600 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-white">No Upcoming Events</h3>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Check back soon for upcoming concerts, comedy nights, and live gatherings.
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((event) => {
            const safeTicketUrl = sanitizeMediaUrl(event.ticketUrl, false);
            return (
              <div
                key={event.id}
                className="group bg-[#121212] border border-neutral-800 hover:border-neutral-700 rounded-xl overflow-hidden transition-all duration-300 flex flex-col hover:shadow-2xl hover:shadow-black"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-neutral-900">
                  <img
                    src={sanitizeMediaUrl(event.image) || '/images/1st-dryrun.png'}
                    alt={event.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      e.target.src = '/images/1st-dryrun.png';
                    }}
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded bg-black/80 backdrop-blur-xs text-white text-[11px] font-bold border border-white/10">
                      {event.category}
                    </span>
                  </div>

                  {event.city && (
                    <div className="absolute top-3 right-3">
                      <span className="px-2.5 py-1 rounded-md bg-black/85 backdrop-blur-sm text-white text-xs font-black border border-white/20 shadow-md flex items-center gap-1 uppercase tracking-wider">
                        <MapPin className="w-3 h-3 text-red-500" />
                        <span>{event.city}</span>
                      </span>
                    </div>
                  )}

                  {event.movieRef && (
                    <button
                      type="button"
                      onClick={() => onPlayMovie && onPlayMovie(event.movieRef)}
                      className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-white/90 text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-2xl hover:scale-110 cursor-pointer"
                    >
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </button>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-red-400 font-bold">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{event.date}</span>
                      {event.time && (
                        <>
                          <span className="text-neutral-600">•</span>
                          <Clock className="w-3.5 h-3.5 text-neutral-400" />
                          <span className="text-neutral-400">{event.time}</span>
                        </>
                      )}
                    </div>

                    <h3 className="text-base sm:text-lg font-black text-white leading-snug group-hover:text-red-400 transition-colors">
                      {event.title}
                    </h3>

                    {event.venue && (
                      <p className="text-xs text-neutral-400 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 flex-shrink-0 text-neutral-500" />
                        <span className="line-clamp-1">{event.venue}</span>
                      </p>
                    )}

                    <p className="text-xs text-neutral-300 line-clamp-2 pt-1 leading-relaxed">
                      {event.description}
                    </p>
                  </div>

                  {event.performerHighlights && event.performerHighlights.length > 0 && (
                    <div className="text-[11px] text-neutral-400 border-t border-neutral-850 pt-3">
                      <span className="font-bold text-neutral-300">Featuring: </span>
                      {event.performerHighlights.join(', ')}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-neutral-850">
                    <div className="text-xs">
                      <span className="text-neutral-500 text-[10px] block">Tickets from</span>
                      <span className="text-white font-black">{event.price || 'Free'}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {safeTicketUrl ? (
                        <a
                          href={safeTicketUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs tracking-wide transition-all cursor-pointer flex items-center gap-1.5 shadow-md active:scale-95"
                        >
                          <Ticket className="w-3.5 h-3.5" />
                          <span>Get Tickets</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (onShowToast) onShowToast(`Ticket link for ${event.title} reserved!`);
                          }}
                          className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs tracking-wide transition-all cursor-pointer flex items-center gap-1.5 shadow-md active:scale-95"
                        >
                          <Ticket className="w-3.5 h-3.5" />
                          <span>Get Tickets</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>
    </div>
  );
}
