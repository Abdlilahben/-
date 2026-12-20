import React, { createContext, useContext, useMemo } from 'react';
import { AppLanguage } from '../types/arabtube';

export interface TranslationDict {
  brandName: string;
  brandTagline: string;
  // Header
  toggleSidebar: string;
  searchPlaceholder: string;
  clearSearch: string;
  search: string;
  uploadVideo: string;
  myAccount: string;
  myChannelStudio: string;
  directMessages: string;
  settings: string;
  keyboardShortcuts: string;
  signOut: string;
  signIn: string;
  // Sidebar
  home: string;
  shorts: string;
  subscriptions: string;
  messages: string;
  library: string;
  yourLibrary: string;
  you: string;
  history: string;
  playlists: string;
  watchLater: string;
  liked: string;
  subscribedChannels: string;
  explore: string;
  sidebarFooter: string;
  // Welcome screen
  welcomeHeadline: string;
  welcomeSub: string;
  welcomeFeature1: string;
  welcomeFeature2: string;
  welcomeFeature3: string;
  welcomeTitle: string;
  welcomeDesc: string;
  signInGoogle: string;
  continueAsGuest: string;
  guestNotice: string;
  // Settings modal
  settingsTitle: string;
  closeSettings: string;
  tabAppearance: string;
  tabPlayback: string;
  tabPrivacy: string;
  tabInterests: string;
  tabNotifications: string;
  themeSection: string;
  darkMode: string;
  darkModeDesc: string;
  lightMode: string;
  lightModeDesc: string;
  languageSection: string;
  langArabic: string;
  langEnglish: string;
  accentSection: string;
  accentRed: string;
  accentAmber: string;
  accentCobalt: string;
  playbackTitle: string;
  autoplayNext: string;
  autoplayNextDesc: string;
  showWatermark: string;
  showWatermarkDesc: string;
  theaterDefault: string;
  theaterDefaultDesc: string;
  loopDefault: string;
  loopDefaultDesc: string;
  preferredQuality: string;
  qualityAuto: string;
  defaultSpeed: string;
  speedNormal: string;
  privacyTitle: string;
  allowMessagesLabel: string;
  allowMessagesDesc: string;
  privacySignInHint: string;
  interestsTitle: string;
  interestsSignInHint: string;
  notificationsTitle: string;
  notifyUploads: string;
  notifyReplies: string;
  notifyMessages: string;
  // VideoCard
  videoOptions: string;
  removeWatchLater: string;
  saveWatchLater: string;
  saveToPlaylist: string;
  shareLink: string;
  remove: string;
  // Messages
  messagesSignInDesc: string;
  noConversations: string;
  sendError: string;
  typeMessage: string;
  send: string;
  selectConversation: string;
  channelDisabledMessages: string;
  // Home & Empty states
  noVideosYet: string;
  noVideosCategory: string;
  beFirstToUpload: string;
  uploadFirstVideo: string;
  loadingVideos: string;
  searchResultsFor: string;
  matchingChannels: string;
  noSearchResults: string;
  subscriberSingle: string;
  subscriberPlural: string;
  videoCountLabel: string;
  clearHistory: string;
  emptyHistory: string;
  emptyWatchLater: string;
  emptyLiked: string;
  emptySubscriptions: string;
  emptyShorts: string;
  createPlaylist: string;
  playlistPlaceholder: string;
  add: string;
  emptyPlaylists: string;
  backToPlaylists: string;
  noVideosInPlaylist: string;
  libraryTitle: string;
  recentHistory: string;
  watchLaterTitle: string;
  likedTitle: string;
  subscriptionsTitle: string;
  shortsTitle: string;
  allCategories: string;
  showAll: string;
  savedCount: string;
  videosUnit: string;
  viewsUnit: string;
  noViews: string;
  justNow: string;
  minutesAgo: (n: number) => string;
  hoursAgo: (n: number) => string;
  daysAgo: (n: number) => string;
  weeksAgo: (n: number) => string;
  monthsAgo: (n: number) => string;
  yearsAgo: (n: number) => string;
  // Watch / Channel / Studio quick labels
  subscribe: string;
  subscribed: string;
  share: string;
  save: string;
  messageCreator: string;
  messagesClosed: string;
  comments: string;
  suggestedVideos: string;
}

const AR: TranslationDict = {
  brandName: 'مغربتيوب',
  brandTagline: 'محتوى حقيقي مجاني',
  toggleSidebar: 'تبديل القائمة الجانبية',
  searchPlaceholder: 'ابحث في مغربتيوب...',
  clearSearch: 'مسح البحث',
  search: 'بحث',
  uploadVideo: 'رفع فيديو',
  myAccount: 'حسابي',
  myChannelStudio: 'قناتي واستوديو المحتوى',
  directMessages: 'الرسائل المباشرة',
  settings: 'الإعدادات',
  keyboardShortcuts: 'اختصارات المفاتيح',
  signOut: 'تسجيل الخروج',
  signIn: 'دخول',
  home: 'الرئيسية',
  shorts: 'شورتس',
  subscriptions: 'الاشتراكات',
  messages: 'الرسائل',
  library: 'المكتبة',
  yourLibrary: 'مكتبتك',
  you: 'أنت',
  history: 'السجل',
  playlists: 'قوائم التشغيل',
  watchLater: 'مشاهدة لاحقاً',
  liked: 'أعجبتني',
  subscribedChannels: 'قنواتك المشترك بها',
  explore: 'استكشاف',
  sidebarFooter: 'مغربتيوب · محتوى حقيقي مجاني بدون إعلانات أو اشتراكات.',
  welcomeHeadline: 'مساحة فيديو عربية حقيقية بلا إعلانات ولا اشتراكات',
  welcomeSub:
    'منصة مخصصة للمحتوى الأصيل من صُنّاع حقيقيين — ارفع فيديوهاتك من جهازك، خصّص قناتك وعلامتك المائية، وتفاعل بالتعليقات والميمز.',
  welcomeFeature1: 'رفع مباشر للفيديوهات والصور من ملفاتك الخاصة',
  welcomeFeature2: 'تحكم كامل في خصوصية قناتك وإغلاق الرسائل عند الحاجة',
  welcomeFeature3: 'مشاهدة حرة بالكامل بدون أي فواصل إعلانية',
  welcomeTitle: 'أهلاً بك في مغربتيوب',
  welcomeDesc:
    'سجّل دخولك لإنشاء قناتك، رفع الفيديوهات، وحفظ اشتراكاتك وقوائم تشغيلك، أو تصفّح الموقع كضيف.',
  signInGoogle: 'تسجيل الدخول بحساب Google',
  continueAsGuest: 'الدخول كضيف',
  guestNotice:
    'الضيف يستطيع مشاهدة الفيديوهات العامة والبحث فيها، أما رفع الفيديوهات والمراسلة والتعليق فتتطلب تسجيل الدخول.',
  settingsTitle: 'إعدادات مغربتيوب',
  closeSettings: 'إغلاق الإعدادات',
  tabAppearance: 'المظهر واللغة',
  tabPlayback: 'التشغيل والمشاهدة',
  tabPrivacy: 'الخصوصية والمراسلة',
  tabInterests: 'اهتمامات المحتوى',
  tabNotifications: 'الإشعارات',
  themeSection: 'الشكل والمظهر',
  darkMode: 'الوضع الليلي',
  darkModeDesc: 'مريح للعين والمشاهدة',
  lightMode: 'الوضع النهاري',
  lightModeDesc: 'عاجي دافئ وواضح',
  languageSection: 'اللغة',
  langArabic: 'العربية (الافتراضية)',
  langEnglish: 'English',
  accentSection: 'اللون المميز للواجهة',
  accentRed: 'أحمر مغربي',
  accentAmber: 'عنبري ذهبي',
  accentCobalt: 'أزرق شامي',
  playbackTitle: 'تفضيلات المشاهدة',
  autoplayNext: 'التشغيل التلقائي للفيديو التالي',
  autoplayNextDesc: 'ينتقل تلقائياً للفيديو المقترح بعد انتهاء الحالي.',
  showWatermark: 'إظهار العلامة المائية للقناة',
  showWatermarkDesc: 'عرض شعار القناة الشفاف في زاوية المشغّل.',
  theaterDefault: 'بدء المشاهدة بوضع المسرح افتراضياً',
  theaterDefaultDesc: 'توسيع مساحة الفيديو لعرض الصفحة بالكامل.',
  loopDefault: 'تكرار الفيديو تلقائياً',
  loopDefaultDesc: 'إعادة تشغيل الفيديو عند نهايته.',
  preferredQuality: 'الجودة المفضلة (جميعها مجانية)',
  qualityAuto: 'تلقائي',
  defaultSpeed: 'سرعة التشغيل الافتراضية',
  speedNormal: 'عادي (1x)',
  privacyTitle: 'الرسائل المباشرة وحماية القناة',
  allowMessagesLabel: 'السماح للآخرين بمراسلتي',
  allowMessagesDesc:
    'عند إيقاف هذا الخيار، لن يتمكن أي مشاهد من بدء محادثة مباشرة مع قناتك لتجنّب الإزعاج.',
  privacySignInHint: 'سجّل دخولك لتخصيص إعدادات الخصوصية والرسائل المباشرة الخاصة بقناتك.',
  interestsTitle: 'المحتوى الذي يظهر لك',
  interestsSignInHint: 'سجّل دخولك لحفظ اهتماماتك وتخصيص الصفحة الرئيسية حسب ذوقك.',
  notificationsTitle: 'إعدادات الإشعارات',
  notifyUploads: 'الفيديوهات الجديدة من القنوات المشترك بها',
  notifyReplies: 'الردود على تعليقاتي',
  notifyMessages: 'الرسائل المباشرة الجديدة',
  videoOptions: 'خيارات الفيديو',
  removeWatchLater: 'إزالة من مشاهدة لاحقاً',
  saveWatchLater: 'حفظ للمشاهدة لاحقاً',
  saveToPlaylist: 'حفظ في قائمة تشغيل',
  shareLink: 'مشاركة الرابط',
  remove: 'إزالة',
  messagesSignInDesc: 'سجّل دخولك لمراسلة أصحاب القنوات الذين يسمحون بالرسائل المباشرة.',
  noConversations: 'لا توجد محادثات بعد. افتح أي قناة تسمح بالرسائل لبدء محادثة.',
  sendError: 'تعذر إرسال الرسالة.',
  typeMessage: 'اكتب رسالتك...',
  send: 'إرسال',
  selectConversation: 'اختر محادثة لعرض الرسائل.',
  channelDisabledMessages: 'هذا المنشئ أغلق الرسائل المباشرة.',
  noVideosYet: 'لا توجد فيديوهات بعد',
  noVideosCategory: 'لا توجد فيديوهات في هذا التصنيف حالياً.',
  beFirstToUpload: 'كن أول من يرفع فيديو حقيقياً على مغربتيوب ويشاركه مع الجميع.',
  uploadFirstVideo: 'رفع أول فيديو',
  loadingVideos: 'جارٍ تحميل الفيديوهات...',
  searchResultsFor: 'نتائج البحث عن',
  matchingChannels: 'القنوات المطابقة',
  noSearchResults: 'لم نعثر على نتائج مطابقة لبحثك.',
  subscriberSingle: 'مشترك',
  subscriberPlural: 'مشترك',
  videoCountLabel: 'فيديو',
  clearHistory: 'مسح السجل',
  emptyHistory: 'سجل المشاهدة فارغ حالياً.',
  emptyWatchLater: 'قائمة المشاهدة لاحقاً فارغة.',
  emptyLiked: 'لم تسجل إعجابك بأي فيديو بعد.',
  emptySubscriptions: 'لم تشترك في أي قناة بعد.',
  emptyShorts: 'لا توجد مقاطع قصيرة بعد.',
  createPlaylist: 'إنشاء قائمة',
  playlistPlaceholder: 'اسم قائمة التشغيل الجديدة...',
  add: 'إنشاء',
  emptyPlaylists: 'لا توجد قوائم تشغيل بعد.',
  backToPlaylists: 'العودة إلى القوائم',
  noVideosInPlaylist: 'لا توجد فيديوهات في هذه القائمة بعد.',
  libraryTitle: 'مكتبتك',
  recentHistory: 'شاهدت مؤخراً',
  watchLaterTitle: 'مشاهدة لاحقاً',
  likedTitle: 'فيديوهات أعجبتني',
  subscriptionsTitle: 'الاشتراكات',
  shortsTitle: 'مقاطع قصيرة',
  allCategories: 'الكل',
  showAll: 'عرض الكل',
  savedCount: 'محفوظة',
  videosUnit: 'فيديو',
  viewsUnit: 'مشاهدة',
  noViews: 'لا توجد مشاهدات',
  justNow: 'الآن',
  minutesAgo: (n) => `منذ ${n} د`,
  hoursAgo: (n) => `منذ ${n} س`,
  daysAgo: (n) => `منذ ${n} يوم`,
  weeksAgo: (n) => `منذ ${n} أسبوع`,
  monthsAgo: (n) => `منذ ${n} شهر`,
  yearsAgo: (n) => `منذ ${n} سنة`,
  subscribe: 'اشتراك',
  subscribed: 'مشترك',
  share: 'مشاركة',
  save: 'حفظ',
  messageCreator: 'مراسلة',
  messagesClosed: 'الرسائل مغلقة',
  comments: 'التعليقات',
  suggestedVideos: 'فيديوهات مقترحة',
};

const EN: TranslationDict = {
  brandName: 'MaghribTube',
  brandTagline: 'Real free content',
  toggleSidebar: 'Toggle sidebar',
  searchPlaceholder: 'Search MaghribTube...',
  clearSearch: 'Clear search',
  search: 'Search',
  uploadVideo: 'Upload video',
  myAccount: 'My account',
  myChannelStudio: 'My Channel & Studio',
  directMessages: 'Direct Messages',
  settings: 'Settings',
  keyboardShortcuts: 'Keyboard Shortcuts',
  signOut: 'Sign Out',
  signIn: 'Sign In',
  home: 'Home',
  shorts: 'Shorts',
  subscriptions: 'Subscriptions',
  messages: 'Messages',
  library: 'Library',
  yourLibrary: 'Your Library',
  you: 'You',
  history: 'History',
  playlists: 'Playlists',
  watchLater: 'Watch Later',
  liked: 'Liked',
  subscribedChannels: 'Subscribed Channels',
  explore: 'Explore',
  sidebarFooter: 'MaghribTube · Real free content with no ads or subscriptions.',
  welcomeHeadline: 'A real Arabic video space with no ads or subscriptions',
  welcomeSub:
    'Built for authentic content from real creators — upload videos from your device, customize your channel and watermark, and interact with comments & memes.',
  welcomeFeature1: 'Upload videos & thumbnails directly from your own files',
  welcomeFeature2: 'Full control over channel privacy & direct messaging',
  welcomeFeature3: 'Completely free viewing without any ad interruptions',
  welcomeTitle: 'Welcome to MaghribTube',
  welcomeDesc:
    'Sign in to create your channel, upload videos, and save subscriptions & playlists, or browse as a guest.',
  signInGoogle: 'Sign in with Google',
  continueAsGuest: 'Continue as Guest',
  guestNotice:
    'Guests can watch and search public videos. Uploading, commenting, and messaging require signing in.',
  settingsTitle: 'MaghribTube Settings',
  closeSettings: 'Close settings',
  tabAppearance: 'Appearance & Language',
  tabPlayback: 'Playback',
  tabPrivacy: 'Privacy & Messages',
  tabInterests: 'Content Interests',
  tabNotifications: 'Notifications',
  themeSection: 'Theme & Appearance',
  darkMode: 'Dark Mode',
  darkModeDesc: 'Comfortable for viewing',
  lightMode: 'Light Mode',
  lightModeDesc: 'Warm ivory and crisp',
  languageSection: 'Language',
  langArabic: 'العربية (Default)',
  langEnglish: 'English',
  accentSection: 'Interface Accent Color',
  accentRed: 'Moroccan Red',
  accentAmber: 'Golden Amber',
  accentCobalt: 'Levantine Blue',
  playbackTitle: 'Playback Preferences',
  autoplayNext: 'Autoplay next video',
  autoplayNextDesc: 'Automatically plays the next suggested video.',
  showWatermark: 'Show channel watermark',
  showWatermarkDesc: 'Displays the channel logo watermark inside the player.',
  theaterDefault: 'Start in theater mode by default',
  theaterDefaultDesc: 'Expands the video player across the full page width.',
  loopDefault: 'Loop video automatically',
  loopDefaultDesc: 'Replays the video when it ends.',
  preferredQuality: 'Preferred quality (all free)',
  qualityAuto: 'Auto',
  defaultSpeed: 'Default playback speed',
  speedNormal: 'Normal (1x)',
  privacyTitle: 'Direct Messages & Channel Protection',
  allowMessagesLabel: 'Allow others to message me',
  allowMessagesDesc:
    'When turned off, viewers cannot start direct conversations with your channel to prevent spam.',
  privacySignInHint: 'Sign in to customize privacy and direct messaging settings for your channel.',
  interestsTitle: 'Content You See',
  interestsSignInHint: 'Sign in to save your interests and personalize your home feed.',
  notificationsTitle: 'Notification Settings',
  notifyUploads: 'New videos from subscribed channels',
  notifyReplies: 'Replies to my comments',
  notifyMessages: 'New direct messages',
  videoOptions: 'Video options',
  removeWatchLater: 'Remove from Watch Later',
  saveWatchLater: 'Save to Watch Later',
  saveToPlaylist: 'Save to playlist',
  shareLink: 'Share link',
  remove: 'Remove',
  messagesSignInDesc: 'Sign in to message creators who allow direct messages.',
  noConversations: 'No conversations yet. Open any channel that allows messages to start chatting.',
  sendError: 'Could not send message.',
  typeMessage: 'Type your message...',
  send: 'Send',
  selectConversation: 'Select a conversation to view messages.',
  channelDisabledMessages: 'This creator has turned off direct messages.',
  noVideosYet: 'No videos yet',
  noVideosCategory: 'No videos in this category yet.',
  beFirstToUpload: 'Be the first to upload a real video on MaghribTube and share it with everyone.',
  uploadFirstVideo: 'Upload first video',
  loadingVideos: 'Loading videos...',
  searchResultsFor: 'Search results for',
  matchingChannels: 'Matching channels',
  noSearchResults: 'No matching results found.',
  subscriberSingle: 'subscriber',
  subscriberPlural: 'subscribers',
  videoCountLabel: 'videos',
  clearHistory: 'Clear history',
  emptyHistory: 'Your watch history is empty.',
  emptyWatchLater: 'Your Watch Later list is empty.',
  emptyLiked: 'You have not liked any videos yet.',
  emptySubscriptions: 'You have not subscribed to any channels yet.',
  emptyShorts: 'No shorts yet.',
  createPlaylist: 'Create playlist',
  playlistPlaceholder: 'New playlist name...',
  add: 'Create',
  emptyPlaylists: 'No playlists yet.',
  backToPlaylists: 'Back to playlists',
  noVideosInPlaylist: 'No videos in this playlist yet.',
  libraryTitle: 'Your Library',
  recentHistory: 'Recently Watched',
  watchLaterTitle: 'Watch Later',
  likedTitle: 'Liked Videos',
  subscriptionsTitle: 'Subscriptions',
  shortsTitle: 'Shorts',
  allCategories: 'All',
  showAll: 'View all',
  savedCount: 'saved',
  videosUnit: 'videos',
  viewsUnit: 'views',
  noViews: 'No views',
  justNow: 'Just now',
  minutesAgo: (n) => `${n}m ago`,
  hoursAgo: (n) => `${n}h ago`,
  daysAgo: (n) => `${n}d ago`,
  weeksAgo: (n) => `${n}w ago`,
  monthsAgo: (n) => `${n}mo ago`,
  yearsAgo: (n) => `${n}y ago`,
  subscribe: 'Subscribe',
  subscribed: 'Subscribed',
  share: 'Share',
  save: 'Save',
  messageCreator: 'Message',
  messagesClosed: 'Messages closed',
  comments: 'Comments',
  suggestedVideos: 'Up Next',
};

const CATEGORY_EN: Record<string, string> = {
  الكل: 'All',
  'تقنية وبرمجة': 'Tech & Coding',
  'علوم وفضاء': 'Science & Space',
  'سفر وطبيعة': 'Travel & Nature',
  'طبخ ومذاق': 'Cooking & Food',
  'فن وخط عربي': 'Art & Calligraphy',
  'هندسة وعمارة': 'Engineering & Architecture',
  تعليم: 'Education',
  بودكاست: 'Podcasts',
  ألعاب: 'Gaming',
  رياضة: 'Sports',
  'تاريخ وحضارة': 'History & Heritage',
  'قصص وأفلام': 'Stories & Film',
};

export function translateCategory(category: string, lang: AppLanguage): string {
  if (lang === 'en') {
    return CATEGORY_EN[category] || category;
  }
  return category;
}

export function formatViewsLocalized(count: number, lang: AppLanguage): string {
  if (lang === 'ar') {
    if (!count || count <= 0) return 'لا توجد مشاهدات';
    if (count < 1000) return `${count} مشاهدة`;
    if (count < 1_000_000) return `${(count / 1000).toFixed(count < 10_000 ? 1 : 0)} ألف مشاهدة`;
    return `${(count / 1_000_000).toFixed(1)} مليون مشاهدة`;
  }
  if (!count || count <= 0) return 'No views';
  if (count === 1) return '1 view';
  if (count < 1000) return `${count} views`;
  if (count < 1_000_000) return `${(count / 1000).toFixed(count < 10_000 ? 1 : 0)}K views`;
  return `${(count / 1_000_000).toFixed(1)}M views`;
}

export function formatRelativeDateLocalized(ms: number, lang: AppLanguage): string {
  const dict = lang === 'en' ? EN : AR;
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return dict.justNow;
  const min = Math.floor(diffSec / 60);
  if (min < 60) return dict.minutesAgo(min);
  const hr = Math.floor(min / 60);
  if (hr < 24) return dict.hoursAgo(hr);
  const days = Math.floor(hr / 24);
  if (days < 7) return dict.daysAgo(days);
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return dict.weeksAgo(weeks);
  const months = Math.floor(days / 30);
  if (months < 12) return dict.monthsAgo(months);
  const years = Math.floor(days / 365);
  return dict.yearsAgo(years);
}

interface I18nContextValue {
  lang: AppLanguage;
  dir: 'rtl' | 'ltr';
  t: TranslationDict;
  trCat: (cat: string) => string;
  fmtViews: (count: number) => string;
  fmtDate: (ms: number) => string;
}

const defaultCtx: I18nContextValue = {
  lang: 'ar',
  dir: 'rtl',
  t: AR,
  trCat: (cat) => cat,
  fmtViews: (c) => formatViewsLocalized(c, 'ar'),
  fmtDate: (ms) => formatRelativeDateLocalized(ms, 'ar'),
};

const I18nContext = createContext<I18nContextValue>(defaultCtx);

export const I18nProvider: React.FC<{ language: AppLanguage; children: React.ReactNode }> = ({
  language,
  children,
}) => {
  const value = useMemo<I18nContextValue>(
    () => ({
      lang: language,
      dir: language === 'en' ? 'ltr' : 'rtl',
      t: language === 'en' ? EN : AR,
      trCat: (cat) => translateCategory(cat, language),
      fmtViews: (c) => formatViewsLocalized(c, language),
      fmtDate: (ms) => formatRelativeDateLocalized(ms, language),
    }),
    [language]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
