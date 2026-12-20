import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Keyboard,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Search,
  Settings,
  Tv,
  Upload,
  X,
} from 'lucide-react';
import { Channel, Video } from '../types/arabtube';
import { ChannelAvatar } from './ChannelAvatar';
import { BrandMark } from './BrandMark';
import { useI18n } from '../lib/i18n';

interface HeaderProps {
  user: User | null;
  myChannel: Channel | null;
  searchQuery: string;
  recentSearches: string[];
  allVideos: Video[];
  onToggleSidebar: () => void;
  onGoHome: () => void;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  onOpenUpload: () => void;
  onOpenSettings: () => void;
  onOpenMessages: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenStudio: () => void;
  onOpenShortcuts: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  myChannel,
  searchQuery,
  recentSearches,
  allVideos,
  onToggleSidebar,
  onGoHome,
  onSearchChange,
  onSearchSubmit,
  onOpenUpload,
  onOpenSettings,
  onOpenMessages,
  onSignIn,
  onSignOut,
  onOpenStudio,
  onOpenShortcuts,
}) => {
  const { t } = useI18n();
  const [searchFocused, setSearchFocused] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const suggestions = searchQuery.trim()
    ? allVideos
        .filter((v) =>
          `${v.title} ${v.channelName} ${v.category}`
            .toLowerCase()
            .includes(searchQuery.trim().toLowerCase())
        )
        .slice(0, 5)
        .map((v) => v.title)
    : recentSearches.slice(0, 5);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    onSearchSubmit(searchQuery);
  };

  return (
    <header className="sticky top-0 z-40 h-16 px-3 sm:px-5 bg-[#FAF8F4]/95 dark:bg-[#090C0B]/95 backdrop-blur-md border-b border-zinc-200/90 dark:border-zinc-800/80 flex items-center justify-between gap-3 sm:gap-8 relative">
      <div aria-hidden="true" className="zellige-frieze absolute bottom-0 inset-x-0 h-[8px] opacity-100 pointer-events-none" />
      {/* Zone 1: Menu + BrandMark */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={t.toggleSidebar}
          className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onGoHome}
          className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded-lg px-1"
        >
          <BrandMark size="md" />
        </button>
      </div>

      {/* Zone 2: Functional Search Bar */}
      <div ref={searchBoxRef} className="relative flex-1 max-w-xl min-w-0">
        <form onSubmit={handleSubmit} className="flex items-center">
          <div className="relative flex-1 flex items-center">
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full h-10 ps-4 pe-9 rounded-s-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#121715] text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-red-600 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label={t.clearSearch}
                onClick={() => onSearchChange('')}
                className="absolute end-2.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            aria-label={t.search}
            className="h-10 px-4 sm:px-5 rounded-e-full border border-s-0 border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-[#19201D] hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 transition-colors flex items-center justify-center shrink-0"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>

        {searchFocused && suggestions.length > 0 && (
          <div className="absolute top-12 inset-x-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121715] shadow-2xl py-2 z-50">
            {suggestions.map((text) => (
              <button
                key={text}
                type="button"
                onClick={() => {
                  onSearchChange(text);
                  setSearchFocused(false);
                  onSearchSubmit(text);
                }}
                className="w-full px-4 py-2 text-sm text-start text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 transition-colors"
              >
                <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span className="truncate">{text}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Zone 3: Primary Action + Account Menu */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenUpload}
          className="h-10 px-3 sm:px-4 rounded-xl bg-red-700 hover:bg-red-600 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Upload className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">{t.uploadVideo}</span>
        </button>

        {user ? (
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((o) => !o)}
              aria-label={t.myAccount}
              className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              <ChannelAvatar
                name={myChannel?.displayName || user.displayName || t.myAccount}
                initials={myChannel?.avatarInitials || 'أ'}
                color={myChannel?.avatarColor || '#B91C1C'}
                avatarUrl={myChannel?.avatarUrl || user.photoURL || undefined}
                size="md"
              />
            </button>

            {profileOpen && (
              <div className="absolute end-0 top-12 w-64 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121715] shadow-2xl py-2 z-50 text-sm">
                <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800">
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {myChannel?.displayName || user.displayName}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    @{myChannel?.handle || 'creator'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onOpenStudio();
                    setProfileOpen(false);
                  }}
                  className="w-full px-4 py-2.5 flex items-center gap-3 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <Tv className="w-4 h-4 shrink-0" />
                  <span>{t.myChannelStudio}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenMessages();
                    setProfileOpen(false);
                  }}
                  className="w-full px-4 py-2.5 flex items-center gap-3 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <MessageSquare className="w-4 h-4 shrink-0" />
                  <span>{t.directMessages}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenSettings();
                    setProfileOpen(false);
                  }}
                  className="w-full px-4 py-2.5 flex items-center gap-3 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <Settings className="w-4 h-4 shrink-0" />
                  <span>{t.settings}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenShortcuts();
                    setProfileOpen(false);
                  }}
                  className="w-full px-4 py-2.5 flex items-center gap-3 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <Keyboard className="w-4 h-4 shrink-0" />
                  <span>{t.keyboardShortcuts}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    setProfileOpen(false);
                  }}
                  className="w-full px-4 py-2.5 flex items-center gap-3 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>{t.signOut}</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label={t.settings}
              className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onSignIn}
              className="h-10 px-3 sm:px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">{t.signIn}</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
