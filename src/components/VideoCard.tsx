import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ListPlus,
  MoreVertical,
  Share2,
  Trash2,
} from 'lucide-react';
import { Video } from '../types/arabtube';
import { VideoThumbnail } from './VideoThumbnail';
import { ChannelAvatar } from './ChannelAvatar';
import { useI18n } from '../lib/i18n';

interface VideoCardProps {
  video: Video;
  layout?: 'grid' | 'compact' | 'horizontal';
  isWatchLater?: boolean;
  progressPercent?: number;
  onOpen: (video: Video) => void;
  onOpenChannel: (channelId: string) => void;
  onToggleWatchLater: (video: Video) => void;
  onOpenPlaylistModal: (video: Video) => void;
  onShare: (video: Video) => void;
  onRemove?: (video: Video) => void;
  removeLabel?: string;
}

export const VideoCard: React.FC<VideoCardProps> = ({
  video,
  layout = 'grid',
  isWatchLater = false,
  progressPercent = 0,
  onOpen,
  onOpenChannel,
  onToggleWatchLater,
  onOpenPlaylistModal,
  onShare,
  onRemove,
  removeLabel,
}) => {
  const { t, trCat, fmtViews, fmtDate } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  const menuNode = (
    <div ref={menuRef} className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        aria-label={t.videoOptions}
        onClick={() => setMenuOpen((prev) => !prev)}
        className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {menuOpen && (
        <div className="absolute end-0 top-9 z-30 w-52 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#171B22] shadow-xl py-1.5 text-sm">
          <button
            type="button"
            onClick={() => {
              onToggleWatchLater(video);
              setMenuOpen(false);
            }}
            className="w-full px-3.5 py-2 flex items-center gap-2.5 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {isWatchLater ? t.removeWatchLater : t.saveWatchLater}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenPlaylistModal(video);
              setMenuOpen(false);
            }}
            className="w-full px-3.5 py-2 flex items-center gap-2.5 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <ListPlus className="w-4 h-4 shrink-0" />
            <span>{t.saveToPlaylist}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onShare(video);
              setMenuOpen(false);
            }}
            className="w-full px-3.5 py-2 flex items-center gap-2.5 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>{t.shareLink}</span>
          </button>
          {onRemove && (
            <button
              type="button"
              onClick={() => {
                onRemove(video);
                setMenuOpen(false);
              }}
              className="w-full px-3.5 py-2 flex items-center gap-2.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>{removeLabel || t.remove}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );

  if (layout === 'compact') {
    return (
      <article
        onClick={() => onOpen(video)}
        className="group flex gap-2.5 cursor-pointer rounded-xl p-1 -m-1 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/40 transition-colors"
      >
        <div className="w-40 shrink-0">
          <VideoThumbnail
            src={video.thumbnailUrl}
            variant={video.thumbnailVariant}
            title={video.title}
            duration={video.duration}
            category={video.category}
            progressPercent={progressPercent}
          />
        </div>
        <div className="flex-1 min-w-0 flex flex-col justify-start py-0.5">
          <h3 className="text-[13px] font-semibold leading-snug text-zinc-900 dark:text-zinc-100 line-clamp-2 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
            {video.title}
          </h3>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenChannel(video.channelId);
            }}
            className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 flex items-center gap-1 truncate text-start"
          >
            <span className="truncate">{video.channelName}</span>
            {video.channelVerified && (
              <CheckCircle2 className="w-3 h-3 text-zinc-400 shrink-0" />
            )}
          </button>
          <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums flex items-center gap-1.5 flex-wrap">
            <span>{fmtViews(video.viewsCount)}</span>
            <span aria-hidden="true">·</span>
            <span>{fmtDate(video.createdAtMs)}</span>
          </div>
        </div>
        {menuNode}
      </article>
    );
  }

  if (layout === 'horizontal') {
    return (
      <article
        onClick={() => onOpen(video)}
        className="group flex flex-col sm:flex-row gap-4 cursor-pointer rounded-2xl p-2 -m-2 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/35 transition-colors"
      >
        <div className="w-full sm:w-72 md:w-80 shrink-0">
          <VideoThumbnail
            src={video.thumbnailUrl}
            variant={video.thumbnailVariant}
            title={video.title}
            duration={video.duration}
            category={video.category}
            progressPercent={progressPercent}
          />
        </div>
        <div className="flex-1 min-w-0 flex flex-col justify-start py-0.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base md:text-lg font-display font-semibold leading-snug text-zinc-900 dark:text-zinc-100 line-clamp-2 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
              {video.title}
            </h3>
            {menuNode}
          </div>
          <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums flex items-center gap-1.5 flex-wrap">
            <span>{fmtViews(video.viewsCount)}</span>
            <span aria-hidden="true">·</span>
            <span>{fmtDate(video.createdAtMs)}</span>
            <span aria-hidden="true">·</span>
            <span>{trCat(video.category)}</span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenChannel(video.channelId);
            }}
            className="mt-3 inline-flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white w-fit"
          >
            <ChannelAvatar
              name={video.channelName}
              initials={video.channelAvatarInitials}
              color={video.channelAvatarColor}
              size="xs"
            />
            <span>{video.channelName}</span>
            {video.channelVerified && (
              <CheckCircle2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            )}
          </button>
          <p className="mt-2.5 text-xs md:text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
            {video.description.split('\n')[0]}
          </p>
        </div>
      </article>
    );
  }

  return (
    <article
      onClick={() => onOpen(video)}
      className="group flex flex-col cursor-pointer"
    >
      <VideoThumbnail
        src={video.thumbnailUrl}
        variant={video.thumbnailVariant}
        title={video.title}
        duration={video.duration}
        category={video.category}
        progressPercent={progressPercent}
      />
      <div className="mt-3 flex items-start gap-3">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenChannel(video.channelId);
          }}
          className="shrink-0 mt-0.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          aria-label={video.channelName}
        >
          <ChannelAvatar
            name={video.channelName}
            initials={video.channelAvatarInitials}
            color={video.channelAvatarColor}
            avatarUrl={video.channelAvatarUrl}
            size="md"
          />
        </button>

        <div className="flex-1 min-w-0">
          <h3 className="text-[15px] font-semibold leading-snug text-zinc-900 dark:text-zinc-100 line-clamp-2 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
            {video.title}
          </h3>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenChannel(video.channelId);
            }}
            className="mt-1 text-[13px] text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 flex items-center gap-1 truncate max-w-full"
          >
            <span className="truncate">{video.channelName}</span>
            {video.channelVerified && (
              <CheckCircle2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            )}
          </button>
          <div className="mt-0.5 text-[12px] text-zinc-500 dark:text-zinc-400 tabular-nums flex items-center gap-1.5 flex-wrap">
            <span>{fmtViews(video.viewsCount)}</span>
            <span aria-hidden="true">·</span>
            <span>{fmtDate(video.createdAtMs)}</span>
          </div>
        </div>

        {menuNode}
      </div>
    </article>
  );
};
