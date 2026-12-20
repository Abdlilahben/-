import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RectangleHorizontal,
  Repeat,
  RotateCcw,
  RotateCw,
  Settings2,
  SkipBack,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Video } from '../types/arabtube';
import { formatTimeSeconds } from '../lib/format';

interface VideoPlayerProps {
  video: Video;
  initialTime?: number;
  theaterMode: boolean;
  autoplayNext: boolean;
  showWatermark?: boolean;
  watermarkUrl?: string;
  endScreenVideo?: Video | null;
  defaultQuality?: string;
  defaultSpeed?: number;
  loopDefault?: boolean;
  onToggleTheater: () => void;
  onToggleAutoplay: () => void;
  onOpenEndScreenVideo?: (video: Video) => void;
  onProgress?: (seconds: number, duration: number) => void;
  onEnded?: () => void;
  seekToRequest?: { seconds: number; nonce: number } | null;
}

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const QUALITIES = ['تلقائي', '1080p HD', '720p HD', '480p', '360p'];

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  video,
  initialTime = 0,
  theaterMode,
  autoplayNext,
  showWatermark = true,
  watermarkUrl,
  endScreenVideo = null,
  defaultQuality = '1080p HD',
  defaultSpeed = 1,
  loopDefault = false,
  onToggleTheater,
  onToggleAutoplay,
  onOpenEndScreenVideo,
  onProgress,
  onEnded,
  seekToRequest,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const lastReportedRef = useRef<number>(0);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(initialTime || 0);
  const [duration, setDuration] = useState(video.durationSeconds || 1);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(0.9);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(defaultSpeed);
  const [quality, setQuality] = useState(defaultQuality);
  const [loop, setLoop] = useState(loopDefault);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState<'none' | 'speed' | 'quality'>('none');
  const [hoverTime, setHoverTime] = useState<{ x: number; time: number } | null>(null);
  const [showEndScreen, setShowEndScreen] = useState(false);

  const activeWatermark = watermarkUrl || video.watermarkUrl || '';

  useEffect(() => {
    setCurrentTime(initialTime || 0);
    setDuration(video.durationSeconds || 1);
    setBuffered(0);
    setPlaying(false);
    setShowEndScreen(false);
    setSettingsOpen('none');
    lastReportedRef.current = 0;

    const el = videoRef.current;
    if (el && video.videoUrl) {
      el.currentTime = initialTime || 0;
      el.playbackRate = speed;
      el.volume = muted ? 0 : volume;
      el.play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
  }, [video.id, video.videoUrl]);

  useEffect(() => {
    if (!seekToRequest) return;
    const target = Math.max(0, Math.min(duration, seekToRequest.seconds));
    setCurrentTime(target);
    setShowEndScreen(false);
    if (videoRef.current) {
      videoRef.current.currentTime = target;
      videoRef.current.play().then(() => setPlaying(true)).catch(() => {});
    }
  }, [seekToRequest?.nonce]);

  const scheduleHideControls = useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      if (playing && settingsOpen === 'none') setShowControls(false);
    }, 2800);
  }, [playing, settingsOpen]);

  const togglePlay = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    setShowEndScreen(false);
    if (el.paused) {
      el.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      el.pause();
      setPlaying(false);
    }
  }, []);

  const seekBy = useCallback(
    (delta: number) => {
      const target = Math.max(0, Math.min(duration, currentTime + delta));
      setCurrentTime(target);
      setShowEndScreen(false);
      if (videoRef.current) videoRef.current.currentTime = target;
      scheduleHideControls();
    },
    [currentTime, duration, scheduleHideControls]
  );

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      if (videoRef.current) videoRef.current.muted = next;
      return next;
    });
  }, []);

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    const shouldMute = val === 0;
    setMuted(shouldMute);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = shouldMute;
    }
  };

  const handleSpeedChange = (nextSpeed: number) => {
    setSpeed(nextSpeed);
    if (videoRef.current) videoRef.current.playbackRate = nextSpeed;
    setSettingsOpen('none');
  };

  const toggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) await containerRef.current.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      // Ignored in restricted iframes
    }
  }, []);

  const togglePiP = async () => {
    const el = videoRef.current;
    if (!el || !('pictureInPictureEnabled' in document)) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await el.requestPictureInPicture();
    } catch {
      // Ignored
    }
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      switch (e.key.toLowerCase()) {
        case ' ':
        case 'k':
          e.preventDefault();
          togglePlay();
          break;
        case 'm':
          toggleMute();
          break;
        case 'f':
          toggleFullscreen();
          break;
        case 't':
          onToggleTheater();
          break;
        case 'j':
          seekBy(-10);
          break;
        case 'l':
          seekBy(10);
          break;
        case 'arrowleft':
          seekBy(-5);
          break;
        case 'arrowright':
          seekBy(5);
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, toggleMute, toggleFullscreen, onToggleTheater, seekBy]);

  const handleSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressBarRef.current) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const target = ratio * duration;
    setCurrentTime(target);
    setShowEndScreen(false);
    if (videoRef.current) videoRef.current.currentTime = target;
  };

  const handleSeekHover = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressBarRef.current) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverTime({ x: ratio * 100, time: ratio * duration });
  };

  const percent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      dir="ltr"
      onMouseMove={scheduleHideControls}
      onMouseLeave={() => playing && settingsOpen === 'none' && setShowControls(false)}
      className={`relative w-full bg-black overflow-hidden select-none group ${
        theaterMode || isFullscreen ? 'rounded-none max-h-[76vh]' : 'rounded-2xl'
      } aspect-video`}
    >
      <video
        ref={videoRef}
        src={video.videoUrl}
        poster={video.thumbnailUrl || undefined}
        loop={loop}
        muted={muted}
        playsInline
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        onPlay={() => {
          setPlaying(true);
          setShowEndScreen(false);
        }}
        onPause={() => setPlaying(false)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          setCurrentTime(el.currentTime);
          if (el.buffered.length > 0 && el.duration > 0) {
            setBuffered((el.buffered.end(el.buffered.length - 1) / el.duration) * 100);
          }
          if (Math.abs(el.currentTime - lastReportedRef.current) >= 5) {
            lastReportedRef.current = el.currentTime;
            onProgress?.(el.currentTime, el.duration || duration);
          }
        }}
        onEnded={() => {
          setPlaying(false);
          if (loop) return;
          if (endScreenVideo) {
            setShowEndScreen(true);
          } else {
            onEnded?.();
          }
        }}
        className="w-full h-full object-contain cursor-pointer"
      />

      {/* Subtle Channel Watermark */}
      {showWatermark && activeWatermark && (
        <img
          src={activeWatermark}
          alt={video.channelName}
          referrerPolicy="no-referrer"
          className="absolute bottom-16 right-4 w-12 h-12 object-contain opacity-65 pointer-events-none select-none drop-shadow"
        />
      )}

      {/* Creator-Chosen End-Screen Video Card */}
      {showEndScreen && endScreenVideo && (
        <div
          dir="rtl"
          className="absolute inset-0 bg-black/75 backdrop-blur-sm z-30 flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full rounded-2xl border border-white/15 bg-[#101513]/95 p-5 text-white space-y-4 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setShowEndScreen(false)}
              aria-label="إغلاق"
              className="absolute top-3 end-3 w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="text-xs text-amber-400 font-medium">
              اقتراح صاحب القناة لمشاهدته الآن
            </div>
            <button
              type="button"
              onClick={() => {
                setShowEndScreen(false);
                onOpenEndScreenVideo?.(endScreenVideo);
              }}
              className="w-full text-start group/end flex flex-col gap-3"
            >
              <div className="aspect-video w-full rounded-xl overflow-hidden bg-zinc-900 relative">
                {endScreenVideo.thumbnailUrl && (
                  <img
                    src={endScreenVideo.thumbnailUrl}
                    alt={endScreenVideo.title}
                    className="w-full h-full object-cover group-hover/end:scale-105 transition-transform"
                  />
                )}
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                  <span className="w-12 h-12 rounded-full bg-red-600 text-white flex items-center justify-center">
                    <Play className="w-5 h-5 fill-current ms-0.5" />
                  </span>
                </div>
              </div>
              <h3 className="font-display font-bold text-base line-clamp-2 group-hover/end:text-red-300">
                {endScreenVideo.title}
              </h3>
            </button>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={togglePlay}
                className="text-xs text-white/75 hover:text-white underline"
              >
                إعادة تشغيل الفيديو
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Controls Bar */}
      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent pt-12 pb-3 px-3 sm:px-4 transition-opacity duration-200 ${
          showControls || !playing || settingsOpen !== 'none'
            ? 'opacity-100'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          ref={progressBarRef}
          onClick={handleSeekClick}
          onMouseMove={handleSeekHover}
          onMouseLeave={() => setHoverTime(null)}
          className="relative h-4 flex items-center cursor-pointer group/seek mb-1"
        >
          {hoverTime && (
            <div
              style={{ left: `${hoverTime.x}%` }}
              className="absolute -top-7 -translate-x-1/2 px-1.5 py-0.5 rounded bg-black/90 text-white text-[11px] font-mono tabular-nums pointer-events-none"
            >
              {formatTimeSeconds(hoverTime.time)}
            </div>
          )}
          <div className="w-full h-1 group-hover/seek:h-1.5 bg-white/25 rounded-full overflow-hidden relative transition-all">
            <div className="absolute inset-y-0 left-0 bg-white/40" style={{ width: `${buffered}%` }} />
            <div className="absolute inset-y-0 left-0 bg-red-500" style={{ width: `${percent}%` }} />
          </div>
          <div
            style={{ left: `${percent}%` }}
            className="absolute w-3.5 h-3.5 -translate-x-1/2 rounded-full bg-amber-400 shadow opacity-0 group-hover/seek:opacity-100 transition-opacity pointer-events-none"
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-white">
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}
              className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center"
            >
              {playing ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ms-0.5" />}
            </button>

            <button
              type="button"
              onClick={() => seekBy(-10)}
              aria-label="رجوع 10 ثوانٍ"
              className="w-8 h-8 rounded-full hover:bg-white/15 hidden sm:flex items-center justify-center"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => seekBy(10)}
              aria-label="تقديم 10 ثوانٍ"
              className="w-8 h-8 rounded-full hover:bg-white/15 hidden sm:flex items-center justify-center"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            {onEnded && (
              <button
                type="button"
                onClick={onEnded}
                aria-label="الفيديو التالي"
                className="w-8 h-8 rounded-full hover:bg-white/15 hidden sm:flex items-center justify-center"
              >
                <SkipBack className="w-4 h-4 rotate-180" />
              </button>
            )}

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'إلغاء الكتم' : 'كتم الصوت'}
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center"
              >
                {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                aria-label="مستوى الصوت"
                className="w-16 hidden md:block accent-red-500 cursor-pointer"
              />
            </div>

            <span className="text-xs font-mono tabular-nums text-white/90 ms-1.5">
              {formatTimeSeconds(currentTime)} / {formatTimeSeconds(duration)}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <span className="hidden lg:inline text-[11px] text-white/65 me-2">
              بدون إعلانات · {quality}
            </span>

            <button
              type="button"
              onClick={onToggleAutoplay}
              className={`px-2 py-1 rounded text-[11px] font-medium hidden sm:inline-flex ${
                autoplayNext ? 'bg-red-600/80 text-white' : 'bg-white/10 text-white/70'
              }`}
            >
              تلقائي
            </button>

            <button
              type="button"
              onClick={() => setLoop((l) => !l)}
              title="تكرار"
              className={`w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center ${
                loop ? 'text-amber-400' : 'text-white'
              }`}
            >
              <Repeat className="w-4 h-4" />
            </button>

            <div className="relative">
              <button
                type="button"
                aria-label="إعدادات التشغيل"
                onClick={() => setSettingsOpen((s) => (s === 'none' ? 'speed' : 'none'))}
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center"
              >
                <Settings2 className="w-4 h-4" />
              </button>

              {settingsOpen !== 'none' && (
                <div
                  dir="rtl"
                  className="absolute bottom-11 right-0 w-48 rounded-xl bg-[#101513]/95 border border-white/10 shadow-2xl p-2 text-xs text-white backdrop-blur-md z-40"
                >
                  <div className="flex gap-1 mb-2 p-1 rounded-lg bg-white/10">
                    <button
                      type="button"
                      onClick={() => setSettingsOpen('speed')}
                      className={`flex-1 py-1 rounded-md ${
                        settingsOpen === 'speed' ? 'bg-red-600 text-white' : 'text-white/75'
                      }`}
                    >
                      السرعة ({speed}x)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSettingsOpen('quality')}
                      className={`flex-1 py-1 rounded-md ${
                        settingsOpen === 'quality' ? 'bg-red-600 text-white' : 'text-white/75'
                      }`}
                    >
                      الجودة
                    </button>
                  </div>

                  {settingsOpen === 'speed' ? (
                    <div className="max-h-48 overflow-y-auto space-y-0.5">
                      {SPEEDS.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => handleSpeedChange(s)}
                          className={`w-full px-3 py-1.5 rounded-lg text-start flex items-center justify-between hover:bg-white/10 ${
                            speed === s ? 'text-amber-400 font-semibold' : ''
                          }`}
                        >
                          <span>{s === 1 ? 'عادي (1x)' : `${s}x`}</span>
                          {speed === s && <span>✓</span>}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      {QUALITIES.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => {
                            setQuality(q);
                            setSettingsOpen('none');
                          }}
                          className={`w-full px-3 py-1.5 rounded-lg text-start flex items-center justify-between hover:bg-white/10 ${
                            quality === q ? 'text-amber-400 font-semibold' : ''
                          }`}
                        >
                          <span>{q}</span>
                          {quality === q && <span>مجاني</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={togglePiP}
              aria-label="صورة داخل صورة"
              className="w-8 h-8 rounded-full hover:bg-white/15 hidden sm:flex items-center justify-center"
            >
              <PictureInPicture2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleTheater}
              aria-label="وضع المسرح"
              className="w-8 h-8 rounded-full hover:bg-white/15 hidden md:flex items-center justify-center"
            >
              <RectangleHorizontal className={`w-4 h-4 ${theaterMode ? 'text-amber-400' : ''}`} />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
              className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center"
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
