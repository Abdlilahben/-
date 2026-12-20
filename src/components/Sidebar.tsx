import React from 'react';
import {
  Clock,
  Film,
  Flame,
  History,
  Home,
  Library,
  ListVideo,
  MessageSquare,
  Settings,
  ThumbsUp,
  Tv,
  Users,
} from 'lucide-react';
import { AppView, SubscriptionItem } from '../types/arabtube';
import { ARABIC_CATEGORIES } from '../data/constants';
import { ChannelAvatar } from './ChannelAvatar';
import { useI18n } from '../lib/i18n';

interface SidebarProps {
  open: boolean;
  view: AppView;
  activeCategory: string;
  subscriptions: SubscriptionItem[];
  onNavigate: (view: AppView) => void;
  onSelectCategory: (cat: string) => void;
  onOpenChannel: (channelId: string) => void;
  onOpenSettings: () => void;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  open,
  view,
  activeCategory,
  subscriptions,
  onNavigate,
  onSelectCategory,
  onOpenChannel,
  onOpenSettings,
  onCloseMobile,
}) => {
  const { t, trCat } = useI18n();

  const navBtn = (targetView: AppView, label: string, Icon: React.ElementType) => {
    const active = view === targetView;
    return (
      <button
        type="button"
        onClick={() => {
          onNavigate(targetView);
          onCloseMobile();
        }}
        className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-sm transition-colors whitespace-nowrap ${
          active
            ? 'bg-red-700/12 dark:bg-red-500/15 text-red-800 dark:text-red-300 font-semibold'
            : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60'
        }`}
      >
        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-red-600 dark:text-red-400' : ''}`} />
        <span className="truncate">{label}</span>
      </button>
    );
  };

  if (!open) {
    return (
      <aside className="hidden lg:flex flex-col items-center w-[74px] shrink-0 sticky top-16 h-[calc(100vh-4rem)] border-e border-zinc-200 dark:border-zinc-800/70 py-3 px-1.5 gap-1 bg-[#FAF8F4] dark:bg-[#090C0B]">
        {[
          { v: 'home' as AppView, l: t.home, I: Home },
          { v: 'shorts' as AppView, l: t.shorts, I: Flame },
          { v: 'subscriptions' as AppView, l: t.subscriptions, I: Users },
          { v: 'messages' as AppView, l: t.messages, I: MessageSquare },
          { v: 'library' as AppView, l: t.library, I: Library },
        ].map(({ v, l, I }) => (
          <button
            key={v}
            type="button"
            onClick={() => onNavigate(v)}
            className={`w-full py-3 rounded-xl flex flex-col items-center gap-1 text-[11px] transition-colors ${
              view === v
                ? 'bg-red-700/12 dark:bg-red-500/15 text-red-700 dark:text-red-300 font-medium'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60'
            }`}
          >
            <I className="w-5 h-5" />
            <span className="truncate max-w-full px-0.5">{l}</span>
          </button>
        ))}
      </aside>
    );
  }

  return (
    <>
      <div
        onClick={onCloseMobile}
        className="fixed inset-0 top-16 bg-black/50 z-30 lg:hidden"
      />
      <aside className="fixed lg:sticky top-16 start-0 z-40 w-60 shrink-0 h-[calc(100vh-4rem)] overflow-y-auto border-e border-zinc-200 dark:border-zinc-800/70 bg-[#FAF8F4] dark:bg-[#090C0B] p-3 flex flex-col gap-1">
        <div className="space-y-0.5">
          {navBtn('home', t.home, Home)}
          {navBtn('shorts', t.shorts, Flame)}
          {navBtn('subscriptions', t.subscriptions, Users)}
          {navBtn('messages', t.directMessages, MessageSquare)}
        </div>

        <hr className="my-2.5 border-zinc-200 dark:border-zinc-800/80" />

        <div className="space-y-0.5">
          <div className="px-3 py-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            {t.yourLibrary}
          </div>
          {navBtn('library', t.you, Library)}
          {navBtn('history', t.history, History)}
          {navBtn('playlists', t.playlists, ListVideo)}
          {navBtn('watch-later', t.watchLater, Clock)}
          {navBtn('liked', t.liked, ThumbsUp)}
          {navBtn('studio', t.myChannelStudio, Tv)}
        </div>

        {subscriptions.length > 0 && (
          <>
            <hr className="my-2.5 border-zinc-200 dark:border-zinc-800/80" />
            <div className="space-y-0.5">
              <div className="px-3 py-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                {t.subscribedChannels}
              </div>
              {subscriptions.slice(0, 8).map((sub) => (
                <button
                  key={sub.channelId}
                  type="button"
                  onClick={() => {
                    onOpenChannel(sub.channelId);
                    onCloseMobile();
                  }}
                  className="w-full px-3 py-2 rounded-xl flex items-center gap-2.5 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60 transition-colors"
                >
                  <ChannelAvatar
                    name={sub.channelName}
                    initials={sub.avatarInitials}
                    color={sub.avatarColor}
                    size="xs"
                  />
                  <span className="truncate">{sub.channelName}</span>
                </button>
              ))}
            </div>
          </>
        )}

        <hr className="my-2.5 border-zinc-200 dark:border-zinc-800/80" />

        <div className="space-y-0.5">
          <div className="px-3 py-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            {t.explore}
          </div>
          {ARABIC_CATEGORIES.filter((c) => c !== 'الكل').map((cat) => {
            const active = view === 'home' && activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  onSelectCategory(cat);
                  onNavigate('home');
                  onCloseMobile();
                }}
                className={`w-full px-3 py-2 rounded-xl flex items-center gap-3 text-sm transition-colors ${
                  active
                    ? 'bg-red-700/12 dark:bg-red-500/15 text-red-700 dark:text-red-300 font-medium'
                    : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60'
                }`}
              >
                <Film className="w-4 h-4 shrink-0 opacity-70" />
                <span className="truncate">{trCat(cat)}</span>
              </button>
            );
          })}
        </div>

        <hr className="my-2.5 border-zinc-200 dark:border-zinc-800/80" />

        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60 transition-colors"
        >
          <Settings className="w-4 h-4 shrink-0" />
          <span>{t.settings}</span>
        </button>

        <footer className="mt-auto pt-3 px-3 pb-2 text-[11px] leading-relaxed text-zinc-500">
          {t.sidebarFooter}
        </footer>
      </aside>
    </>
  );
};
