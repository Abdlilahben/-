import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Pause,
  Play,
  Share2,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Video } from '../types/arabtube';
import { formatCompactCount } from '../lib/format';
import { ChannelAvatar } from './ChannelAvatar';

interface ShortsViewProps {
  shorts: Video[];
  reactions: Record<string, 'like' | 'dislike'>;
  subscribedIds: Set<string>;
  watchLaterIds: Set<string>;
  onToggleReaction: (video: Video, value: 'like' | 'dislike') => void;
  onToggleSubscribe: (channelId: string) => void;
  onToggleWatchLater: (video: Video) => void;
  onShare: (video: Video) => void;
  onOpenChannel: (channelId: string) => void;
  initialShortId?: string;
}

export const ShortsView: React.FC<ShortsViewProps> = ({
  shorts,
  reactions,
  subscribedIds,
  watchLaterIds,
  onToggleReaction,
  onToggleSubscribe,
  onToggleWatchLater,
  onShare,
  onOpenChannel,
  initialShortId,
}) => {
  const initialIndex = initialShortId
    ? Math.max(
        0,
        shorts.findIndex((s) => s.id === initialShortId)
      )
    : 0;
  const [index, setIndex] = useState(initialIndex);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [failed, setFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const current = shorts[index];

  useEffect(() => {
    setFailed(false);
    setPlaying(true);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => setPlaying(false));
    }
  }, [current?.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setIndex((i) => Math.min(shorts.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shorts.length]);

  if (!current) {
    return (
      <div className="py-24 text-center text-zinc-500 dark:text-zinc-400">
        لا توجد مقاطع شورتس متاحة حالياً.
      </div>
    );
  }

  const reaction = reactions[current.id] || null;
  const isSubscribed = subscribedIds.has(current.channelId);
  const isSaved = watchLaterIds.has(current.id);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el || failed) {
      setPlaying((p) => !p);
      return;
    }
    if (el.paused) {
      el.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-6 gap-5">
      {/* Main 9:16 Vertical Frame */}
      <div className="relative w-full max-w-[390px] aspect-[9/16] max-h-[82vh] rounded-2xl overflow-hidden bg-black shadow-2xl">
        {!failed && current.videoUrl ? (
          <video
            ref={videoRef}
            src={current.videoUrl}
            poster={current.thumbnailUrl || undefined}
            muted={muted}
            loop
            playsInline
            onClick={togglePlay}
            onError={() => setFailed(true)}
            className="w-full h-full object-cover cursor-pointer"
          />
        ) : (
          <div
            onClick={togglePlay}
            className="w-full h-full relative cursor-pointer bg-[#101218]"
          >
            {current.thumbnailUrl && (
              <img
                src={current.thumbnailUrl}
                alt={current.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-85"
              />
            )}
          </div>
        )}

        {/* Top Controls */}
        <div className="absolute top-3 inset-x-3 flex items-center justify-between z-10">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}
            className="w-9 h-9 rounded-full bg-black/55 text-white flex items-center justify-center backdrop-blur-sm"
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ms-0.5" />}
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
            className="w-9 h-9 rounded-full bg-black/55 text-white flex items-center justify-center backdrop-blur-sm"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>

        {/* Bottom Scrim & Metadata */}
        <div className="absolute inset-x-0 bottom-0 p-4 pt-20 bg-gradient-to-t from-black/90 via-black/45 to-transparent text-white">
          <div className="flex items-center gap-2.5 mb-2.5">
            <button
              type="button"
              onClick={() => onOpenChannel(current.channelId)}
              className="flex items-center gap-2 hover:opacity-90"
            >
              <ChannelAvatar
                name={current.channelName}
                initials={current.channelAvatarInitials}
                color={current.channelAvatarColor}
                size="sm"
              />
              <span className="text-sm font-semibold">{current.channelName}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleSubscribe(current.channelId)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                isSubscribed
                  ? 'bg-white/20 text-white'
                  : 'bg-white text-zinc-950 hover:bg-zinc-200'
              }`}
            >
              {isSubscribed ? 'مشترك' : 'اشتراك'}
            </button>
          </div>
          <h2 className="font-display font-semibold text-base leading-snug line-clamp-2">
            {current.title}
          </h2>
          <p className="mt-1 text-xs text-white/75 line-clamp-2">{current.description}</p>
        </div>
      </div>

      {/* Action Rail */}
      <div className="flex flex-col items-center gap-4 text-zinc-800 dark:text-zinc-200">
        <button
          type="button"
          onClick={() => onToggleReaction(current, 'like')}
          className="flex flex-col items-center gap-1"
        >
          <span
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
              reaction === 'like'
                ? 'bg-red-700 text-white'
                : 'bg-zinc-100 dark:bg-[#121715] hover:bg-zinc-200 dark:hover:bg-zinc-800'
            }`}
          >
            <ThumbsUp className={`w-5 h-5 ${reaction === 'like' ? 'fill-current' : ''}`} />
          </span>
          <span className="text-xs tabular-nums">
            {formatCompactCount(current.likesCount + (reaction === 'like' ? 1 : 0))}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onToggleReaction(current, 'dislike')}
          className="flex flex-col items-center gap-1"
        >
          <span
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
              reaction === 'dislike'
                ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                : 'bg-zinc-100 dark:bg-[#171B22] hover:bg-zinc-200 dark:hover:bg-zinc-800'
            }`}
          >
            <ThumbsDown className="w-5 h-5" />
          </span>
          <span className="text-xs">تقييم</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleWatchLater(current)}
          className="flex flex-col items-center gap-1"
        >
          <span
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
              isSaved
                ? 'bg-red-600/15 text-red-700 dark:text-red-300'
                : 'bg-zinc-100 dark:bg-[#121715] hover:bg-zinc-200 dark:hover:bg-zinc-800'
            }`}
          >
            <Clock className="w-5 h-5" />
          </span>
          <span className="text-xs">{isSaved ? 'محفوظ' : 'لاحقاً'}</span>
        </button>

        <button
          type="button"
          onClick={() => onShare(current)}
          className="flex flex-col items-center gap-1"
        >
          <span className="w-12 h-12 rounded-full bg-zinc-100 dark:bg-[#171B22] hover:bg-zinc-200 dark:hover:bg-zinc-800 flex items-center justify-center transition-colors">
            <Share2 className="w-5 h-5" />
          </span>
          <span className="text-xs">مشاركة</span>
        </button>

        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-col gap-2">
          <button
            type="button"
            disabled={index === 0}
            aria-label="الشورت السابق"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-[#171B22] hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-35 flex items-center justify-center transition-colors"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <button
            type="button"
            disabled={index >= shorts.length - 1}
            aria-label="الشورت التالي"
            onClick={() => setIndex((i) => Math.min(shorts.length - 1, i + 1))}
            className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-[#171B22] hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-35 flex items-center justify-center transition-colors"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
