export interface Channel {
  id: string;
  ownerId: string;
  displayName: string;
  handle: string;
  bio: string;
  avatarColor: string;
  avatarInitials: string;
  bannerTheme: string;
  avatarUrl?: string;
  watermarkUrl?: string;
  allowMessages: boolean;
  onboardingCompleted: boolean;
  interests: string[];
  subscribersCount: number;
  videosCount: number;
  verified?: boolean;
  createdAtMs: number;
}

export type VideoVisibility = 'public' | 'private' | 'draft' | 'scheduled';

export interface Video {
  id: string;
  ownerId: string;
  channelId: string;
  channelName: string;
  channelHandle: string;
  channelAvatarColor: string;
  channelAvatarInitials: string;
  channelAvatarUrl?: string;
  channelVerified?: boolean;
  title: string;
  description: string;
  category: string;
  videoUrl: string;
  thumbnailUrl: string;
  thumbnailVariant: string;
  watermarkUrl?: string;
  duration: string;
  durationSeconds: number;
  isShort: boolean;
  visibility: VideoVisibility;
  scheduledFor: string;
  endScreenVideoId: string;
  tags: string[];
  viewsCount: number;
  likesCount: number;
  dislikesCount: number;
  commentsCount: number;
  createdAtMs: number;
}

export interface CommentItem {
  id: string;
  videoId: string;
  ownerId: string;
  authorName: string;
  authorInitials: string;
  authorColor: string;
  text: string;
  memeId: string;
  memeUrl: string;
  parentCommentId: string;
  likesCount: number;
  createdAtMs: number;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  recipientChannelId: string;
  recipientName: string;
  recipientAvatarColor: string;
  recipientInitials: string;
  senderId: string;
  senderName: string;
  senderAvatarColor: string;
  senderInitials: string;
  lastMessageText: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface DirectMessage {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  createdAtMs: number;
}

export interface HistoryItem {
  userId: string;
  videoId: string;
  title: string;
  channelId: string;
  channelName: string;
  thumbnailUrl: string;
  thumbnailVariant: string;
  duration: string;
  isShort: boolean;
  progressSeconds: number;
  durationSeconds: number;
  watchedAtMs: number;
}

export interface SavedVideoItem {
  userId: string;
  videoId: string;
  title: string;
  channelId: string;
  channelName: string;
  thumbnailUrl: string;
  thumbnailVariant: string;
  duration: string;
  isShort: boolean;
  addedAtMs: number;
}

export interface VideoReaction {
  userId: string;
  videoId: string;
  reaction: 'like' | 'dislike';
  title: string;
  channelId: string;
  channelName: string;
  thumbnailUrl: string;
  thumbnailVariant: string;
  duration: string;
  isShort: boolean;
  updatedAtMs: number;
}

export interface SubscriptionItem {
  userId: string;
  channelId: string;
  channelName: string;
  channelHandle: string;
  avatarColor: string;
  avatarInitials: string;
  notificationsEnabled: boolean;
  subscribedAtMs: number;
}

export interface Playlist {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  visibility: 'private' | 'public';
  itemCount: number;
  coverThumbnailUrl: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PlaylistItem {
  userId: string;
  playlistId: string;
  videoId: string;
  title: string;
  channelId: string;
  channelName: string;
  thumbnailUrl: string;
  thumbnailVariant: string;
  duration: string;
  isShort: boolean;
  addedAtMs: number;
}

export type AppLanguage = 'ar' | 'en';
export type AccentTheme = 'red' | 'amber' | 'cobalt' | 'emerald';

export interface UserSettings {
  theme: 'dark' | 'light';
  language: AppLanguage;
  accent: AccentTheme;
  autoplayNext: boolean;
  defaultQuality: string;
  defaultSpeed: number;
  showWatermark: boolean;
  theaterDefault: boolean;
  loopDefault: boolean;
  notifyUploads: boolean;
  notifyReplies: boolean;
  notifyMessages: boolean;
}

export type AppView =
  | 'home'
  | 'shorts'
  | 'subscriptions'
  | 'library'
  | 'history'
  | 'playlists'
  | 'playlist-detail'
  | 'watch-later'
  | 'liked'
  | 'watch'
  | 'channel'
  | 'search'
  | 'studio'
  | 'messages';

export interface SearchFilters {
  type: 'all' | 'video' | 'short' | 'channel';
  sort: 'relevance' | 'newest' | 'views';
  duration: 'all' | 'short' | 'medium' | 'long';
}
