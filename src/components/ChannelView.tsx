import React, { useMemo, useState } from 'react';
import { Bell, BellOff, CheckCircle2, Lock, MessageSquare } from 'lucide-react';
import { Channel, Video } from '../types/arabtube';
import { BANNER_THEME_CLASSES } from '../data/constants';
import { formatRelativeArabicDate, formatSubscribers } from '../lib/format';
import { ChannelAvatar } from './ChannelAvatar';
import { VideoCard } from './VideoCard';

interface ChannelViewProps {
  channel: Channel;
  videos: Video[];
  currentUserId: string | null;
  isSubscribed: boolean;
  notificationsEnabled: boolean;
  watchLaterIds: Set<string>;
  onToggleSubscribe: (channelId: string) => void;
  onToggleBell: (channelId: string) => void;
  onMessageChannel: (channel: Channel) => void;
  onOpenVideo: (video: Video) => void;
  onOpenShort: (video: Video) => void;
  onOpenChannel: (channelId: string) => void;
  onToggleWatchLater: (video: Video) => void;
  onOpenPlaylistModal: (video: Video) => void;
  onShare: (video: Video) => void;
}

export const ChannelView: React.FC<ChannelViewProps> = ({
  channel,
  videos,
  currentUserId,
  isSubscribed,
  notificationsEnabled,
  watchLaterIds,
  onToggleSubscribe,
  onToggleBell,
  onMessageChannel,
  onOpenVideo,
  onOpenShort,
  onOpenChannel,
  onToggleWatchLater,
  onOpenPlaylistModal,
  onShare,
}) => {
  const [tab, setTab] = useState<'videos' | 'shorts' | 'about'>('videos');
  const [sortBy, setSortBy] = useState<'newest' | 'popular'>('newest');

  const isOwnChannel = Boolean(currentUserId && channel.ownerId === currentUserId);

  const regularVideos = useMemo(() => {
    const list = videos.filter((v) => !v.isShort);
    return [...list].sort((a, b) =>
      sortBy === 'popular' ? b.viewsCount - a.viewsCount : b.createdAtMs - a.createdAtMs
    );
  }, [videos, sortBy]);

  const shorts = useMemo(() => videos.filter((v) => v.isShort), [videos]);
  const totalViews = useMemo(() => videos.reduce((acc, v) => acc + v.viewsCount, 0), [videos]);
  const bannerCls =
    BANNER_THEME_CLASSES[channel.bannerTheme] || BANNER_THEME_CLASSES['emerald-mashrabiya'];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pb-14">
      {/* Banner */}
      <div
        className={`mt-4 h-36 sm:h-48 md:h-56 rounded-2xl bg-gradient-to-l ${bannerCls} relative overflow-hidden flex items-end justify-between p-6`}
      >
        <img
          src="/assets/aistudio/image_fa32b506.png"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-50 pointer-events-none"
        />
        <div aria-hidden="true" className="zellige-frieze h-[12px] absolute top-0 inset-x-0 opacity-100 pointer-events-none" />
        <div aria-hidden="true" className="zellige-frieze h-[12px] absolute bottom-0 inset-x-0 opacity-100 pointer-events-none" />
        <div className="relative z-10 text-white/75 font-display text-sm tracking-wide">
          @{channel.handle}
        </div>
        {channel.watermarkUrl && (
          <img
            src={channel.watermarkUrl}
            alt="شعار القناة"
            className="w-14 h-14 object-contain opacity-70"
          />
        )}
      </div>

      {/* Header Info */}
      <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <ChannelAvatar
            name={channel.displayName}
            initials={channel.avatarInitials}
            color={channel.avatarColor}
            avatarUrl={channel.avatarUrl}
            size="xl"
          />
          <div className="min-w-0">
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-zinc-950 dark:text-white flex items-center gap-2">
              <span className="truncate">{channel.displayName}</span>
              {channel.verified && <CheckCircle2 className="w-5 h-5 text-red-600 shrink-0" />}
            </h1>
            <div className="mt-1 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 flex items-center gap-2 flex-wrap tabular-nums">
              <span dir="ltr">@{channel.handle}</span>
              <span aria-hidden="true">·</span>
              <span>{formatSubscribers(channel.subscribersCount)}</span>
              <span aria-hidden="true">·</span>
              <span>{videos.length} فيديو</span>
            </div>
            {channel.bio && (
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl line-clamp-2">
                {channel.bio}
              </p>
            )}
          </div>
        </div>

        {!isOwnChannel && (
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => onToggleSubscribe(channel.id)}
              className={`h-10 px-6 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
                isSubscribed
                  ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-300 dark:hover:bg-zinc-700'
                  : 'bg-red-700 hover:bg-red-600 text-white'
              }`}
            >
              {isSubscribed ? 'مشترك' : 'اشتراك'}
            </button>
            {isSubscribed && (
              <button
                type="button"
                onClick={() => onToggleBell(channel.id)}
                aria-label="إشعارات القناة"
                className="w-10 h-10 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 flex items-center justify-center"
              >
                {notificationsEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
              </button>
            )}
            {channel.allowMessages ? (
              <button
                type="button"
                onClick={() => onMessageChannel(channel)}
                className="h-10 px-4 rounded-full border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4 text-red-600 dark:text-red-400" />
                <span>مراسلة القناة</span>
              </button>
            ) : (
              <span className="text-xs text-zinc-500 inline-flex items-center gap-1.5 px-2 whitespace-nowrap">
                <Lock className="w-3.5 h-3.5" />
                الرسائل المباشرة مغلقة
              </span>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="mt-7 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
        <nav className="flex items-center gap-6">
          {(
            [
              ['videos', 'الفيديوهات'],
              ['shorts', 'شورتس'],
              ['about', 'حول القناة'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                tab === id
                  ? 'border-red-600 text-zinc-950 dark:text-white'
                  : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {tab === 'videos' && regularVideos.length > 1 && (
          <div className="flex items-center gap-1 pb-2">
            <button
              type="button"
              onClick={() => setSortBy('newest')}
              className={`px-3 py-1 rounded-md text-xs font-medium ${
                sortBy === 'newest'
                  ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-950 dark:text-white'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              الأحدث
            </button>
            <button
              type="button"
              onClick={() => setSortBy('popular')}
              className={`px-3 py-1 rounded-md text-xs font-medium ${
                sortBy === 'popular'
                  ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-950 dark:text-white'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              الأكثر مشاهدة
            </button>
          </div>
        )}
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {tab === 'videos' && (
          regularVideos.length === 0 ? (
            <p className="py-12 text-center text-sm text-zinc-500">لا توجد فيديوهات منشورة في هذه القناة بعد.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-8">
              {regularVideos.map((v) => (
                <VideoCard
                  key={v.id}
                  video={v}
                  isWatchLater={watchLaterIds.has(v.id)}
                  onOpen={onOpenVideo}
                  onOpenChannel={onOpenChannel}
                  onToggleWatchLater={onToggleWatchLater}
                  onOpenPlaylistModal={onOpenPlaylistModal}
                  onShare={onShare}
                />
              ))}
            </div>
          )
        )}

        {tab === 'shorts' && (
          shorts.length === 0 ? (
            <p className="py-12 text-center text-sm text-zinc-500">لا توجد مقاطع شورتس لهذه القناة بعد.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {shorts.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onOpenShort(s)}
                  className="group text-start"
                >
                  <div className="aspect-[9/16] rounded-xl overflow-hidden bg-zinc-200 dark:bg-zinc-900 relative">
                    {s.thumbnailUrl && (
                      <img
                        src={s.thumbnailUrl}
                        alt={s.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                    <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 to-transparent text-white">
                      <p className="text-xs font-semibold line-clamp-2">{s.title}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )
        )}

        {tab === 'about' && (
          <div className="max-w-2xl space-y-6">
            <div>
              <h2 className="font-display font-semibold text-base text-zinc-950 dark:text-white mb-2">
                وصف القناة
              </h2>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                {channel.bio || 'لم يضف صاحب القناة وصفاً بعد.'}
              </p>
            </div>
            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">إجمالي المشاهدات</div>
                <div className="mt-1 font-semibold tabular-nums">{totalViews.toLocaleString('en-US')}</div>
              </div>
              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">عدد الفيديوهات</div>
                <div className="mt-1 font-semibold tabular-nums">{videos.length}</div>
              </div>
              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">تاريخ الانضمام</div>
                <div className="mt-1 font-semibold">{formatRelativeArabicDate(channel.createdAtMs)}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
