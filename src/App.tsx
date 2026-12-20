import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Clock,
  Flame,
  History,
  ListPlus,
  ListVideo,
  Play,
  Plus,
  ThumbsUp,
  Trash2,
  Upload,
  Users,
  Video as VideoIcon,
  X,
} from 'lucide-react';
import {
  auth,
  isQuotaError,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  clearHistoryRemote,
  createPlaylistRemote,
  deleteCommentFromFirestore,
  deletePlaylistRemote,
  deleteVideoFromFirestore,
  ensureUserAccountAndChannel,
  fetchConversationMessages,
  fetchMyConversations,
  fetchMyVideos,
  fetchPlaylistItemsRemote,
  fetchPublicChannels,
  fetchPublicVideos,
  fetchVideoComments,
  getConversationId,
  incrementVideoViewsOnce,
  loadUserPersonalData,
  postCommentToFirestore,
  publishVideoToFirestore,
  recordWatchHistoryRemote,
  sendDirectMessage,
  setReactionRemote,
  setSubscriptionRemote,
  setWatchLaterRemote,
  togglePlaylistItemRemote,
  toggleSubscriptionBellRemote,
  updateMyChannel,
  updateVideoInFirestore,
} from './lib/store';
import {
  AppView,
  Channel,
  CommentItem,
  Conversation,
  DirectMessage,
  HistoryItem,
  Playlist,
  PlaylistItem,
  SavedVideoItem,
  SearchFilters,
  SubscriptionItem,
  UserSettings,
  Video,
} from './types/arabtube';
import { ARABIC_CATEGORIES } from './data/constants';
import { createSafeId } from './lib/validation';
import { formatSubscribers, getInitials } from './lib/format';
import { I18nProvider, translateCategory } from './lib/i18n';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { VideoCard } from './components/VideoCard';
import { WatchView } from './components/WatchView';
import { ShortsView } from './components/ShortsView';
import { ChannelView } from './components/ChannelView';
import { StudioView } from './components/StudioView';
import { MessagesView } from './components/MessagesView';
import { ChannelAvatar } from './components/ChannelAvatar';
import { WelcomeAuthScreen } from './components/WelcomeAuthScreen';
import { OnboardingModal } from './components/OnboardingModal';
import { SettingsModal } from './components/SettingsModal';
import {
  PlaylistModal,
  ShareModal,
  ShortcutsModal,
  UploadModal,
  UploadSubmitPayload,
} from './components/Modals';

const LOCAL_KEYS = {
  settings: 'arabtube_settings',
  recentSearches: 'arabtube_recent_searches',
  guestHistory: 'arabtube_guest_history',
  guestWatchLater: 'arabtube_guest_watch_later',
  guestReactions: 'arabtube_guest_reactions',
  guestSubs: 'arabtube_guest_subs',
  guestPlaylists: 'arabtube_guest_playlists',
  guestPlaylistItems: 'arabtube_guest_playlist_items',
  likedComments: 'arabtube_liked_comments',
};

const SESSION_GUEST_KEY = 'arabtube_guest_mode';

const DEFAULT_SETTINGS: UserSettings = {
  theme: 'dark',
  language: 'ar',
  accent: 'red',
  autoplayNext: true,
  defaultQuality: '1080p HD',
  defaultSpeed: 1,
  showWatermark: true,
  theaterDefault: false,
  loopDefault: false,
  notifyUploads: true,
  notifyReplies: true,
  notifyMessages: true,
};

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal(key: string, val: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  const [settings, setSettings] = useState<UserSettings>(() => {
    const saved = readLocal<Partial<UserSettings>>(LOCAL_KEYS.settings, {});
    const merged: UserSettings = { ...DEFAULT_SETTINGS, ...saved };
    if (merged.accent === 'emerald') merged.accent = 'red';
    return merged;
  });

  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [guestMode, setGuestMode] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_GUEST_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [user, setUser] = useState<User | null>(null);
  const [myChannel, setMyChannel] = useState<Channel | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [view, setView] = useState<AppView>('home');
  const [activeCategory, setActiveCategory] = useState<string>('الكل');
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [activeShortId, setActiveShortId] = useState<string | undefined>(undefined);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [miniPlayerVideoId, setMiniPlayerVideoId] = useState<string | null>(null);

  const [theaterMode, setTheaterMode] = useState(settings.theaterDefault);
  const [autoplayNext, setAutoplayNext] = useState(settings.autoplayNext);

  const [searchQuery, setSearchQuery] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    readLocal<string[]>(LOCAL_KEYS.recentSearches, [])
  );
  const [searchFilters, setSearchFilters] = useState<SearchFilters>({
    type: 'all',
    sort: 'relevance',
    duration: 'all',
  });

  // Real Firestore data ONLY (zero fake/catalog videos or channels)
  const [publicChannels, setPublicChannels] = useState<Channel[]>([]);
  const [publicVideos, setPublicVideos] = useState<Video[]>([]);
  const [myUploadedVideos, setMyUploadedVideos] = useState<Video[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);

  // User collections
  const [history, setHistory] = useState<HistoryItem[]>(() =>
    readLocal<HistoryItem[]>(LOCAL_KEYS.guestHistory, [])
  );
  const [watchLater, setWatchLater] = useState<SavedVideoItem[]>(() =>
    readLocal<SavedVideoItem[]>(LOCAL_KEYS.guestWatchLater, [])
  );
  const [reactions, setReactions] = useState<Record<string, 'like' | 'dislike'>>(() =>
    readLocal<Record<string, 'like' | 'dislike'>>(LOCAL_KEYS.guestReactions, {})
  );
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>(() =>
    readLocal<SubscriptionItem[]>(LOCAL_KEYS.guestSubs, [])
  );
  const [playlists, setPlaylists] = useState<Playlist[]>(() =>
    readLocal<Playlist[]>(LOCAL_KEYS.guestPlaylists, [])
  );
  const [playlistItemsMap, setPlaylistItemsMap] = useState<Record<string, PlaylistItem[]>>(() =>
    readLocal<Record<string, PlaylistItem[]>>(LOCAL_KEYS.guestPlaylistItems, {})
  );
  const [commentsMap, setCommentsMap] = useState<Record<string, CommentItem[]>>({});
  const [likedCommentIds, setLikedCommentIds] = useState<Record<string, boolean>>(() =>
    readLocal<Record<string, boolean>>(LOCAL_KEYS.likedComments, {})
  );

  // Direct Messaging state
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [activeMessages, setActiveMessages] = useState<DirectMessage[]>([]);
  const [pendingRecipientChannel, setPendingRecipientChannel] = useState<Channel | null>(null);

  // Modals & Toast
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState<Video | null>(null);
  const [playlistModalVideo, setPlaylistModalVideo] = useState<Video | null>(null);
  const [shareModalVideo, setShareModalVideo] = useState<Video | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [newPlaylistTitle, setNewPlaylistTitle] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const countedViewsRef = useRef<Set<string>>(new Set());

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  }, []);

  // Sync theme, language, direction & accent preferences
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    const normalizedAccent = settings.accent === 'emerald' ? 'red' : settings.accent;
    root.setAttribute('lang', settings.language);
    root.setAttribute('dir', settings.language === 'en' ? 'ltr' : 'rtl');
    root.dataset.accent = normalizedAccent;
    writeLocal(LOCAL_KEYS.settings, { ...settings, accent: normalizedAccent });
  }, [settings]);

  // Boot Firestore connectivity check + load public real videos/channels + watch auth
  useEffect(() => {
    testConnection();

    (async () => {
      try {
        const [chs, vids] = await Promise.all([
          fetchPublicChannels(),
          fetchPublicVideos(),
        ]);
        setPublicChannels(chs);
        setPublicVideos(vids);
      } catch (err) {
        if (isQuotaError(err)) {
          showToast('تم الوصول إلى الحد اليومي لقاعدة البيانات مؤقتاً.');
        }
      } finally {
        setLoadingFeed(false);
      }
    })();

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setGuestMode(false);
        try {
          sessionStorage.removeItem(SESSION_GUEST_KEY);
        } catch {
          // ignore
        }
        try {
          const [ch, personal, mine, convs] = await Promise.all([
            ensureUserAccountAndChannel(nextUser),
            loadUserPersonalData(nextUser.uid),
            fetchMyVideos(nextUser.uid),
            fetchMyConversations(nextUser.uid),
          ]);
          setMyChannel(ch);
          setMyUploadedVideos(mine);
          setConversations(convs);
          setPublicChannels((prev) => {
            const exists = prev.some((c) => c.id === ch.id);
            return exists ? prev.map((c) => (c.id === ch.id ? ch : c)) : [ch, ...prev];
          });
          setHistory(personal.history);
          setWatchLater(personal.watchLater);
          const nextReactions: Record<string, 'like' | 'dislike'> = {};
          Object.values(personal.reactions).forEach((r) => {
            nextReactions[r.videoId] = r.reaction;
          });
          setReactions(nextReactions);
          setSubscriptions(personal.subscriptions);
          setPlaylists(personal.playlists);
        } catch (err) {
          if (isQuotaError(err)) {
            showToast('تم الوصول إلى الحد اليومي لقراءة البيانات مؤقتاً.');
          }
        }
      } else {
        setMyChannel(null);
        setMyUploadedVideos([]);
        setConversations([]);
        setActiveConversationId(null);
        setActiveMessages([]);
        setPendingRecipientChannel(null);
        setHistory(readLocal<HistoryItem[]>(LOCAL_KEYS.guestHistory, []));
        setWatchLater(readLocal<SavedVideoItem[]>(LOCAL_KEYS.guestWatchLater, []));
        setReactions(readLocal<Record<string, 'like' | 'dislike'>>(LOCAL_KEYS.guestReactions, {}));
        setSubscriptions(readLocal<SubscriptionItem[]>(LOCAL_KEYS.guestSubs, []));
        setPlaylists(readLocal<Playlist[]>(LOCAL_KEYS.guestPlaylists, []));
        setPlaylistItemsMap(
          readLocal<Record<string, PlaylistItem[]>>(LOCAL_KEYS.guestPlaylistItems, {})
        );
      }
    });

    return unsubscribe;
  }, [showToast]);

  // Combined real channels
  const allChannels = useMemo(() => {
    const map = new Map<string, Channel>();
    for (const c of publicChannels) map.set(c.id, c);
    if (myChannel) map.set(myChannel.id, myChannel);
    return Array.from(map.values());
  }, [publicChannels, myChannel]);

  // Public videos visible to everyone (home, search, shorts, other channels)
  const visiblePublicVideos = useMemo(
    () =>
      [...publicVideos]
        .filter((v) => v.visibility === 'public')
        .sort((a, b) => b.createdAtMs - a.createdAtMs),
    [publicVideos]
  );

  // Merged videos so owner can also watch/manage their own private/draft/scheduled uploads
  const accessibleVideos = useMemo(() => {
    const map = new Map<string, Video>();
    for (const v of visiblePublicVideos) map.set(v.id, v);
    for (const v of myUploadedVideos) map.set(v.id, v);
    return Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [visiblePublicVideos, myUploadedVideos]);

  const regularPublicVideos = useMemo(
    () => visiblePublicVideos.filter((v) => !v.isShort),
    [visiblePublicVideos]
  );
  const shortsVideos = useMemo(
    () => visiblePublicVideos.filter((v) => v.isShort),
    [visiblePublicVideos]
  );

  const channelById = useMemo(() => {
    const map = new Map<string, Channel>();
    allChannels.forEach((c) => map.set(c.id, c));
    return map;
  }, [allChannels]);

  const videoById = useMemo(() => {
    const map = new Map<string, Video>();
    accessibleVideos.forEach((v) => map.set(v.id, v));
    return map;
  }, [accessibleVideos]);

  const watchLaterIds = useMemo(() => new Set(watchLater.map((w) => w.videoId)), [watchLater]);
  const subscribedIds = useMemo(
    () => new Set(subscriptions.map((s) => s.channelId)),
    [subscriptions]
  );

  const historyProgressMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const h of history) {
      if (h.durationSeconds > 0) {
        map[h.videoId] = Math.min(100, (h.progressSeconds / h.durationSeconds) * 100);
      }
    }
    return map;
  }, [history]);

  // Global '?' shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '?') setShortcutsOpen((o) => !o);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Deep link hash support (#watch=videoId)
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#watch=')) {
      const id = hash.replace('#watch=', '').trim();
      if (id && videoById.has(id)) {
        setActiveVideoId(id);
        setView('watch');
      }
    }
  }, [videoById]);

  // Load comments when watching a real video
  useEffect(() => {
    if (!activeVideoId || view !== 'watch') return;
    fetchVideoComments(activeVideoId)
      .then((list) => {
        setCommentsMap((prev) => ({ ...prev, [activeVideoId]: list }));
      })
      .catch(() => {});
  }, [activeVideoId, view]);

  // Load messages when selecting a conversation
  useEffect(() => {
    if (!activeConversationId || view !== 'messages' || !user) return;
    fetchConversationMessages(activeConversationId)
      .then((list) => setActiveMessages(list))
      .catch(() => {});
  }, [activeConversationId, view, user]);

  // Load playlist items when opening a playlist
  useEffect(() => {
    if (view !== 'playlist-detail' || !activePlaylistId || !user) return;
    fetchPlaylistItemsRemote(user.uid, activePlaylistId)
      .then((items) => {
        setPlaylistItemsMap((prev) => ({ ...prev, [activePlaylistId]: items }));
      })
      .catch(() => {});
  }, [view, activePlaylistId, user]);

  // Navigation helpers
  const navigateTo = useCallback(
    (nextView: AppView) => {
      if (view === 'watch' && nextView !== 'watch' && activeVideoId) {
        setMiniPlayerVideoId(activeVideoId);
      }
      if (nextView === 'watch') {
        setMiniPlayerVideoId(null);
      }
      setView(nextView);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [view, activeVideoId]
  );

  const openVideo = useCallback(
    (video: Video) => {
      if (video.isShort) {
        setActiveShortId(video.id);
        navigateTo('shorts');
        return;
      }
      setActiveVideoId(video.id);
      setMiniPlayerVideoId(null);
      window.location.hash = `watch=${video.id}`;
      setView('watch');
      window.scrollTo({ top: 0, behavior: 'smooth' });

      const existingHist = history.find((h) => h.videoId === video.id);
      const preservedProgress = existingHist?.progressSeconds || 0;

      const entry: HistoryItem = {
        userId: user?.uid || 'guest',
        videoId: video.id,
        title: video.title,
        channelId: video.channelId,
        channelName: video.channelName,
        thumbnailUrl: video.thumbnailUrl,
        thumbnailVariant: video.thumbnailVariant,
        duration: video.duration,
        isShort: video.isShort,
        progressSeconds: preservedProgress,
        durationSeconds: video.durationSeconds,
        watchedAtMs: Date.now(),
      };
      setHistory((prev) => {
        const next = [entry, ...prev.filter((h) => h.videoId !== video.id)].slice(0, 60);
        if (!user) writeLocal(LOCAL_KEYS.guestHistory, next);
        return next;
      });

      if (user) {
        const storageKey = `maghribtube_counted_views_${user.uid}`;
        const localCounted = new Set<string>(readLocal<string[]>(storageKey, []));
        const alreadyCountedLocally =
          Boolean(existingHist) ||
          countedViewsRef.current.has(`${user.uid}:${video.id}`) ||
          localCounted.has(video.id);

        if (!alreadyCountedLocally) {
          countedViewsRef.current.add(`${user.uid}:${video.id}`);
          localCounted.add(video.id);
          writeLocal(storageKey, Array.from(localCounted).slice(-500));

          incrementVideoViewsOnce(user.uid, video.id)
            .then((incremented) => {
              if (incremented) {
                setPublicVideos((prev) =>
                  prev.map((v) =>
                    v.id === video.id ? { ...v, viewsCount: v.viewsCount + 1 } : v
                  )
                );
                setMyUploadedVideos((prev) =>
                  prev.map((v) =>
                    v.id === video.id ? { ...v, viewsCount: v.viewsCount + 1 } : v
                  )
                );
              }
            })
            .finally(() => {
              recordWatchHistoryRemote(user.uid, video, preservedProgress).catch(() => {});
            });
        } else {
          recordWatchHistoryRemote(user.uid, video, preservedProgress).catch(() => {});
        }
      }
    },
    [user, history, navigateTo]
  );

  const handleVideoProgress = useCallback(
    (video: Video, seconds: number, duration: number) => {
      setHistory((prev) => {
        const next = prev.map((h) =>
          h.videoId === video.id
            ? { ...h, progressSeconds: seconds, durationSeconds: duration || h.durationSeconds }
            : h
        );
        if (!user) writeLocal(LOCAL_KEYS.guestHistory, next);
        return next;
      });
      if (user) {
        recordWatchHistoryRemote(user.uid, video, seconds).catch(() => {});
      }
    },
    [user]
  );

  const openChannel = useCallback(
    (channelId: string) => {
      setActiveChannelId(channelId);
      navigateTo('channel');
    },
    [navigateTo]
  );

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
      showToast('تم تسجيل الدخول إلى مغربتيوب بنجاح');
    } catch {
      showToast('لم يكتمل تسجيل الدخول. حاول مرة أخرى.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleContinueAsGuest = () => {
    setGuestMode(true);
    try {
      sessionStorage.setItem(SESSION_GUEST_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setGuestMode(false);
    try {
      sessionStorage.removeItem(SESSION_GUEST_KEY);
    } catch {
      // ignore
    }
    setView('home');
    showToast('تم تسجيل الخروج');
  };

  const handleSearchSubmit = (q: string) => {
    const clean = q.trim();
    setSubmittedSearch(clean);
    if (clean) {
      const next = [clean, ...recentSearches.filter((s) => s !== clean)].slice(0, 8);
      setRecentSearches(next);
      writeLocal(LOCAL_KEYS.recentSearches, next);
    }
    navigateTo('search');
  };

  const handleToggleWatchLater = async (video: Video) => {
    const currentlySaved = watchLaterIds.has(video.id);
    const save = !currentlySaved;

    if (save) {
      const item: SavedVideoItem = {
        userId: user?.uid || 'guest',
        videoId: video.id,
        title: video.title,
        channelId: video.channelId,
        channelName: video.channelName,
        thumbnailUrl: video.thumbnailUrl,
        thumbnailVariant: video.thumbnailVariant,
        duration: video.duration,
        isShort: video.isShort,
        addedAtMs: Date.now(),
      };
      setWatchLater((prev) => {
        const next = [item, ...prev.filter((w) => w.videoId !== video.id)];
        if (!user) writeLocal(LOCAL_KEYS.guestWatchLater, next);
        return next;
      });
      showToast('تم حفظ الفيديو في قائمة مشاهدة لاحقاً');
    } else {
      setWatchLater((prev) => {
        const next = prev.filter((w) => w.videoId !== video.id);
        if (!user) writeLocal(LOCAL_KEYS.guestWatchLater, next);
        return next;
      });
      showToast('تمت الإزالة من مشاهدة لاحقاً');
    }

    if (user) {
      setWatchLaterRemote(user.uid, video, save).catch(() => {});
    }
  };

  const handleToggleReaction = async (video: Video, value: 'like' | 'dislike') => {
    const prevReaction = reactions[video.id] || null;
    const nextReaction = prevReaction === value ? null : value;

    setReactions((prev) => {
      const copy = { ...prev };
      if (nextReaction) copy[video.id] = nextReaction;
      else delete copy[video.id];
      if (!user) writeLocal(LOCAL_KEYS.guestReactions, copy);
      return copy;
    });

    if (user) {
      setReactionRemote(user.uid, video, nextReaction, prevReaction).catch(() => {});
    }
    if (nextReaction === 'like') showToast('تمت إضافة الفيديو إلى أعجبتني');
  };

  const handleToggleSubscribe = async (channelId: string) => {
    const ch = channelById.get(channelId);
    if (!ch) return;
    const isSub = subscribedIds.has(channelId);
    const subscribe = !isSub;

    if (subscribe) {
      const subItem: SubscriptionItem = {
        userId: user?.uid || 'guest',
        channelId: ch.id,
        channelName: ch.displayName,
        channelHandle: ch.handle,
        avatarColor: ch.avatarColor,
        avatarInitials: ch.avatarInitials,
        notificationsEnabled: true,
        subscribedAtMs: Date.now(),
      };
      setSubscriptions((prev) => {
        const next = [subItem, ...prev.filter((s) => s.channelId !== ch.id)];
        if (!user) writeLocal(LOCAL_KEYS.guestSubs, next);
        return next;
      });
      showToast(`تم الاشتراك في قناة ${ch.displayName}`);
    } else {
      setSubscriptions((prev) => {
        const next = prev.filter((s) => s.channelId !== ch.id);
        if (!user) writeLocal(LOCAL_KEYS.guestSubs, next);
        return next;
      });
      showToast(`تم إلغاء الاشتراك من ${ch.displayName}`);
    }

    if (user) {
      setSubscriptionRemote(user.uid, ch, subscribe).catch(() => {});
    }
  };

  const handleToggleBell = async (channelId: string) => {
    const existing = subscriptions.find((s) => s.channelId === channelId);
    if (!existing) return;
    const nextVal = !existing.notificationsEnabled;
    setSubscriptions((prev) => {
      const next = prev.map((s) =>
        s.channelId === channelId ? { ...s, notificationsEnabled: nextVal } : s
      );
      if (!user) writeLocal(LOCAL_KEYS.guestSubs, next);
      return next;
    });
    if (user) {
      toggleSubscriptionBellRemote(user.uid, channelId, nextVal).catch(() => {});
    }
    showToast(nextVal ? 'تم تفعيل إشعارات القناة' : 'تم إيقاف إشعارات القناة');
  };

  const handleCreatePlaylist = async (
    title: string,
    visibility: 'private' | 'public' = 'private'
  ): Promise<Playlist | null> => {
    const clean = title.trim();
    if (!clean) return null;
    if (user) {
      const created = await createPlaylistRemote(user.uid, clean, '', visibility);
      setPlaylists((prev) => [created, ...prev]);
      showToast(`تم إنشاء قائمة "${clean}"`);
      return created;
    }
    const localPl: Playlist = {
      id: createSafeId('pl'),
      ownerId: 'guest',
      title: clean,
      description: '',
      visibility,
      itemCount: 0,
      coverThumbnailUrl: '',
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
    setPlaylists((prev) => {
      const next = [localPl, ...prev];
      writeLocal(LOCAL_KEYS.guestPlaylists, next);
      return next;
    });
    showToast(`تم إنشاء قائمة "${clean}"`);
    return localPl;
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    setPlaylists((prev) => {
      const next = prev.filter((p) => p.id !== playlistId);
      if (!user) writeLocal(LOCAL_KEYS.guestPlaylists, next);
      return next;
    });
    if (activePlaylistId === playlistId) navigateTo('playlists');
    if (user) {
      deletePlaylistRemote(user.uid, playlistId).catch(() => {});
    }
    showToast('تم حذف قائمة التشغيل');
  };

  const handleToggleVideoInPlaylist = async (playlist: Playlist, video: Video) => {
    const currentItems = playlistItemsMap[playlist.id] || [];
    const exists = currentItems.some((item) => item.videoId === video.id);
    const add = !exists;

    let nextItems: PlaylistItem[];
    if (add) {
      const newItem: PlaylistItem = {
        userId: user?.uid || 'guest',
        playlistId: playlist.id,
        videoId: video.id,
        title: video.title,
        channelId: video.channelId,
        channelName: video.channelName,
        thumbnailUrl: video.thumbnailUrl,
        thumbnailVariant: video.thumbnailVariant,
        duration: video.duration,
        isShort: video.isShort,
        addedAtMs: Date.now(),
      };
      nextItems = [newItem, ...currentItems];
      showToast(`أُضيف الفيديو إلى "${playlist.title}"`);
    } else {
      nextItems = currentItems.filter((item) => item.videoId !== video.id);
      showToast(`أُزيل الفيديو من "${playlist.title}"`);
    }

    setPlaylistItemsMap((prev) => {
      const next = { ...prev, [playlist.id]: nextItems };
      if (!user) writeLocal(LOCAL_KEYS.guestPlaylistItems, next);
      return next;
    });
    setPlaylists((prev) => {
      const next = prev.map((p) =>
        p.id === playlist.id
          ? {
              ...p,
              itemCount: Math.max(0, nextItems.length),
              coverThumbnailUrl: p.coverThumbnailUrl || video.thumbnailUrl || '',
            }
          : p
      );
      if (!user) writeLocal(LOCAL_KEYS.guestPlaylists, next);
      return next;
    });

    if (user) {
      togglePlaylistItemRemote(user.uid, playlist, video, add).catch(() => {});
    }
  };

  const playlistMembershipMap = useMemo(() => {
    const map: Record<string, Set<string>> = {};
    for (const [plId, items] of Object.entries(playlistItemsMap)) {
      map[plId] = new Set(items.map((i) => i.videoId));
    }
    return map;
  }, [playlistItemsMap]);

  const handleOpenUpload = () => {
    if (!user) {
      showToast('سجّل دخولك أولاً لرفع فيديو من جهازك');
      handleSignIn();
      return;
    }
    setEditingVideo(null);
    setUploadOpen(true);
  };

  const handleUploadSubmit = async (data: UploadSubmitPayload) => {
    if (!user || !myChannel) {
      throw new Error('Auth required');
    }

    if (editingVideo) {
      await updateVideoInFirestore(editingVideo.id, {
        title: data.title,
        description: data.description,
        category: data.category,
        tagsRaw: data.tagsRaw,
        thumbnailUrl: data.thumbnailUrl,
        thumbnailVariant: data.thumbnailVariant,
        visibility: data.visibility,
        scheduledFor: data.scheduledFor,
        endScreenVideoId: data.endScreenVideoId,
      });

      const applyEdit = (v: Video): Video =>
        v.id === editingVideo.id
          ? {
              ...v,
              title: data.title,
              description: data.description,
              category: data.category,
              thumbnailUrl: data.thumbnailUrl,
              thumbnailVariant: data.thumbnailVariant,
              visibility: data.visibility,
              scheduledFor: data.scheduledFor,
              endScreenVideoId: data.endScreenVideoId,
            }
          : v;

      setMyUploadedVideos((prev) => prev.map(applyEdit));
      setPublicVideos((prev) => {
        const exists = prev.some((v) => v.id === editingVideo.id);
        if (data.visibility === 'public') {
          if (exists) return prev.map(applyEdit);
          return [applyEdit(editingVideo), ...prev];
        }
        return prev.filter((v) => v.id !== editingVideo.id);
      });
      showToast('تم تحديث تفاصيل الفيديو بنجاح');
      return;
    }

    const created = await publishVideoToFirestore(user, myChannel, data);
    setMyUploadedVideos((prev) => [created, ...prev]);
    if (created.visibility === 'public') {
      setPublicVideos((prev) => [created, ...prev]);
    }
    setMyChannel((prev) => (prev ? { ...prev, videosCount: prev.videosCount + 1 } : prev));

    showToast(
      created.visibility === 'public'
        ? 'تم نشر الفيديو على مغربتيوب بنجاح'
        : created.visibility === 'scheduled'
        ? 'تم جدولة الفيديو للنشر'
        : created.visibility === 'draft'
        ? 'تم حفظ الفيديو كمسودة'
        : 'تم رفع الفيديو كفيديو خاص'
    );

    if (created.visibility === 'public') {
      if (created.isShort) {
        setActiveShortId(created.id);
        navigateTo('shorts');
      } else {
        openVideo(created);
      }
    } else {
      navigateTo('studio');
    }
  };

  const handleDeleteVideo = async (video: Video) => {
    if (!user) return;
    await deleteVideoFromFirestore(video.id, video.channelId);
    setPublicVideos((prev) => prev.filter((v) => v.id !== video.id));
    setMyUploadedVideos((prev) => prev.filter((v) => v.id !== video.id));
    setMyChannel((prev) =>
      prev ? { ...prev, videosCount: Math.max(0, prev.videosCount - 1) } : prev
    );
    showToast('تم حذف الفيديو');
  };

  const handleUpdateChannel = async (data: {
    displayName: string;
    handle: string;
    bio: string;
    bannerTheme: string;
    avatarUrl: string;
    watermarkUrl: string;
    allowMessages: boolean;
  }) => {
    if (!user || !myChannel) return;
    await updateMyChannel(user.uid, data);
    const updated: Channel = {
      ...myChannel,
      ...data,
      avatarInitials: getInitials(data.displayName),
    };
    setMyChannel(updated);
    setPublicChannels((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    showToast('تم تحديث بيانات القناة');
  };

  const handleCompleteOnboarding = async (updates: {
    displayName: string;
    handle: string;
    bio: string;
    avatarUrl: string;
    watermarkUrl: string;
    bannerTheme: string;
    allowMessages: boolean;
    interests: string[];
  }) => {
    if (!user || !myChannel) return;
    await updateMyChannel(user.uid, {
      ...updates,
      onboardingCompleted: true,
    });
    const updated: Channel = {
      ...myChannel,
      ...updates,
      onboardingCompleted: true,
      avatarInitials: getInitials(updates.displayName),
    };
    setMyChannel(updated);
    setPublicChannels((prev) => {
      const exists = prev.some((c) => c.id === updated.id);
      return exists ? prev.map((c) => (c.id === updated.id ? updated : c)) : [updated, ...prev];
    });
    showToast('تم تجهيز قناتك واهتماماتك بنجاح');
  };

  const handleSaveChannelPrivacy = async (updates: {
    allowMessages: boolean;
    interests: string[];
  }) => {
    if (!user || !myChannel) return;
    await updateMyChannel(user.uid, updates);
    const updated: Channel = {
      ...myChannel,
      allowMessages: updates.allowMessages,
      interests: updates.interests,
    };
    setMyChannel(updated);
    setPublicChannels((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    showToast('تم حفظ الإعدادات');
  };

  const handleSettingsChange = (next: UserSettings) => {
    setSettings(next);
    setAutoplayNext(next.autoplayNext);
    setTheaterMode(next.theaterDefault);
  };

  const handlePostComment = async (
    video: Video,
    input: { text: string; memeId?: string; memeUrl?: string; parentCommentId?: string }
  ) => {
    if (!user) {
      showToast('سجّل دخولك أولاً لإضافة تعليق أو ميمز');
      handleSignIn();
      return;
    }
    const created = await postCommentToFirestore(user, myChannel, video.id, input);
    setCommentsMap((prev) => ({
      ...prev,
      [video.id]: [created, ...(prev[video.id] || [])],
    }));
    showToast('تم نشر تعليقك');
  };

  const handleDeleteComment = async (video: Video, comment: CommentItem) => {
    if (!user) return;
    await deleteCommentFromFirestore(video.id, comment.id);
    setCommentsMap((prev) => ({
      ...prev,
      [video.id]: (prev[video.id] || []).filter((c) => c.id !== comment.id),
    }));
    showToast('تم حذف التعليق');
  };

  const handleToggleCommentLike = (commentId: string) => {
    setLikedCommentIds((prev) => {
      const next = { ...prev, [commentId]: !prev[commentId] };
      writeLocal(LOCAL_KEYS.likedComments, next);
      return next;
    });
  };

  const handleMessageChannel = (channel: Channel) => {
    if (!user || !myChannel) {
      showToast('سجّل دخولك أولاً لمراسلة أصحاب القنوات');
      handleSignIn();
      return;
    }
    if (!channel.allowMessages) {
      showToast('صاحب هذه القناة أغلق الرسائل المباشرة');
      return;
    }
    const convId = getConversationId(user.uid, channel.ownerId);
    const existing = conversations.find((c) => c.id === convId);
    if (existing) {
      setPendingRecipientChannel(null);
      setActiveConversationId(existing.id);
    } else {
      setActiveConversationId(null);
      setPendingRecipientChannel(channel);
      setActiveMessages([]);
    }
    navigateTo('messages');
  };

  const handleSendMessage = async (recipientChannel: Channel | null, text: string) => {
    if (!user || !myChannel) {
      throw new Error('يجب تسجيل الدخول لإرسال الرسائل.');
    }
    let targetChannel = recipientChannel;
    if (!targetChannel && activeConversationId) {
      const conv = conversations.find((c) => c.id === activeConversationId);
      if (conv) {
        const otherId = conv.participantIds.find((id) => id !== user.uid) || conv.recipientChannelId;
        targetChannel = channelById.get(otherId) || {
          id: otherId,
          ownerId: otherId,
          displayName: conv.senderId === user.uid ? conv.recipientName : conv.senderName,
          handle: 'creator',
          bio: '',
          avatarColor:
            conv.senderId === user.uid ? conv.recipientAvatarColor : conv.senderAvatarColor,
          avatarInitials:
            conv.senderId === user.uid ? conv.recipientInitials : conv.senderInitials,
          bannerTheme: 'emerald-mashrabiya',
          allowMessages: true,
          onboardingCompleted: true,
          interests: [],
          subscribersCount: 0,
          videosCount: 0,
          createdAtMs: Date.now(),
        };
      }
    }
    if (!targetChannel) {
      throw new Error('يرجى اختيار قناة أو محادثة أولاً.');
    }

    const res = await sendDirectMessage(user, myChannel, targetChannel, text);
    setActiveMessages((prev) => [...prev, res.message]);
    setPendingRecipientChannel(null);
    setActiveConversationId(res.conversationId);
    setConversations((prev) => {
      const exists = prev.some((c) => c.id === res.conversationId);
      if (exists) {
        return prev
          .map((c) =>
            c.id === res.conversationId
              ? { ...c, lastMessageText: text, updatedAtMs: Date.now() }
              : c
          )
          .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      }
      const newConv: Conversation = {
        id: res.conversationId,
        participantIds: [user.uid, targetChannel!.ownerId].sort(),
        recipientChannelId: targetChannel!.id,
        recipientName: targetChannel!.displayName,
        recipientAvatarColor: targetChannel!.avatarColor,
        recipientInitials: targetChannel!.avatarInitials,
        senderId: user.uid,
        senderName: myChannel.displayName,
        senderAvatarColor: myChannel.avatarColor,
        senderInitials: myChannel.avatarInitials,
        lastMessageText: text,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
      return [newConv, ...prev];
    });
  };

  const handleClearHistory = async () => {
    const ids = history.map((h) => h.videoId);
    setHistory([]);
    if (!user) writeLocal(LOCAL_KEYS.guestHistory, []);
    else clearHistoryRemote(user.uid, ids).catch(() => {});
    showToast('تم مسح سجل المشاهدة');
  };

  // Personalized Home feed (prioritize interests selected during onboarding/settings)
  const homeVideos = useMemo(() => {
    const filtered =
      activeCategory === 'الكل'
        ? regularPublicVideos
        : regularPublicVideos.filter((v) => v.category === activeCategory);

    if (activeCategory === 'الكل' && myChannel && myChannel.interests.length > 0) {
      const interestSet = new Set(myChannel.interests);
      return [...filtered].sort((a, b) => {
        const aMatch = interestSet.has(a.category) ? 1 : 0;
        const bMatch = interestSet.has(b.category) ? 1 : 0;
        if (aMatch !== bMatch) return bMatch - aMatch;
        return b.createdAtMs - a.createdAtMs;
      });
    }
    return filtered;
  }, [regularPublicVideos, activeCategory, myChannel]);

  // Search results (real public videos & channels only)
  const searchResults = useMemo(() => {
    const q = submittedSearch.trim().toLowerCase();
    const matchedChannels = allChannels.filter(
      (c) =>
        !q ||
        c.displayName.toLowerCase().includes(q) ||
        c.handle.toLowerCase().includes(q) ||
        c.bio.toLowerCase().includes(q)
    );

    let vids = visiblePublicVideos.filter((v) => {
      if (searchFilters.type === 'video' && v.isShort) return false;
      if (searchFilters.type === 'short' && !v.isShort) return false;
      if (searchFilters.type === 'channel') return false;
      if (searchFilters.duration === 'short' && v.durationSeconds >= 240) return false;
      if (
        searchFilters.duration === 'medium' &&
        (v.durationSeconds < 240 || v.durationSeconds > 1200)
      )
        return false;
      if (searchFilters.duration === 'long' && v.durationSeconds <= 1200) return false;
      if (!q) return true;
      return `${v.title} ${v.description} ${v.channelName} ${v.category} ${v.tags.join(' ')}`
        .toLowerCase()
        .includes(q);
    });

    if (searchFilters.sort === 'newest') {
      vids = [...vids].sort((a, b) => b.createdAtMs - a.createdAtMs);
    } else if (searchFilters.sort === 'views') {
      vids = [...vids].sort((a, b) => b.viewsCount - a.viewsCount);
    }

    return {
      channels:
        searchFilters.type === 'video' || searchFilters.type === 'short' ? [] : matchedChannels,
      videos: vids,
    };
  }, [submittedSearch, visiblePublicVideos, allChannels, searchFilters]);

  // Welcome Auth Gate (before entering the platform)
  const isEn = settings.language === 'en';

  if (!authReady) {
    return (
      <I18nProvider language={settings.language}>
        <div className="min-h-screen bg-[#FAF8F4] dark:bg-[#090C0B] arabesque-pattern flex items-center justify-center">
          <div className="text-sm text-zinc-500 animate-pulse">
            {isEn ? 'Loading MaghribTube...' : 'جارٍ تجهيز مغربتيوب...'}
          </div>
        </div>
      </I18nProvider>
    );
  }

  if (!user && !guestMode) {
    return (
      <I18nProvider language={settings.language}>
        <WelcomeAuthScreen
          onSignIn={handleSignIn}
          onContinueAsGuest={handleContinueAsGuest}
          loading={signingIn}
        />
      </I18nProvider>
    );
  }

  const activeVideo = activeVideoId ? videoById.get(activeVideoId) || null : null;
  const miniPlayerVideo = miniPlayerVideoId ? videoById.get(miniPlayerVideoId) || null : null;
  const activeChannel = activeChannelId ? channelById.get(activeChannelId) || null : null;
  const activePlaylist = activePlaylistId
    ? playlists.find((p) => p.id === activePlaylistId) || null
    : null;
  const endScreenVideo =
    activeVideo && activeVideo.endScreenVideoId
      ? videoById.get(activeVideo.endScreenVideoId) || null
      : null;

  const renderFeedSection = () => {
    const firstBatch = homeVideos.slice(0, 4);
    const secondBatch = homeVideos.slice(4);
    return (
      <div className="px-4 sm:px-6 pb-16">
        {/* Category Filter Tabs */}
        <div className="sticky top-16 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-[#FAF8F4]/95 dark:bg-[#090C0B]/95 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800/70 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {ARABIC_CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-red-700 text-white'
                    : 'bg-zinc-200/70 text-zinc-800 hover:bg-zinc-300/70 dark:bg-[#121715] dark:text-zinc-300 dark:hover:bg-zinc-800'
                }`}
              >
                {translateCategory(cat, settings.language)}
              </button>
            );
          })}
        </div>

        {/* Calm ad-free header */}
        <div className="pt-5 pb-4 flex items-center justify-between gap-4 flex-wrap">
          <h1 className="font-display font-bold text-lg sm:text-xl text-zinc-950 dark:text-white">
            {activeCategory === 'الكل'
              ? isEn
                ? 'Latest videos from MaghribTube community'
                : 'أحدث فيديوهات مجتمع مغربتيوب'
              : translateCategory(activeCategory, settings.language)}
          </h1>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
            {isEn
              ? 'Real content only · No ads or subscriptions'
              : 'محتوى حقيقي فقط · بدون إعلانات أو اشتراكات'}
          </span>
        </div>

        {loadingFeed ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-3 animate-pulse">
                <div className="aspect-video rounded-xl bg-zinc-200 dark:bg-zinc-800/60" />
                <div className="h-4 w-3/4 rounded bg-zinc-200 dark:bg-zinc-800/60" />
                <div className="h-3 w-1/2 rounded bg-zinc-200 dark:bg-zinc-800/60" />
              </div>
            ))}
          </div>
        ) : homeVideos.length === 0 ? (
          <div className="py-24 px-6 rounded-3xl border border-dashed border-zinc-300 dark:border-zinc-800 text-center space-y-4 arabesque-pattern">
            <VideoIcon className="w-10 h-10 mx-auto text-red-600 dark:text-red-400 opacity-80" />
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="font-display font-bold text-xl text-zinc-950 dark:text-white">
                {activeCategory === 'الكل'
                  ? isEn
                    ? 'No videos published yet'
                    : 'لا توجد فيديوهات منشورة بعد'
                  : isEn
                  ? `No videos in "${translateCategory(activeCategory, 'en')}" yet`
                  : `لا توجد فيديوهات في تصنيف "${activeCategory}" حالياً`}
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {isEn
                  ? 'MaghribTube only shows real videos uploaded by users. Be the first to upload a video from your device and share it with everyone!'
                  : 'مغربتيوب يعرض فقط الفيديوهات الحقيقية التي يرفعها المستخدمون. كن أول من يرفع فيديو من جهازه ويشاركه مع الجميع!'}
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={handleOpenUpload}
                className="h-10 px-5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>{isEn ? 'Upload first video' : 'رفع أول فيديو'}</span>
              </button>
              {activeCategory !== 'الكل' && (
                <button
                  type="button"
                  onClick={() => setActiveCategory('الكل')}
                  className="h-10 px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  {isEn ? 'Show all categories' : 'عرض جميع التصنيفات'}
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-8">
              {firstBatch.map((video) => (
                <VideoCard
                  key={video.id}
                  video={video}
                  isWatchLater={watchLaterIds.has(video.id)}
                  progressPercent={historyProgressMap[video.id] || 0}
                  onOpen={openVideo}
                  onOpenChannel={openChannel}
                  onToggleWatchLater={handleToggleWatchLater}
                  onOpenPlaylistModal={(v) => setPlaylistModalVideo(v)}
                  onShare={(v) => setShareModalVideo(v)}
                />
              ))}
            </div>

            {activeCategory === 'الكل' && shortsVideos.length > 0 && (
              <section className="my-10 pt-7 border-t border-zinc-200 dark:border-zinc-800/80">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Flame className="w-5 h-5 text-amber-500" />
                    <h2 className="font-display font-bold text-lg text-zinc-950 dark:text-white">
                      {isEn ? 'Shorts' : 'شورتس'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveShortId(shortsVideos[0]?.id);
                      navigateTo('shorts');
                    }}
                    className="text-xs font-medium text-red-700 dark:text-red-400 hover:underline"
                  >
                    {isEn ? 'View all' : 'مشاهدة الكل'}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {shortsVideos.slice(0, 4).map((short) => (
                    <button
                      key={short.id}
                      type="button"
                      onClick={() => openVideo(short)}
                      className="group text-start flex flex-col"
                    >
                      <div className="aspect-[9/14] w-full rounded-xl overflow-hidden bg-zinc-200 dark:bg-zinc-900 relative">
                        {short.thumbnailUrl && (
                          <img
                            src={short.thumbnailUrl}
                            alt={short.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        )}
                        <div className="absolute inset-x-0 bottom-0 p-3 pt-10 bg-gradient-to-t from-black/85 via-black/35 to-transparent text-white">
                          <h3 className="text-sm font-semibold leading-snug line-clamp-2">
                            {short.title}
                          </h3>
                          <p className="mt-1 text-[11px] text-white/75 tabular-nums">
                            {short.channelName} · {short.duration}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {secondBatch.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-8 mt-8 pt-8 border-t border-zinc-200 dark:border-zinc-800/80">
                {secondBatch.map((video) => (
                  <VideoCard
                    key={video.id}
                    video={video}
                    isWatchLater={watchLaterIds.has(video.id)}
                    progressPercent={historyProgressMap[video.id] || 0}
                    onOpen={openVideo}
                    onOpenChannel={openChannel}
                    onToggleWatchLater={handleToggleWatchLater}
                    onOpenPlaylistModal={(v) => setPlaylistModalVideo(v)}
                    onShare={(v) => setShareModalVideo(v)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  const renderMainContent = () => {
    if (view === 'home') return renderFeedSection();

    if (view === 'shorts') {
      return (
        <ShortsView
          shorts={shortsVideos}
          reactions={reactions}
          subscribedIds={subscribedIds}
          watchLaterIds={watchLaterIds}
          onToggleReaction={handleToggleReaction}
          onToggleSubscribe={handleToggleSubscribe}
          onToggleWatchLater={handleToggleWatchLater}
          onShare={(v) => setShareModalVideo(v)}
          onOpenChannel={openChannel}
          initialShortId={activeShortId}
        />
      );
    }

    if (view === 'messages') {
      return (
        <MessagesView
          currentUserId={user?.uid || null}
          conversations={conversations}
          activeConversationId={activeConversationId}
          messages={activeMessages}
          pendingRecipientChannel={pendingRecipientChannel}
          onSignIn={handleSignIn}
          onSelectConversation={(convId) => {
            setPendingRecipientChannel(null);
            setActiveConversationId(convId);
          }}
          onSendMessage={handleSendMessage}
        />
      );
    }

    if (view === 'watch' && activeVideo) {
      const related = regularPublicVideos.filter((v) => v.id !== activeVideo.id).slice(0, 10);
      const videoComments = commentsMap[activeVideo.id] || [];
      const currentSub = subscriptions.find((s) => s.channelId === activeVideo.channelId);
      const histItem = history.find((h) => h.videoId === activeVideo.id);
      const currentName = myChannel?.displayName || user?.displayName || 'ضيف';

      return (
        <WatchView
          video={activeVideo}
          channel={channelById.get(activeVideo.channelId)}
          relatedVideos={related}
          endScreenVideo={endScreenVideo}
          comments={videoComments}
          reaction={reactions[activeVideo.id] || null}
          isSubscribed={Boolean(currentSub)}
          notificationsEnabled={currentSub?.notificationsEnabled ?? true}
          isWatchLater={watchLaterIds.has(activeVideo.id)}
          initialTime={histItem?.progressSeconds || 0}
          theaterMode={theaterMode}
          autoplayNext={autoplayNext}
          showWatermark={settings.showWatermark}
          defaultQuality={settings.defaultQuality}
          defaultSpeed={settings.defaultSpeed}
          loopDefault={settings.loopDefault}
          currentUserId={user?.uid || null}
          currentUserName={currentName}
          currentUserInitials={myChannel?.avatarInitials || getInitials(currentName)}
          currentUserColor={myChannel?.avatarColor || '#B91C1C'}
          likedCommentIds={likedCommentIds}
          watchLaterIds={watchLaterIds}
          onToggleTheater={() => setTheaterMode((t) => !t)}
          onToggleAutoplay={() => setAutoplayNext((a) => !a)}
          onProgress={(sec, dur) => handleVideoProgress(activeVideo, sec, dur)}
          onOpenVideo={openVideo}
          onOpenChannel={openChannel}
          onMessageChannel={handleMessageChannel}
          onToggleReaction={handleToggleReaction}
          onToggleSubscribe={handleToggleSubscribe}
          onToggleBell={handleToggleBell}
          onToggleWatchLater={handleToggleWatchLater}
          onOpenPlaylistModal={(v) => setPlaylistModalVideo(v)}
          onShare={(v) => setShareModalVideo(v)}
          onPostComment={(input) => handlePostComment(activeVideo, input)}
          onDeleteComment={(cmt) => handleDeleteComment(activeVideo, cmt)}
          onToggleCommentLike={handleToggleCommentLike}
          onRequireAuth={handleSignIn}
        />
      );
    }

    if (view === 'channel' && activeChannel) {
      const isOwn = Boolean(user && activeChannel.ownerId === user.uid);
      const chVideos = isOwn
        ? accessibleVideos.filter((v) => v.channelId === activeChannel.id)
        : visiblePublicVideos.filter((v) => v.channelId === activeChannel.id);
      const sub = subscriptions.find((s) => s.channelId === activeChannel.id);
      return (
        <ChannelView
          channel={activeChannel}
          videos={chVideos}
          currentUserId={user?.uid || null}
          isSubscribed={Boolean(sub)}
          notificationsEnabled={sub?.notificationsEnabled ?? true}
          watchLaterIds={watchLaterIds}
          onToggleSubscribe={handleToggleSubscribe}
          onToggleBell={handleToggleBell}
          onMessageChannel={handleMessageChannel}
          onOpenVideo={openVideo}
          onOpenShort={(s) => {
            setActiveShortId(s.id);
            navigateTo('shorts');
          }}
          onOpenChannel={openChannel}
          onToggleWatchLater={handleToggleWatchLater}
          onOpenPlaylistModal={(v) => setPlaylistModalVideo(v)}
          onShare={(v) => setShareModalVideo(v)}
        />
      );
    }

    if (view === 'studio') {
      return (
        <StudioView
          user={user}
          channel={myChannel}
          myVideos={myUploadedVideos}
          onSignIn={handleSignIn}
          onOpenUpload={handleOpenUpload}
          onEditVideo={(v) => {
            setEditingVideo(v);
            setUploadOpen(true);
          }}
          onDeleteVideo={handleDeleteVideo}
          onOpenVideo={openVideo}
          onUpdateChannel={handleUpdateChannel}
        />
      );
    }

    if (view === 'search') {
      return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
            <h1 className="font-display font-bold text-lg text-zinc-950 dark:text-white">
              {submittedSearch
                ? isEn
                  ? `Search results for "${submittedSearch}"`
                  : `نتائج البحث عن "${submittedSearch}"`
                : isEn
                ? 'Browse results'
                : 'تصفح النتائج'}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={searchFilters.type}
                onChange={(e) =>
                  setSearchFilters((f) => ({ ...f, type: e.target.value as SearchFilters['type'] }))
                }
                className="h-8 px-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#101513]"
              >
                <option value="all">{isEn ? 'All' : 'الكل'}</option>
                <option value="video">{isEn ? 'Videos' : 'فيديوهات'}</option>
                <option value="short">{isEn ? 'Shorts' : 'شورتس'}</option>
                <option value="channel">{isEn ? 'Channels' : 'قنوات'}</option>
              </select>
              <select
                value={searchFilters.duration}
                onChange={(e) =>
                  setSearchFilters((f) => ({
                    ...f,
                    duration: e.target.value as SearchFilters['duration'],
                  }))
                }
                className="h-8 px-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#101513]"
              >
                <option value="all">{isEn ? 'Any length' : 'أي مدة'}</option>
                <option value="short">{isEn ? 'Under 4 min' : 'أقل من 4 دقائق'}</option>
                <option value="medium">{isEn ? '4 to 20 min' : '4 إلى 20 دقيقة'}</option>
                <option value="long">{isEn ? 'Over 20 min' : 'أكثر من 20 دقيقة'}</option>
              </select>
              <select
                value={searchFilters.sort}
                onChange={(e) =>
                  setSearchFilters((f) => ({ ...f, sort: e.target.value as SearchFilters['sort'] }))
                }
                className="h-8 px-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#101513]"
              >
                <option value="relevance">{isEn ? 'Most relevant' : 'الأكثر صلة'}</option>
                <option value="newest">{isEn ? 'Newest' : 'الأحدث'}</option>
                <option value="views">{isEn ? 'Most viewed' : 'الأكثر مشاهدة'}</option>
              </select>
            </div>
          </div>

          {searchResults.channels.length > 0 && (
            <div className="space-y-3">
              {searchResults.channels.map((ch) => {
                const sub = subscribedIds.has(ch.id);
                return (
                  <div
                    key={ch.id}
                    className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-[#101513]"
                  >
                    <button
                      type="button"
                      onClick={() => openChannel(ch.id)}
                      className="flex items-center gap-4 text-start min-w-0"
                    >
                      <ChannelAvatar
                        name={ch.displayName}
                        initials={ch.avatarInitials}
                        color={ch.avatarColor}
                        avatarUrl={ch.avatarUrl}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-base text-zinc-950 dark:text-white truncate">
                          {ch.displayName}
                        </h3>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          @{ch.handle} ·{' '}
                          {isEn
                            ? `${ch.subscribersCount} subscribers`
                            : formatSubscribers(ch.subscribersCount)}
                        </p>
                      </div>
                    </button>
                    {(!user || ch.ownerId !== user.uid) && (
                      <button
                        type="button"
                        onClick={() => handleToggleSubscribe(ch.id)}
                        className={`h-9 px-5 rounded-full text-xs font-medium shrink-0 ${
                          sub
                            ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100'
                            : 'bg-red-700 text-white hover:bg-red-600'
                        }`}
                      >
                        {sub ? (isEn ? 'Subscribed' : 'مشترك') : isEn ? 'Subscribe' : 'اشتراك'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {searchResults.videos.length === 0 && searchResults.channels.length === 0 ? (
            <div className="py-16 text-center text-sm text-zinc-500">
              {isEn
                ? 'No matching results found. Try different keywords.'
                : 'لم يتم العثور على نتائج مطابقة. جرّب كلمات أخرى.'}
            </div>
          ) : (
            <div className="space-y-5">
              {searchResults.videos.map((v) => (
                <VideoCard
                  key={v.id}
                  video={v}
                  layout="horizontal"
                  isWatchLater={watchLaterIds.has(v.id)}
                  onOpen={openVideo}
                  onOpenChannel={openChannel}
                  onToggleWatchLater={handleToggleWatchLater}
                  onOpenPlaylistModal={(vid) => setPlaylistModalVideo(vid)}
                  onShare={(vid) => setShareModalVideo(vid)}
                />
              ))}
            </div>
          )}
        </div>
      );
    }

    if (view === 'subscriptions') {
      const subFeed = visiblePublicVideos.filter((v) => subscribedIds.has(v.channelId));
      return (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-red-600" />
            <h1 className="font-display font-bold text-xl">
              {isEn ? 'Subscriptions' : 'الاشتراكات'}
            </h1>
          </div>
          {subFeed.length === 0 ? (
            <div className="py-20 text-center space-y-3 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800">
              <p className="text-sm text-zinc-500">
                {isEn
                  ? 'Subscribe to your favorite channels to see their latest videos here.'
                  : 'اشترك في قنواتك المفضلة لتصلك أحدث فيديوهاتهم هنا.'}
              </p>
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="h-9 px-4 rounded-xl bg-red-700 text-white text-xs font-medium"
              >
                {isEn ? 'Explore videos' : 'استكشاف الفيديوهات'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-8">
              {subFeed.map((v) => (
                <VideoCard
                  key={v.id}
                  video={v}
                  isWatchLater={watchLaterIds.has(v.id)}
                  onOpen={openVideo}
                  onOpenChannel={openChannel}
                  onToggleWatchLater={handleToggleWatchLater}
                  onOpenPlaylistModal={(vid) => setPlaylistModalVideo(vid)}
                  onShare={(vid) => setShareModalVideo(vid)}
                />
              ))}
            </div>
          )}
        </div>
      );
    }

    if (view === 'history') {
      return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-red-600" />
              <h1 className="font-display font-bold text-xl">
                {isEn ? 'Watch History' : 'سجل المشاهدة'}
              </h1>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={handleClearHistory}
                className="h-9 px-3.5 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-rose-500/10 hover:text-rose-500 text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {isEn ? 'Clear history' : 'مسح السجل'}
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="py-16 text-center text-sm text-zinc-500">
              {isEn ? 'Your watch history is empty.' : 'سجل المشاهدة فارغ حالياً.'}
            </p>
          ) : (
            <div className="space-y-4">
              {history.map((h) => {
                const vid = videoById.get(h.videoId);
                if (!vid) return null;
                return (
                  <VideoCard
                    key={h.videoId}
                    video={vid}
                    layout="horizontal"
                    progressPercent={historyProgressMap[h.videoId] || 0}
                    isWatchLater={watchLaterIds.has(vid.id)}
                    onOpen={openVideo}
                    onOpenChannel={openChannel}
                    onToggleWatchLater={handleToggleWatchLater}
                    onOpenPlaylistModal={(v) => setPlaylistModalVideo(v)}
                    onShare={(v) => setShareModalVideo(v)}
                  />
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (view === 'watch-later') {
      return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-red-600" />
            <h1 className="font-display font-bold text-xl">
              {isEn ? 'Watch Later' : 'المشاهدة لاحقاً'}
            </h1>
          </div>
          {watchLater.length === 0 ? (
            <p className="py-16 text-center text-sm text-zinc-500">
              {isEn
                ? 'You have not saved any videos to watch later.'
                : 'لم تحفظ أي فيديوهات للمشاهدة لاحقاً.'}
            </p>
          ) : (
            <div className="space-y-4">
              {watchLater.map((w) => {
                const vid = videoById.get(w.videoId);
                if (!vid) return null;
                return (
                  <VideoCard
                    key={w.videoId}
                    video={vid}
                    layout="horizontal"
                    isWatchLater
                    onOpen={openVideo}
                    onOpenChannel={openChannel}
                    onToggleWatchLater={handleToggleWatchLater}
                    onOpenPlaylistModal={(v) => setPlaylistModalVideo(v)}
                    onShare={(v) => setShareModalVideo(v)}
                    onRemove={(v) => handleToggleWatchLater(v)}
                    removeLabel={isEn ? 'Remove from list' : 'إزالة من القائمة'}
                  />
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (view === 'liked') {
      const likedIds = Object.entries(reactions)
        .filter(([, val]) => val === 'like')
        .map(([id]) => id);
      const likedVids = likedIds.map((id) => videoById.get(id)).filter((v): v is Video => Boolean(v));
      return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          <div className="flex items-center gap-2">
            <ThumbsUp className="w-5 h-5 text-red-600" />
            <h1 className="font-display font-bold text-xl">
              {isEn ? 'Liked Videos' : 'فيديوهات أعجبتني'}
            </h1>
          </div>
          {likedVids.length === 0 ? (
            <p className="py-16 text-center text-sm text-zinc-500">
              {isEn ? 'You have not liked any videos yet.' : 'لم تعجب بأي فيديو بعد.'}
            </p>
          ) : (
            <div className="space-y-4">
              {likedVids.map((vid) => (
                <VideoCard
                  key={vid.id}
                  video={vid}
                  layout="horizontal"
                  isWatchLater={watchLaterIds.has(vid.id)}
                  onOpen={openVideo}
                  onOpenChannel={openChannel}
                  onToggleWatchLater={handleToggleWatchLater}
                  onOpenPlaylistModal={(v) => setPlaylistModalVideo(v)}
                  onShare={(v) => setShareModalVideo(v)}
                />
              ))}
            </div>
          )}
        </div>
      );
    }

    if (view === 'playlists' || view === 'library') {
      return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-8">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <ListVideo className="w-5 h-5 text-red-600" />
              <h1 className="font-display font-bold text-xl">
                {view === 'library'
                  ? isEn
                    ? 'Your Library & Playlists'
                    : 'مكتبتك وقوائمك'
                  : isEn
                  ? 'Playlists'
                  : 'قوائم التشغيل'}
              </h1>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newPlaylistTitle.trim()) return;
                handleCreatePlaylist(newPlaylistTitle, 'private');
                setNewPlaylistTitle('');
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={newPlaylistTitle}
                onChange={(e) => setNewPlaylistTitle(e.target.value)}
                placeholder={isEn ? 'New playlist name...' : 'اسم قائمة جديدة...'}
                className="h-9 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#101513] text-xs"
              />
              <button
                type="submit"
                className="h-9 px-3.5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-medium inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                {isEn ? 'Create' : 'إنشاء'}
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <button
              type="button"
              onClick={() => navigateTo('watch-later')}
              className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#101513] hover:border-red-600/50 text-start transition-colors"
            >
              <Clock className="w-5 h-5 text-red-600 mb-2" />
              <div className="font-display font-bold text-base">
                {isEn ? 'Watch Later' : 'المشاهدة لاحقاً'}
              </div>
              <div className="text-xs text-zinc-500 mt-1 tabular-nums">
                {watchLater.length} {isEn ? 'videos' : 'فيديو'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('liked')}
              className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#101513] hover:border-red-600/50 text-start transition-colors"
            >
              <ThumbsUp className="w-5 h-5 text-amber-500 mb-2" />
              <div className="font-display font-bold text-base">
                {isEn ? 'Liked Videos' : 'أعجبتني'}
              </div>
              <div className="text-xs text-zinc-500 mt-1 tabular-nums">
                {Object.values(reactions).filter((r) => r === 'like').length}{' '}
                {isEn ? 'videos' : 'فيديو'}
              </div>
            </button>

            {playlists.map((pl) => (
              <div
                key={pl.id}
                className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#101513] flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    setActivePlaylistId(pl.id);
                    navigateTo('playlist-detail');
                  }}
                  className="text-start min-w-0 flex-1"
                >
                  <ListPlus className="w-5 h-5 text-red-600 mb-2" />
                  <div className="font-display font-bold text-base truncate">{pl.title}</div>
                  <div className="text-xs text-zinc-500 mt-1">
                    {pl.itemCount} {isEn ? 'videos' : 'فيديو'} ·{' '}
                    {pl.visibility === 'public'
                      ? isEn
                        ? 'Public'
                        : 'عامة'
                      : isEn
                      ? 'Private'
                      : 'خاصة'}
                  </div>
                </button>
                <button
                  type="button"
                  aria-label={isEn ? 'Delete playlist' : 'حذف القائمة'}
                  onClick={() => handleDeletePlaylist(pl.id)}
                  className="w-8 h-8 rounded-lg hover:bg-rose-500/15 text-zinc-500 hover:text-rose-500 flex items-center justify-center shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (view === 'playlist-detail' && activePlaylist) {
      const items = playlistItemsMap[activePlaylist.id] || [];
      return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="font-display font-bold text-2xl">{activePlaylist.title}</h1>
              <p className="text-xs text-zinc-500 mt-1">
                {items.length} {isEn ? 'videos' : 'فيديو'} ·{' '}
                {activePlaylist.visibility === 'public'
                  ? isEn
                    ? 'Public'
                    : 'عامة'
                  : isEn
                  ? 'Private'
                  : 'خاصة'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('playlists')}
              className="h-9 px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs"
            >
              {isEn ? 'Back to playlists' : 'رجوع للقوائم'}
            </button>
          </div>
          {items.length === 0 ? (
            <p className="py-16 text-center text-sm text-zinc-500">
              {isEn ? 'This playlist is empty.' : 'هذه القائمة فارغة حالياً.'}
            </p>
          ) : (
            <div className="space-y-4">
              {items.map((item) => {
                const vid = videoById.get(item.videoId);
                if (!vid) return null;
                return (
                  <VideoCard
                    key={item.videoId}
                    video={vid}
                    layout="horizontal"
                    isWatchLater={watchLaterIds.has(vid.id)}
                    onOpen={openVideo}
                    onOpenChannel={openChannel}
                    onToggleWatchLater={handleToggleWatchLater}
                    onOpenPlaylistModal={(v) => setPlaylistModalVideo(v)}
                    onShare={(v) => setShareModalVideo(v)}
                    onRemove={(v) => handleToggleVideoInPlaylist(activePlaylist, v)}
                    removeLabel={isEn ? 'Remove from list' : 'إزالة من القائمة'}
                  />
                );
              })}
            </div>
          )}
        </div>
      );
    }

    return renderFeedSection();
  };

  return (
    <I18nProvider language={settings.language}>
    <div className="min-h-screen bg-[#FAF8F4] dark:bg-[#090C0B] arabesque-pattern text-zinc-950 dark:text-zinc-100 flex flex-col">
      <Header
        user={user}
        myChannel={myChannel}
        searchQuery={searchQuery}
        recentSearches={recentSearches}
        allVideos={visiblePublicVideos}
        onToggleSidebar={() => setSidebarOpen((s) => !s)}
        onGoHome={() => {
          setActiveCategory('الكل');
          navigateTo('home');
        }}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        onOpenUpload={handleOpenUpload}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenMessages={() => navigateTo('messages')}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onOpenStudio={() => navigateTo('studio')}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      <div className="flex flex-1 min-h-0">
        <Sidebar
          open={sidebarOpen}
          view={view}
          activeCategory={activeCategory}
          subscriptions={subscriptions}
          onNavigate={navigateTo}
          onSelectCategory={setActiveCategory}
          onOpenChannel={openChannel}
          onOpenSettings={() => setSettingsOpen(true)}
          onCloseMobile={() => {
            if (window.innerWidth < 1024) setSidebarOpen(false);
          }}
        />
        <main className="flex-1 min-w-0">{renderMainContent()}</main>
      </div>

      {/* Mini Player */}
      {miniPlayerVideo && view !== 'watch' && (
        <div className="fixed bottom-4 start-4 z-40 w-72 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#101513] shadow-2xl overflow-hidden flex items-center gap-3 p-2.5">
          <button
            type="button"
            onClick={() => openVideo(miniPlayerVideo)}
            className="w-20 aspect-video rounded-lg overflow-hidden bg-zinc-900 relative shrink-0"
          >
            {miniPlayerVideo.thumbnailUrl && (
              <img
                src={miniPlayerVideo.thumbnailUrl}
                alt={miniPlayerVideo.title}
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-black/35 flex items-center justify-center text-white">
              <Play className="w-4 h-4 fill-current" />
            </div>
          </button>
          <button
            type="button"
            onClick={() => openVideo(miniPlayerVideo)}
            className="flex-1 min-w-0 text-start"
          >
            <div className="text-xs font-semibold truncate">{miniPlayerVideo.title}</div>
            <div className="text-[11px] text-zinc-500 truncate mt-0.5">
              {miniPlayerVideo.channelName}
            </div>
          </button>
          <button
            type="button"
            aria-label="إغلاق المشغّل المصغّر"
            onClick={() => setMiniPlayerVideoId(null)}
            className="w-7 h-7 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* First-Time Channel Customization & Interests Onboarding */}
      {user && myChannel && !myChannel.onboardingCompleted && (
        <OnboardingModal
          open
          channel={myChannel}
          onComplete={handleCompleteOnboarding}
        />
      )}

      {/* Rich Settings Window */}
      <SettingsModal
        open={settingsOpen}
        settings={settings}
        myChannel={myChannel}
        onClose={() => setSettingsOpen(false)}
        onChangeSettings={handleSettingsChange}
        onSaveChannelPrivacy={handleSaveChannelPrivacy}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      {/* Upload / Edit Modal */}
      <UploadModal
        open={uploadOpen}
        editingVideo={editingVideo}
        myVideos={myUploadedVideos}
        onClose={() => {
          setUploadOpen(false);
          setEditingVideo(null);
        }}
        onSubmit={handleUploadSubmit}
      />

      {/* Playlist Modal */}
      <PlaylistModal
        open={Boolean(playlistModalVideo)}
        video={playlistModalVideo}
        playlists={playlists}
        membershipMap={playlistMembershipMap}
        onClose={() => setPlaylistModalVideo(null)}
        onToggleVideoInPlaylist={handleToggleVideoInPlaylist}
        onCreatePlaylist={handleCreatePlaylist}
      />

      {/* Share Modal */}
      <ShareModal
        open={Boolean(shareModalVideo)}
        video={shareModalVideo}
        onClose={() => setShareModalVideo(null)}
      />

      {/* Keyboard Shortcuts Modal */}
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 end-5 z-50 px-4 py-2.5 rounded-xl bg-red-950 text-red-50 dark:bg-red-600 dark:text-white text-xs font-medium shadow-xl border border-red-800/60"
        >
          {toast}
        </div>
      )}
    </div>
    </I18nProvider>
  );
}
