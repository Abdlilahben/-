import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  Channel,
  CommentItem,
  Conversation,
  DirectMessage,
  HistoryItem,
  Playlist,
  PlaylistItem,
  SavedVideoItem,
  SubscriptionItem,
  Video,
  VideoReaction,
  VideoVisibility,
} from '../types/arabtube';
import {
  BLUEPRINT_LIMITS,
  createSafeId,
  sanitizeHandle,
  sanitizeString,
  sanitizeTags,
} from './validation';
import { getInitials, pickAvatarColor } from './format';

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function mapChannelDoc(id: string, data: Record<string, unknown>): Channel {
  return {
    id,
    ownerId: String(data.ownerId || ''),
    displayName: String(data.displayName || 'قناة عربية'),
    handle: String(data.handle || 'creator'),
    bio: String(data.bio || ''),
    avatarColor: String(data.avatarColor || '#B91C1C'),
    avatarInitials: String(data.avatarInitials || 'ع'),
    bannerTheme: String(data.bannerTheme || 'emerald-mashrabiya'),
    avatarUrl: String(data.avatarUrl || ''),
    watermarkUrl: String(data.watermarkUrl || ''),
    allowMessages: data.allowMessages !== false,
    onboardingCompleted: Boolean(data.onboardingCompleted),
    interests: Array.isArray(data.interests) ? data.interests.map(String).slice(0, 15) : [],
    subscribersCount: Number(data.subscribersCount || 0),
    videosCount: Number(data.videosCount || 0),
    createdAtMs: toMs(data.createdAt),
  };
}

function mapVideoDoc(id: string, data: Record<string, unknown>): Video {
  const vis = String(data.visibility || 'public');
  const visibility: VideoVisibility =
    vis === 'private' || vis === 'draft' || vis === 'scheduled' ? vis : 'public';

  return {
    id,
    ownerId: String(data.ownerId || ''),
    channelId: String(data.channelId || ''),
    channelName: String(data.channelName || 'قناة'),
    channelHandle: String(data.channelHandle || ''),
    channelAvatarColor: pickAvatarColor(String(data.channelId || id)),
    channelAvatarInitials: getInitials(String(data.channelName || 'ع')),
    channelVerified: false,
    title: String(data.title || ''),
    description: String(data.description || ''),
    category: String(data.category || 'تعليم'),
    videoUrl: String(data.videoUrl || ''),
    thumbnailUrl: String(data.thumbnailUrl || ''),
    thumbnailVariant: String(data.thumbnailVariant || 'emerald'),
    watermarkUrl: String(data.watermarkUrl || ''),
    duration: String(data.duration || '0:00'),
    durationSeconds: Number(data.durationSeconds || 0),
    isShort: Boolean(data.isShort),
    visibility,
    scheduledFor: String(data.scheduledFor || ''),
    endScreenVideoId: String(data.endScreenVideoId || ''),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    viewsCount: Number(data.viewsCount || 0),
    likesCount: Number(data.likesCount || 0),
    dislikesCount: Number(data.dislikesCount || 0),
    commentsCount: Number(data.commentsCount || 0),
    createdAtMs: toMs(data.createdAt),
  };
}

export async function ensureUserAccountAndChannel(user: User): Promise<Channel> {
  const uid = user.uid;
  const email = sanitizeString(user.email || 'user@arabtube.local', BLUEPRINT_LIMITS.emailMaxLength);

  try {
    await setDoc(
      doc(db, 'users', uid),
      {
        ownerId: uid,
        email,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  const chRef = doc(db, 'channels', uid);
  const existing = await getDoc(chRef);
  if (existing.exists()) {
    return mapChannelDoc(existing.id, existing.data() as Record<string, unknown>);
  }

  const displayName = sanitizeString(
    user.displayName || 'منشئ محتوى عربي',
    BLUEPRINT_LIMITS.channelNameMax
  );
  const handleBase = user.email ? user.email.split('@')[0] : uid.slice(0, 8);
  const handle = sanitizeHandle(handleBase);
  const avatarInitials = getInitials(displayName);
  const avatarColor = pickAvatarColor(uid);
  const avatarUrl =
    user.photoURL && user.photoURL.startsWith('http') && user.photoURL.length <= 600
      ? user.photoURL
      : '';

  try {
    await setDoc(chRef, {
      ownerId: uid,
      displayName,
      handle,
      bio: '',
      avatarColor,
      avatarInitials,
      bannerTheme: 'emerald-mashrabiya',
      avatarUrl,
      watermarkUrl: '',
      allowMessages: true,
      onboardingCompleted: false,
      interests: [],
      subscribersCount: 0,
      videosCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `channels/${uid}`);
  }

  return {
    id: uid,
    ownerId: uid,
    displayName,
    handle,
    bio: '',
    avatarColor,
    avatarInitials,
    bannerTheme: 'emerald-mashrabiya',
    avatarUrl,
    watermarkUrl: '',
    allowMessages: true,
    onboardingCompleted: false,
    interests: [],
    subscribersCount: 0,
    videosCount: 0,
    createdAtMs: Date.now(),
  };
}

export async function updateMyChannel(
  uid: string,
  payload: {
    displayName?: string;
    handle?: string;
    bio?: string;
    bannerTheme?: string;
    avatarUrl?: string;
    watermarkUrl?: string;
    allowMessages?: boolean;
    onboardingCompleted?: boolean;
    interests?: string[];
  }
) {
  const path = `channels/${uid}`;
  const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };

  if (payload.displayName !== undefined) {
    const cleanName = sanitizeString(payload.displayName, BLUEPRINT_LIMITS.channelNameMax);
    updates.displayName = cleanName.length >= 2 ? cleanName : 'قناتي';
    updates.avatarInitials = getInitials(cleanName);
  }
  if (payload.handle !== undefined) updates.handle = sanitizeHandle(payload.handle);
  if (payload.bio !== undefined) updates.bio = sanitizeString(payload.bio, BLUEPRINT_LIMITS.bioMax);
  if (payload.bannerTheme !== undefined) {
    updates.bannerTheme = sanitizeString(payload.bannerTheme, 40);
  }
  if (payload.avatarUrl !== undefined) {
    updates.avatarUrl = sanitizeString(payload.avatarUrl, BLUEPRINT_LIMITS.avatarUrlMax);
  }
  if (payload.watermarkUrl !== undefined) {
    updates.watermarkUrl = sanitizeString(payload.watermarkUrl, BLUEPRINT_LIMITS.avatarUrlMax);
  }
  if (payload.allowMessages !== undefined) updates.allowMessages = Boolean(payload.allowMessages);
  if (payload.onboardingCompleted !== undefined) {
    updates.onboardingCompleted = Boolean(payload.onboardingCompleted);
  }
  if (payload.interests !== undefined) {
    updates.interests = payload.interests.map((i) => sanitizeString(i, 40)).filter(Boolean).slice(0, 15);
  }

  try {
    await updateDoc(doc(db, 'channels', uid), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchPublicChannels(): Promise<Channel[]> {
  const path = 'channels';
  try {
    const snap = await getDocs(query(collection(db, path), where('subscribersCount', '>=', 0), limit(50)));
    return snap.docs.map((d) => mapChannelDoc(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicVideos(): Promise<Video[]> {
  const path = 'videos';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('visibility', '==', 'public'), limit(80))
    );
    return snap.docs
      .map((d) => mapVideoDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyVideos(uid: string): Promise<Video[]> {
  const path = 'videos';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('ownerId', '==', uid), limit(80))
    );
    return snap.docs
      .map((d) => mapVideoDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function publishVideoToFirestore(
  user: User,
  channel: Channel,
  input: {
    title: string;
    description: string;
    category: string;
    videoUrl: string;
    thumbnailUrl: string;
    thumbnailVariant: string;
    duration: string;
    durationSeconds: number;
    isShort: boolean;
    visibility: VideoVisibility;
    scheduledFor: string;
    endScreenVideoId: string;
    tagsRaw: string;
  }
): Promise<Video> {
  const videoId = createSafeId('vid');
  const cleanTitle = sanitizeString(input.title, BLUEPRINT_LIMITS.videoTitleMax);
  const cleanDesc = sanitizeString(input.description, BLUEPRINT_LIMITS.descriptionMax);
  const cleanCategory = sanitizeString(input.category || 'تعليم', BLUEPRINT_LIMITS.categoryMax);
  const cleanVideoUrl = sanitizeString(input.videoUrl, BLUEPRINT_LIMITS.urlMax);
  const cleanThumbUrl = sanitizeString(input.thumbnailUrl, BLUEPRINT_LIMITS.urlMax);
  const cleanWatermarkUrl = sanitizeString(channel.watermarkUrl || '', BLUEPRINT_LIMITS.avatarUrlMax);
  const cleanDuration = sanitizeString(input.duration || '0:01', BLUEPRINT_LIMITS.durationMax);
  const cleanTags = sanitizeTags(input.tagsRaw);
  const durationSeconds = Math.max(
    0,
    Math.min(BLUEPRINT_LIMITS.maxDurationSeconds, Math.floor(input.durationSeconds || 1))
  );
  const cleanScheduledFor =
    input.visibility === 'scheduled' ? sanitizeString(input.scheduledFor, 64) : '';
  const cleanEndScreenId = sanitizeString(input.endScreenVideoId || '', 128);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'videos', videoId), {
      ownerId: user.uid,
      channelId: channel.id,
      channelName: sanitizeString(channel.displayName, BLUEPRINT_LIMITS.channelNameMax),
      channelHandle: sanitizeHandle(channel.handle),
      title: cleanTitle,
      description: cleanDesc,
      category: cleanCategory,
      videoUrl: cleanVideoUrl,
      thumbnailUrl: cleanThumbUrl,
      thumbnailVariant: sanitizeString(input.thumbnailVariant || 'emerald', 40),
      watermarkUrl: cleanWatermarkUrl,
      duration: cleanDuration,
      durationSeconds,
      isShort: Boolean(input.isShort),
      visibility: input.visibility,
      scheduledFor: cleanScheduledFor,
      endScreenVideoId: cleanEndScreenId,
      tags: cleanTags,
      viewsCount: 0,
      likesCount: 0,
      dislikesCount: 0,
      commentsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'channels', channel.id), {
      videosCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `videos/${videoId}`);
  }

  return {
    id: videoId,
    ownerId: user.uid,
    channelId: channel.id,
    channelName: channel.displayName,
    channelHandle: channel.handle,
    channelAvatarColor: channel.avatarColor,
    channelAvatarInitials: channel.avatarInitials,
    channelAvatarUrl: channel.avatarUrl,
    title: cleanTitle,
    description: cleanDesc,
    category: cleanCategory,
    videoUrl: cleanVideoUrl,
    thumbnailUrl: cleanThumbUrl,
    thumbnailVariant: input.thumbnailVariant || 'emerald',
    watermarkUrl: cleanWatermarkUrl,
    duration: cleanDuration,
    durationSeconds,
    isShort: input.isShort,
    visibility: input.visibility,
    scheduledFor: cleanScheduledFor,
    endScreenVideoId: cleanEndScreenId,
    tags: cleanTags,
    viewsCount: 0,
    likesCount: 0,
    dislikesCount: 0,
    commentsCount: 0,
    createdAtMs: Date.now(),
  };
}

export async function updateVideoInFirestore(
  videoId: string,
  updates: {
    title: string;
    description: string;
    category: string;
    tagsRaw: string;
    thumbnailUrl: string;
    thumbnailVariant: string;
    visibility: VideoVisibility;
    scheduledFor: string;
    endScreenVideoId: string;
  }
) {
  const path = `videos/${videoId}`;
  try {
    await updateDoc(doc(db, 'videos', videoId), {
      title: sanitizeString(updates.title, BLUEPRINT_LIMITS.videoTitleMax),
      description: sanitizeString(updates.description, BLUEPRINT_LIMITS.descriptionMax),
      category: sanitizeString(updates.category, BLUEPRINT_LIMITS.categoryMax),
      tags: sanitizeTags(updates.tagsRaw),
      thumbnailUrl: sanitizeString(updates.thumbnailUrl, BLUEPRINT_LIMITS.urlMax),
      thumbnailVariant: sanitizeString(updates.thumbnailVariant || 'emerald', 40),
      visibility: updates.visibility,
      scheduledFor: updates.visibility === 'scheduled' ? sanitizeString(updates.scheduledFor, 64) : '',
      endScreenVideoId: sanitizeString(updates.endScreenVideoId || '', 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVideoFromFirestore(videoId: string, channelId: string) {
  const path = `videos/${videoId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'videos', videoId));
    batch.update(doc(db, 'channels', channelId), {
      videosCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function incrementVideoViews(videoId: string) {
  try {
    await updateDoc(doc(db, 'videos', videoId), {
      viewsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking
  }
}

export async function incrementVideoViewsOnce(uid: string, videoId: string): Promise<boolean> {
  try {
    const histRef = doc(db, 'users', uid, 'history', videoId);
    const histSnap = await getDoc(histRef);
    if (histSnap.exists()) {
      return false;
    }
    await updateDoc(doc(db, 'videos', videoId), {
      viewsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function fetchVideoComments(videoId: string): Promise<CommentItem[]> {
  const path = `videos/${videoId}/comments`;
  try {
    const snap = await getDocs(
      query(collection(db, 'videos', videoId, 'comments'), where('videoId', '==', videoId), limit(60))
    );
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          videoId: data.videoId,
          ownerId: data.ownerId,
          authorName: data.authorName,
          authorInitials: data.authorInitials || 'ع',
          authorColor: data.authorColor || '#B91C1C',
          text: data.text || '',
          memeId: data.memeId || '',
          memeUrl: data.memeUrl || '',
          parentCommentId: data.parentCommentId || '',
          likesCount: Number(data.likesCount || 0),
          createdAtMs: toMs(data.createdAt),
        } as CommentItem;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function postCommentToFirestore(
  user: User,
  channel: Channel | null,
  videoId: string,
  input: { text: string; memeId?: string; memeUrl?: string; parentCommentId?: string }
): Promise<CommentItem> {
  const commentId = createSafeId('cmt');
  const authorName = sanitizeString(channel?.displayName || user.displayName || 'مشاهد عربي', 80);
  const authorInitials = getInitials(authorName);
  const authorColor = channel?.avatarColor || pickAvatarColor(user.uid);
  const cleanText = sanitizeString(input.text || '', BLUEPRINT_LIMITS.commentMax);
  const cleanMemeId = sanitizeString(input.memeId || '', 40);
  const cleanMemeUrl = sanitizeString(input.memeUrl || '', BLUEPRINT_LIMITS.avatarUrlMax);
  const parentCommentId = (input.parentCommentId || '').slice(0, 128);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'videos', videoId, 'comments', commentId), {
      videoId,
      ownerId: user.uid,
      authorName,
      authorInitials,
      authorColor,
      text: cleanText,
      memeId: cleanMemeId,
      memeUrl: cleanMemeUrl,
      parentCommentId,
      likesCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'videos', videoId), {
      commentsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `videos/${videoId}/comments/${commentId}`);
  }

  return {
    id: commentId,
    videoId,
    ownerId: user.uid,
    authorName,
    authorInitials,
    authorColor,
    text: cleanText,
    memeId: cleanMemeId,
    memeUrl: cleanMemeUrl,
    parentCommentId,
    likesCount: 0,
    createdAtMs: Date.now(),
  };
}

export async function deleteCommentFromFirestore(videoId: string, commentId: string) {
  const path = `videos/${videoId}/comments/${commentId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'videos', videoId, 'comments', commentId));
    batch.update(doc(db, 'videos', videoId), {
      commentsCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Direct Messaging (Respects recipient channel allowMessages setting)
export function getConversationId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('_').slice(0, 120);
}

export async function fetchMyConversations(uid: string): Promise<Conversation[]> {
  const path = 'conversations';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('participantIds', 'array-contains', uid), limit(40))
    );
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          participantIds: Array.isArray(data.participantIds) ? data.participantIds : [],
          recipientChannelId: String(data.recipientChannelId || ''),
          recipientName: String(data.recipientName || ''),
          recipientAvatarColor: String(data.recipientAvatarColor || '#B91C1C'),
          recipientInitials: String(data.recipientInitials || 'ع'),
          senderId: String(data.senderId || ''),
          senderName: String(data.senderName || ''),
          senderAvatarColor: String(data.senderAvatarColor || '#D97706'),
          senderInitials: String(data.senderInitials || 'م'),
          lastMessageText: String(data.lastMessageText || ''),
          createdAtMs: toMs(data.createdAt),
          updatedAtMs: toMs(data.updatedAt),
        } as Conversation;
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchConversationMessages(convId: string): Promise<DirectMessage[]> {
  const path = `conversations/${convId}/messages`;
  try {
    const snap = await getDocs(query(collection(db, 'conversations', convId, 'messages'), limit(100)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          conversationId: String(data.conversationId || convId),
          senderId: String(data.senderId || ''),
          text: String(data.text || ''),
          createdAtMs: toMs(data.createdAt),
        };
      })
      .sort((a, b) => a.createdAtMs - b.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function sendDirectMessage(
  user: User,
  myChannel: Channel,
  recipientChannel: Channel,
  text: string
): Promise<{ conversationId: string; message: DirectMessage }> {
  const cleanText = sanitizeString(text, 1500);
  const convId = getConversationId(user.uid, recipientChannel.ownerId);
  const convRef = doc(db, 'conversations', convId);
  const msgId = createSafeId('msg');

  try {
    const existingConv = await getDoc(convRef);
    const batch = writeBatch(db);
    if (!existingConv.exists()) {
      batch.set(convRef, {
        participantIds: [user.uid, recipientChannel.ownerId].sort(),
        recipientChannelId: recipientChannel.id,
        recipientName: sanitizeString(recipientChannel.displayName, 80),
        recipientAvatarColor: recipientChannel.avatarColor || '#B91C1C',
        recipientInitials: recipientChannel.avatarInitials || 'ع',
        senderId: user.uid,
        senderName: sanitizeString(myChannel.displayName || user.displayName || 'مستخدم', 80),
        senderAvatarColor: myChannel.avatarColor || '#D97706',
        senderInitials: myChannel.avatarInitials || 'م',
        lastMessageText: cleanText.slice(0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(convRef, {
        lastMessageText: cleanText.slice(0, 500),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'conversations', convId, 'messages', msgId), {
      conversationId: convId,
      senderId: user.uid,
      text: cleanText,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `conversations/${convId}/messages/${msgId}`);
  }

  return {
    conversationId: convId,
    message: {
      id: msgId,
      conversationId: convId,
      senderId: user.uid,
      text: cleanText,
      createdAtMs: Date.now(),
    },
  };
}

export async function loadUserPersonalData(uid: string) {
  try {
    const [historySnap, watchLaterSnap, likesSnap, subsSnap, playlistsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'history'), where('userId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'users', uid, 'watchLater'), where('userId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'users', uid, 'likes'), where('userId', '==', uid), limit(80))),
      getDocs(query(collection(db, 'users', uid, 'subscriptions'), where('userId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'users', uid, 'playlists'), where('ownerId', '==', uid), limit(30))),
    ]);

    const history: HistoryItem[] = historySnap.docs
      .map((d) => {
        const data = d.data();
        return {
          userId: data.userId,
          videoId: data.videoId,
          title: data.title,
          channelId: data.channelId,
          channelName: data.channelName,
          thumbnailUrl: data.thumbnailUrl || '',
          thumbnailVariant: data.thumbnailVariant || 'emerald',
          duration: data.duration || '0:00',
          isShort: Boolean(data.isShort),
          progressSeconds: Number(data.progressSeconds || 0),
          durationSeconds: Number(data.durationSeconds || 0),
          watchedAtMs: toMs(data.watchedAt),
        };
      })
      .sort((a, b) => b.watchedAtMs - a.watchedAtMs);

    const watchLater: SavedVideoItem[] = watchLaterSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          userId: data.userId,
          videoId: data.videoId,
          title: data.title,
          channelId: data.channelId,
          channelName: data.channelName,
          thumbnailUrl: data.thumbnailUrl || '',
          thumbnailVariant: data.thumbnailVariant || 'emerald',
          duration: data.duration || '0:00',
          isShort: Boolean(data.isShort),
          addedAtMs: toMs(data.addedAt),
        };
      })
      .sort((a, b) => b.addedAtMs - a.addedAtMs);

    const reactions: Record<string, VideoReaction> = {};
    for (const d of likesSnap.docs) {
      const data = d.data();
      reactions[data.videoId] = {
        userId: data.userId,
        videoId: data.videoId,
        reaction: data.reaction === 'dislike' ? 'dislike' : 'like',
        title: data.title,
        channelId: data.channelId,
        channelName: data.channelName,
        thumbnailUrl: data.thumbnailUrl || '',
        thumbnailVariant: data.thumbnailVariant || 'emerald',
        duration: data.duration || '0:00',
        isShort: Boolean(data.isShort),
        updatedAtMs: toMs(data.updatedAt),
      };
    }

    const subscriptions: SubscriptionItem[] = subsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          userId: data.userId,
          channelId: data.channelId,
          channelName: data.channelName,
          channelHandle: data.channelHandle || '',
          avatarColor: data.avatarColor || '#B91C1C',
          avatarInitials: data.avatarInitials || 'ع',
          notificationsEnabled: Boolean(data.notificationsEnabled),
          subscribedAtMs: toMs(data.subscribedAt),
        };
      })
      .sort((a, b) => b.subscribedAtMs - a.subscribedAtMs);

    const playlists: Playlist[] = playlistsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: data.ownerId,
          title: data.title,
          description: data.description || '',
          visibility: (data.visibility === 'public' ? 'public' : 'private') as 'public' | 'private',
          itemCount: Number(data.itemCount || 0),
          coverThumbnailUrl: data.coverThumbnailUrl || '',
          createdAtMs: toMs(data.createdAt),
          updatedAtMs: toMs(data.updatedAt),
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);

    return { history, watchLater, reactions, subscriptions, playlists };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}`);
  }
}

export async function recordWatchHistoryRemote(
  uid: string,
  video: Video,
  progressSeconds: number
) {
  const path = `users/${uid}/history/${video.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'history', video.id), {
      userId: uid,
      videoId: video.id,
      title: sanitizeString(video.title, BLUEPRINT_LIMITS.videoTitleMax),
      channelId: video.channelId,
      channelName: sanitizeString(video.channelName, BLUEPRINT_LIMITS.channelNameMax),
      thumbnailUrl: sanitizeString(video.thumbnailUrl, BLUEPRINT_LIMITS.urlMax),
      thumbnailVariant: video.thumbnailVariant || 'emerald',
      duration: video.duration,
      isShort: Boolean(video.isShort),
      progressSeconds: Math.max(0, Math.min(86400, Math.floor(progressSeconds))),
      durationSeconds: Math.max(0, Math.min(86400, Math.floor(video.durationSeconds || 0))),
      watchedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearHistoryRemote(uid: string, videoIds: string[]) {
  if (videoIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const vid of videoIds.slice(0, 100)) {
      batch.delete(doc(db, 'users', uid, 'history', vid));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/history`);
  }
}

export async function setWatchLaterRemote(uid: string, video: Video, save: boolean) {
  const path = `users/${uid}/watchLater/${video.id}`;
  try {
    if (save) {
      await setDoc(doc(db, 'users', uid, 'watchLater', video.id), {
        userId: uid,
        videoId: video.id,
        title: sanitizeString(video.title, BLUEPRINT_LIMITS.videoTitleMax),
        channelId: video.channelId,
        channelName: sanitizeString(video.channelName, BLUEPRINT_LIMITS.channelNameMax),
        thumbnailUrl: sanitizeString(video.thumbnailUrl, BLUEPRINT_LIMITS.urlMax),
        thumbnailVariant: video.thumbnailVariant || 'emerald',
        duration: video.duration,
        isShort: Boolean(video.isShort),
        addedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'users', uid, 'watchLater', video.id));
    }
  } catch (error) {
    handleFirestoreError(error, save ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

export async function setReactionRemote(
  uid: string,
  video: Video,
  nextReaction: 'like' | 'dislike' | null,
  prevReaction: 'like' | 'dislike' | null
) {
  const path = `users/${uid}/likes/${video.id}`;
  try {
    if (!nextReaction) {
      await deleteDoc(doc(db, 'users', uid, 'likes', video.id));
    } else {
      await setDoc(doc(db, 'users', uid, 'likes', video.id), {
        userId: uid,
        videoId: video.id,
        reaction: nextReaction,
        title: sanitizeString(video.title, BLUEPRINT_LIMITS.videoTitleMax),
        channelId: video.channelId,
        channelName: sanitizeString(video.channelName, BLUEPRINT_LIMITS.channelNameMax),
        thumbnailUrl: sanitizeString(video.thumbnailUrl, BLUEPRINT_LIMITS.urlMax),
        thumbnailVariant: video.thumbnailVariant || 'emerald',
        duration: video.duration,
        isShort: Boolean(video.isShort),
        updatedAt: serverTimestamp(),
      });
    }

    let likeDelta = 0;
    let dislikeDelta = 0;
    if (prevReaction === 'like') likeDelta -= 1;
    if (prevReaction === 'dislike') dislikeDelta -= 1;
    if (nextReaction === 'like') likeDelta += 1;
    if (nextReaction === 'dislike') dislikeDelta += 1;
    if (likeDelta !== 0 || dislikeDelta !== 0) {
      await updateDoc(doc(db, 'videos', video.id), {
        likesCount: increment(likeDelta),
        dislikesCount: increment(dislikeDelta),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function setSubscriptionRemote(
  uid: string,
  channel: Channel,
  subscribe: boolean,
  notificationsEnabled = true
) {
  const path = `users/${uid}/subscriptions/${channel.id}`;
  try {
    if (subscribe) {
      await setDoc(doc(db, 'users', uid, 'subscriptions', channel.id), {
        userId: uid,
        channelId: channel.id,
        channelName: sanitizeString(channel.displayName, BLUEPRINT_LIMITS.channelNameMax),
        channelHandle: sanitizeString(channel.handle, BLUEPRINT_LIMITS.handleMax),
        avatarColor: channel.avatarColor || '#B91C1C',
        avatarInitials: channel.avatarInitials || 'ع',
        notificationsEnabled,
        subscribedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'users', uid, 'subscriptions', channel.id));
    }

    await updateDoc(doc(db, 'channels', channel.id), {
      subscribersCount: increment(subscribe ? 1 : -1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleSubscriptionBellRemote(
  uid: string,
  channelId: string,
  enabled: boolean
) {
  const path = `users/${uid}/subscriptions/${channelId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'subscriptions', channelId), {
      notificationsEnabled: enabled,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createPlaylistRemote(
  uid: string,
  title: string,
  description: string,
  visibility: 'private' | 'public'
): Promise<Playlist> {
  const playlistId = createSafeId('pl');
  const cleanTitle = sanitizeString(title, BLUEPRINT_LIMITS.playlistTitleMax);
  const cleanDesc = sanitizeString(description, BLUEPRINT_LIMITS.playlistDescriptionMax);

  try {
    await setDoc(doc(db, 'users', uid, 'playlists', playlistId), {
      ownerId: uid,
      title: cleanTitle,
      description: cleanDesc,
      visibility,
      itemCount: 0,
      coverThumbnailUrl: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/playlists/${playlistId}`);
  }

  return {
    id: playlistId,
    ownerId: uid,
    title: cleanTitle,
    description: cleanDesc,
    visibility,
    itemCount: 0,
    coverThumbnailUrl: '',
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
}

export async function deletePlaylistRemote(uid: string, playlistId: string) {
  const path = `users/${uid}/playlists/${playlistId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'playlists', playlistId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPlaylistItemsRemote(
  uid: string,
  playlistId: string
): Promise<PlaylistItem[]> {
  const path = `users/${uid}/playlists/${playlistId}/items`;
  try {
    const snap = await getDocs(
      query(
        collection(db, 'users', uid, 'playlists', playlistId, 'items'),
        where('userId', '==', uid),
        limit(100)
      )
    );
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          userId: data.userId,
          playlistId: data.playlistId,
          videoId: data.videoId,
          title: data.title,
          channelId: data.channelId,
          channelName: data.channelName,
          thumbnailUrl: data.thumbnailUrl || '',
          thumbnailVariant: data.thumbnailVariant || 'emerald',
          duration: data.duration || '0:00',
          isShort: Boolean(data.isShort),
          addedAtMs: toMs(data.addedAt),
        };
      })
      .sort((a, b) => b.addedAtMs - a.addedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function togglePlaylistItemRemote(
  uid: string,
  playlist: Playlist,
  video: Video,
  add: boolean
) {
  const path = `users/${uid}/playlists/${playlist.id}/items/${video.id}`;
  try {
    const batch = writeBatch(db);
    if (add) {
      batch.set(doc(db, 'users', uid, 'playlists', playlist.id, 'items', video.id), {
        userId: uid,
        playlistId: playlist.id,
        videoId: video.id,
        title: sanitizeString(video.title, BLUEPRINT_LIMITS.videoTitleMax),
        channelId: video.channelId,
        channelName: sanitizeString(video.channelName, BLUEPRINT_LIMITS.channelNameMax),
        thumbnailUrl: sanitizeString(video.thumbnailUrl, BLUEPRINT_LIMITS.urlMax),
        thumbnailVariant: video.thumbnailVariant || 'emerald',
        duration: video.duration,
        isShort: Boolean(video.isShort),
        addedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', uid, 'playlists', playlist.id), {
        itemCount: increment(1),
        coverThumbnailUrl: playlist.coverThumbnailUrl || video.thumbnailUrl || '',
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.delete(doc(db, 'users', uid, 'playlists', playlist.id, 'items', video.id));
      batch.update(doc(db, 'users', uid, 'playlists', playlist.id), {
        itemCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
