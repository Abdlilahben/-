import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  Download,
  ListPlus,
  Lock,
  MessageSquare,
  Share2,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { Channel, CommentItem, Video } from '../types/arabtube';
import {
  formatCompactCount,
  formatSubscribers,
  parseChapters,
} from '../lib/format';
import { useI18n } from '../lib/i18n';
import { VideoPlayer } from './VideoPlayer';
import { ChannelAvatar } from './ChannelAvatar';
import { VideoCard } from './VideoCard';
import { CommentsSection } from './CommentsSection';

interface WatchViewProps {
  video: Video;
  channel: Channel | undefined;
  relatedVideos: Video[];
  endScreenVideo?: Video | null;
  comments: CommentItem[];
  reaction: 'like' | 'dislike' | null;
  isSubscribed: boolean;
  notificationsEnabled: boolean;
  isWatchLater: boolean;
  initialTime?: number;
  theaterMode: boolean;
  autoplayNext: boolean;
  showWatermark: boolean;
  defaultQuality: string;
  defaultSpeed: number;
  loopDefault: boolean;
  currentUserId: string | null;
  currentUserName: string;
  currentUserInitials: string;
  currentUserColor: string;
  likedCommentIds: Record<string, boolean>;
  watchLaterIds: Set<string>;
  onToggleTheater: () => void;
  onToggleAutoplay: () => void;
  onProgress: (seconds: number, duration: number) => void;
  onOpenVideo: (video: Video) => void;
  onOpenChannel: (channelId: string) => void;
  onMessageChannel: (channel: Channel) => void;
  onToggleReaction: (video: Video, value: 'like' | 'dislike') => void;
  onToggleSubscribe: (channelId: string) => void;
  onToggleBell: (channelId: string) => void;
  onToggleWatchLater: (video: Video) => void;
  onOpenPlaylistModal: (video: Video) => void;
  onShare: (video: Video) => void;
  onPostComment: (input: {
    text: string;
    memeId?: string;
    memeUrl?: string;
    parentCommentId?: string;
  }) => Promise<void>;
  onDeleteComment: (comment: CommentItem) => Promise<void>;
  onToggleCommentLike: (commentId: string) => void;
  onRequireAuth?: () => void;
}

export const WatchView: React.FC<WatchViewProps> = ({
  video,
  channel,
  relatedVideos,
  endScreenVideo = null,
  comments,
  reaction,
  isSubscribed,
  notificationsEnabled,
  isWatchLater,
  initialTime = 0,
  theaterMode,
  autoplayNext,
  showWatermark,
  defaultQuality,
  defaultSpeed,
  loopDefault,
  currentUserId,
  currentUserName,
  currentUserInitials,
  currentUserColor,
  likedCommentIds,
  watchLaterIds,
  onToggleTheater,
  onToggleAutoplay,
  onProgress,
  onOpenVideo,
  onOpenChannel,
  onMessageChannel,
  onToggleReaction,
  onToggleSubscribe,
  onToggleBell,
  onToggleWatchLater,
  onOpenPlaylistModal,
  onShare,
  onPostComment,
  onDeleteComment,
  onToggleCommentLike,
  onRequireAuth,
}) => {
  const { lang, trCat, fmtViews, fmtDate } = useI18n();
  const isEn = lang === 'en';
  const [descExpanded, setDescExpanded] = useState(false);
  const [seekToRequest, setSeekToRequest] = useState<{ seconds: number; nonce: number } | null>(null);
  const chapters = useMemo(() => parseChapters(video.description), [video.description]);

  const handleEnded = () => {
    if (autoplayNext && relatedVideos.length > 0) {
      onOpenVideo(relatedVideos[0]);
    }
  };

  const handleChapterJump = (seconds: number) => {
    setSeekToRequest({ seconds, nonce: Date.now() });
  };

  const displayedLikes = video.likesCount + (reaction === 'like' ? 1 : 0);
  const isOwnChannel = Boolean(currentUserId && channel && channel.ownerId === currentUserId);

  const detailsColumn = (
    <div className="min-w-0">
      <h1 className="font-display font-bold text-xl sm:text-2xl leading-snug text-zinc-950 dark:text-white text-balance">
        {video.title}
      </h1>

      {/* Channel + Actions Bar */}
      <div className="mt-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => onOpenChannel(video.channelId)}
            className="flex items-center gap-3 text-start group"
          >
            <ChannelAvatar
              name={channel?.displayName || video.channelName}
              initials={channel?.avatarInitials || video.channelAvatarInitials}
              color={channel?.avatarColor || video.channelAvatarColor}
              avatarUrl={channel?.avatarUrl || video.channelAvatarUrl}
              size="lg"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-semibold text-sm text-zinc-950 dark:text-white group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                <span className="truncate">{channel?.displayName || video.channelName}</span>
                {(channel?.verified || video.channelVerified) && (
                  <CheckCircle2 className="w-4 h-4 text-red-600 shrink-0" />
                )}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                {isEn
                  ? `${channel?.subscribersCount ?? 0} subscribers`
                  : formatSubscribers(channel?.subscribersCount ?? 0)}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1.5 ms-1">
            {!isOwnChannel && (
              <button
                type="button"
                onClick={() => onToggleSubscribe(video.channelId)}
                className={`h-9 px-5 rounded-full text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isSubscribed
                    ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-300 dark:hover:bg-zinc-700'
                    : 'bg-red-700 hover:bg-red-600 text-white'
                }`}
              >
                {isSubscribed ? (isEn ? 'Subscribed' : 'مشترك') : isEn ? 'Subscribe' : 'اشتراك'}
              </button>
            )}
            {isSubscribed && !isOwnChannel && (
              <button
                type="button"
                onClick={() => onToggleBell(video.channelId)}
                aria-label={
                  notificationsEnabled
                    ? isEn
                      ? 'Mute notifications'
                      : 'إيقاف الإشعارات'
                    : isEn
                    ? 'Enable notifications'
                    : 'تفعيل الإشعارات'
                }
                className="w-9 h-9 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-300 dark:hover:bg-zinc-700 flex items-center justify-center transition-colors shrink-0"
              >
                {notificationsEnabled ? (
                  <Bell className="w-4 h-4" />
                ) : (
                  <BellOff className="w-4 h-4 opacity-65" />
                )}
              </button>
            )}

            {channel && !isOwnChannel && (
              channel.allowMessages ? (
                <button
                  type="button"
                  onClick={() => onMessageChannel(channel)}
                  className="h-9 px-3.5 rounded-full border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                  <span>{isEn ? 'Message' : 'مراسلة القناة'}</span>
                </button>
              ) : (
                <span className="text-[11px] text-zinc-500 inline-flex items-center gap-1 px-2 whitespace-nowrap">
                  <Lock className="w-3 h-3" />
                  {isEn ? 'Messages closed' : 'الرسائل مغلقة'}
                </span>
              )
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 xl:pb-0">
          <div className="inline-flex items-center rounded-full bg-zinc-100 dark:bg-[#121715] overflow-hidden shrink-0">
            <button
              type="button"
              onClick={() => onToggleReaction(video, 'like')}
              className={`h-9 px-4 inline-flex items-center gap-2 text-sm font-medium transition-colors tabular-nums ${
                reaction === 'like'
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-zinc-800'
              }`}
            >
              <ThumbsUp className={`w-4 h-4 ${reaction === 'like' ? 'fill-current' : ''}`} />
              <span>{formatCompactCount(displayedLikes)}</span>
            </button>
            <div className="w-px h-5 bg-zinc-300 dark:bg-zinc-700" />
            <button
              type="button"
              aria-label="لم يعجبني"
              onClick={() => onToggleReaction(video, 'dislike')}
              className={`h-9 px-3.5 inline-flex items-center justify-center transition-colors ${
                reaction === 'dislike'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-zinc-800'
              }`}
            >
              <ThumbsDown className={`w-4 h-4 ${reaction === 'dislike' ? 'fill-current' : ''}`} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onShare(video)}
            className="h-9 px-4 rounded-full bg-zinc-100 dark:bg-[#121715] hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
              <Share2 className="w-4 h-4" />
            <span>{isEn ? 'Share' : 'مشاركة'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleWatchLater(video)}
            className={`h-9 px-4 rounded-full text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
              isWatchLater
                ? 'bg-red-600/15 text-red-700 dark:text-red-300'
                : 'bg-zinc-100 dark:bg-[#121715] hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{isWatchLater ? (isEn ? 'Saved' : 'محفوظ') : isEn ? 'Later' : 'لاحقاً'}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenPlaylistModal(video)}
            className="h-9 px-4 rounded-full bg-zinc-100 dark:bg-[#121715] hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <ListPlus className="w-4 h-4" />
            <span>{isEn ? 'Save' : 'حفظ'}</span>
          </button>

          {video.videoUrl && (
            <a
              href={video.videoUrl}
              download
              target="_blank"
              rel="noreferrer"
              className="h-9 px-4 rounded-full bg-zinc-100 dark:bg-[#121715] hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>{isEn ? 'Download' : 'تنزيل'}</span>
            </a>
          )}
        </div>
      </div>

      {/* Expandable Description & Chapters */}
      <div
        className="mt-5 p-4 rounded-2xl bg-zinc-100 dark:bg-[#101513] border border-zinc-200/70 dark:border-zinc-800/70 text-sm cursor-pointer"
        onClick={() => !descExpanded && setDescExpanded(true)}
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 tabular-nums mb-2 flex-wrap">
          <span>{fmtViews(video.viewsCount)}</span>
          <span aria-hidden="true">·</span>
          <span>{fmtDate(video.createdAtMs)}</span>
          <span aria-hidden="true">·</span>
          <span>{trCat(video.category)}</span>
          <span aria-hidden="true">·</span>
          <span className="text-zinc-500 dark:text-zinc-400 font-normal">
            {isEn ? 'Free viewing with no ads' : 'مشاهدة مجانية بدون إعلانات'}
          </span>
        </div>

        <p
          className={`text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed ${
            descExpanded ? '' : 'line-clamp-3'
          }`}
        >
          {video.description || (isEn ? 'No description added.' : 'لا يوجد وصف مضاف لهذا الفيديو.')}
        </p>

        {chapters.length > 0 && descExpanded && (
          <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <h3 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-2">
              {isEn ? 'Video chapters — click to jump' : 'فصول الفيديو — اضغط للانتقال مباشرة'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {chapters.map((ch) => (
                <button
                  key={`${ch.seconds}-${ch.title}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleChapterJump(ch.seconds);
                  }}
                  className="px-3 py-2 rounded-lg text-start hover:bg-zinc-200/70 dark:hover:bg-zinc-800 flex items-center gap-3 transition-colors"
                >
                  <span
                    dir="ltr"
                    className="font-mono text-xs text-red-700 dark:text-red-400 tabular-nums shrink-0"
                  >
                    {ch.timeLabel}
                  </span>
                  <span className="text-xs text-zinc-800 dark:text-zinc-200 truncate">
                    {ch.title}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {video.tags.length > 0 && descExpanded && (
          <div className="mt-3 text-xs text-zinc-500 dark:text-zinc-400 flex flex-wrap gap-x-2 gap-y-1">
            {video.tags.map((tag) => (
              <span key={tag}>#{tag}</span>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setDescExpanded((d) => !d);
          }}
          className="mt-2.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:underline"
        >
          {descExpanded ? (isEn ? 'Show less' : 'عرض أقل') : isEn ? 'Show more' : 'عرض المزيد'}
        </button>
      </div>

      {/* Comments with Memes */}
      <CommentsSection
        comments={comments}
        currentUserId={currentUserId}
        currentUserName={currentUserName}
        currentUserInitials={currentUserInitials}
        currentUserColor={currentUserColor}
        likedCommentIds={likedCommentIds}
        onPostComment={onPostComment}
        onDeleteComment={onDeleteComment}
        onToggleCommentLike={onToggleCommentLike}
        onRequireAuth={onRequireAuth}
      />
    </div>
  );

  const sidebarColumn = (
    <aside className="w-full lg:w-[370px] xl:w-[400px] shrink-0 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-base text-zinc-900 dark:text-zinc-100">
          {isEn ? 'Up Next' : 'التالية للمشاهدة'}
        </h2>
        <button
          type="button"
          onClick={onToggleAutoplay}
          className={`text-xs px-2.5 py-1 rounded-md transition-colors ${
            autoplayNext
              ? 'bg-red-600/15 text-red-700 dark:text-red-300 font-medium'
              : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
          }`}
        >
          {isEn
            ? `Autoplay: ${autoplayNext ? 'On' : 'Off'}`
            : `التشغيل التلقائي: ${autoplayNext ? 'مفعّل' : 'متوقف'}`}
        </button>
      </div>
      {relatedVideos.length === 0 ? (
        <p className="text-xs text-zinc-500 py-6 text-center rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800">
          {isEn ? 'No other videos yet.' : 'لا توجد فيديوهات أخرى بعد.'}
        </p>
      ) : (
        <div className="space-y-3">
          {relatedVideos.map((rv) => (
            <VideoCard
              key={rv.id}
              video={rv}
              layout="compact"
              isWatchLater={watchLaterIds.has(rv.id)}
              onOpen={onOpenVideo}
              onOpenChannel={onOpenChannel}
              onToggleWatchLater={onToggleWatchLater}
              onOpenPlaylistModal={onOpenPlaylistModal}
              onShare={onShare}
            />
          ))}
        </div>
      )}
    </aside>
  );

  const playerNode = (
    <VideoPlayer
      video={video}
      initialTime={initialTime}
      theaterMode={theaterMode}
      autoplayNext={autoplayNext}
      showWatermark={showWatermark}
      watermarkUrl={channel?.watermarkUrl || video.watermarkUrl}
      endScreenVideo={endScreenVideo}
      defaultQuality={defaultQuality}
      defaultSpeed={defaultSpeed}
      loopDefault={loopDefault}
      onToggleTheater={onToggleTheater}
      onToggleAutoplay={onToggleAutoplay}
      onOpenEndScreenVideo={onOpenVideo}
      onProgress={onProgress}
      onEnded={handleEnded}
      seekToRequest={seekToRequest}
    />
  );

  if (theaterMode) {
    return (
      <div className="w-full">
        <div className="w-full bg-black">
          <div className="max-w-[1600px] mx-auto">{playerNode}</div>
        </div>
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-8">
          <div className="flex-1 min-w-0">{detailsColumn}</div>
          {sidebarColumn}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-5 flex flex-col lg:flex-row gap-7">
      <div className="flex-1 min-w-0 space-y-4">
        {playerNode}
        {detailsColumn}
      </div>
      {sidebarColumn}
    </div>
  );
};
