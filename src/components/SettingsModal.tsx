import React, { useState } from 'react';
import {
  Bell,
  Check,
  Globe,
  Keyboard,
  MessageSquare,
  Moon,
  Palette,
  PlayCircle,
  Shield,
  Sliders,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { Channel, UserSettings } from '../types/arabtube';
import { INTEREST_CATEGORIES } from '../data/constants';
import { useI18n } from '../lib/i18n';

interface SettingsModalProps {
  open: boolean;
  settings: UserSettings;
  myChannel: Channel | null;
  onClose: () => void;
  onChangeSettings: (next: UserSettings) => void;
  onSaveChannelPrivacy: (updates: { allowMessages: boolean; interests: string[] }) => Promise<void>;
  onOpenShortcuts: () => void;
}

type SettingsTab = 'appearance' | 'playback' | 'privacy' | 'interests' | 'notifications';

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  myChannel,
  onClose,
  onChangeSettings,
  onSaveChannelPrivacy,
  onOpenShortcuts,
}) => {
  const { t, trCat } = useI18n();
  const [tab, setTab] = useState<SettingsTab>('appearance');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const normalizedAccent = settings.accent === 'emerald' ? 'red' : settings.accent;

  const update = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    onChangeSettings({ ...settings, [key]: value });
  };

  const toggleInterest = async (cat: string) => {
    if (!myChannel) return;
    const current = myChannel.interests || [];
    const next = current.includes(cat) ? current.filter((c) => c !== cat) : [...current, cat];
    setSaving(true);
    try {
      await onSaveChannelPrivacy({ allowMessages: myChannel.allowMessages, interests: next });
    } finally {
      setSaving(false);
    }
  };

  const toggleAllowMessages = async () => {
    if (!myChannel) return;
    setSaving(true);
    try {
      await onSaveChannelPrivacy({
        allowMessages: !myChannel.allowMessages,
        interests: myChannel.interests || [],
      });
    } finally {
      setSaving(false);
    }
  };

  const tabs: Array<{ id: SettingsTab; label: string; Icon: React.ElementType }> = [
    { id: 'appearance', label: t.tabAppearance, Icon: Palette },
    { id: 'playback', label: t.tabPlayback, Icon: PlayCircle },
    { id: 'privacy', label: t.tabPrivacy, Icon: Shield },
    { id: 'interests', label: t.tabInterests, Icon: Sparkles },
    { id: 'notifications', label: t.tabNotifications, Icon: Bell },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl h-[82vh] max-h-[680px] rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#101513] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-red-600 dark:text-red-400" />
            <h2 className="font-display font-bold text-lg text-zinc-950 dark:text-white">
              {t.settingsTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeSettings}
            className="w-9 h-9 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
          {/* Nav */}
          <nav className="sm:w-56 shrink-0 border-b sm:border-b-0 sm:border-e border-zinc-200 dark:border-zinc-800 p-3 flex sm:flex-col gap-1 overflow-x-auto no-scrollbar">
            {tabs.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3.5 py-2.5 rounded-xl flex items-center gap-2.5 text-sm whitespace-nowrap transition-colors ${
                  tab === id
                    ? 'bg-red-600/15 text-red-700 dark:text-red-300 font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenShortcuts();
              }}
              className="mt-auto px-3.5 py-2.5 rounded-xl hidden sm:flex items-center gap-2.5 text-sm text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
            >
              <Keyboard className="w-4 h-4 shrink-0" />
              <span>{t.keyboardShortcuts}</span>
            </button>
          </nav>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm">
            {tab === 'appearance' && (
              <>
                <div className="space-y-3">
                  <h3 className="font-display font-semibold text-base">{t.themeSection}</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => update('theme', 'dark')}
                      className={`p-4 rounded-2xl border flex items-center gap-3 transition-colors ${
                        settings.theme === 'dark'
                          ? 'border-red-600 bg-red-600/10 text-red-700 dark:text-red-300'
                          : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                      }`}
                    >
                      <Moon className="w-5 h-5 shrink-0" />
                      <div className="text-start">
                        <div className="font-semibold">{t.darkMode}</div>
                        <div className="text-xs opacity-70">{t.darkModeDesc}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => update('theme', 'light')}
                      className={`p-4 rounded-2xl border flex items-center gap-3 transition-colors ${
                        settings.theme === 'light'
                          ? 'border-red-600 bg-red-600/10 text-red-700 dark:text-red-300'
                          : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                      }`}
                    >
                      <Sun className="w-5 h-5 shrink-0" />
                      <div className="text-start">
                        <div className="font-semibold">{t.lightMode}</div>
                        <div className="text-xs opacity-70">{t.lightModeDesc}</div>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                  <h3 className="font-display font-semibold text-base flex items-center gap-2">
                    <Globe className="w-4 h-4 text-red-600 dark:text-red-400" />
                    {t.languageSection}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ['ar', t.langArabic],
                        ['en', t.langEnglish],
                      ] as const
                    ).map(([code, label]) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => update('language', code)}
                        className={`px-4 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                          settings.language === code
                            ? 'border-red-600 bg-red-600/15 text-red-700 dark:text-red-300'
                            : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
                        }`}
                      >
                        {settings.language === code && <Check className="w-3.5 h-3.5 shrink-0" />}
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                  <h3 className="font-display font-semibold text-base">{t.accentSection}</h3>
                  <div className="flex flex-wrap gap-2.5">
                    {(
                      [
                        ['red', t.accentRed, '#B91C1C'],
                        ['amber', t.accentAmber, '#D97706'],
                        ['cobalt', t.accentCobalt, '#2563EB'],
                      ] as const
                    ).map(([id, label, color]) => {
                      const active = normalizedAccent === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => update('accent', id)}
                          className={`px-4 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 transition-colors ${
                            active
                              ? 'border-red-600 bg-red-600/12 text-zinc-950 dark:text-white ring-2 ring-red-600/20'
                              : 'border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0 flex items-center justify-center"
                            style={{ backgroundColor: color }}
                          >
                            {active && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                          </span>
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {tab === 'playback' && (
              <div className="space-y-4">
                <h3 className="font-display font-semibold text-base">{t.playbackTitle}</h3>
                {[
                  {
                    key: 'autoplayNext' as const,
                    title: t.autoplayNext,
                    desc: t.autoplayNextDesc,
                  },
                  {
                    key: 'showWatermark' as const,
                    title: t.showWatermark,
                    desc: t.showWatermarkDesc,
                  },
                  {
                    key: 'theaterDefault' as const,
                    title: t.theaterDefault,
                    desc: t.theaterDefaultDesc,
                  },
                  {
                    key: 'loopDefault' as const,
                    title: t.loopDefault,
                    desc: t.loopDefaultDesc,
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0B0F0E] cursor-pointer"
                  >
                    <div>
                      <div className="font-medium text-zinc-900 dark:text-zinc-100">
                        {item.title}
                      </div>
                      <div className="text-xs text-zinc-500 mt-0.5">{item.desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings[item.key]}
                      onChange={(e) => update(item.key, e.target.checked)}
                      className="w-4 h-4 accent-red-600 shrink-0"
                    />
                  </label>
                ))}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <label className="block space-y-1.5 text-xs">
                    <span className="text-zinc-600 dark:text-zinc-400">{t.preferredQuality}</span>
                    <select
                      value={settings.defaultQuality}
                      onChange={(e) => update('defaultQuality', e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0B0F0E]"
                    >
                      {['تلقائي', '1080p HD', '720p HD', '480p', '360p'].map((q) => (
                        <option key={q} value={q}>
                          {q === 'تلقائي' ? t.qualityAuto : q}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1.5 text-xs">
                    <span className="text-zinc-600 dark:text-zinc-400">{t.defaultSpeed}</span>
                    <select
                      value={settings.defaultSpeed}
                      onChange={(e) => update('defaultSpeed', Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0B0F0E]"
                    >
                      {[0.75, 1, 1.25, 1.5, 1.75, 2].map((s) => (
                        <option key={s} value={s}>
                          {s === 1 ? t.speedNormal : `${s}x`}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            )}

            {tab === 'privacy' && (
              <div className="space-y-4">
                <h3 className="font-display font-semibold text-base flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-red-600 dark:text-red-400" />
                  {t.privacyTitle}
                </h3>

                {myChannel ? (
                  <label className="flex items-start justify-between gap-4 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0B0F0E] cursor-pointer">
                    <div>
                      <div className="font-medium text-zinc-900 dark:text-zinc-100">
                        {t.allowMessagesLabel}
                      </div>
                      <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                        {t.allowMessagesDesc}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      disabled={saving}
                      checked={myChannel.allowMessages}
                      onChange={toggleAllowMessages}
                      className="mt-1 w-5 h-5 accent-red-600 shrink-0"
                    />
                  </label>
                ) : (
                  <p className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500">
                    {t.privacySignInHint}
                  </p>
                )}
              </div>
            )}

            {tab === 'interests' && (
              <div className="space-y-4">
                <h3 className="font-display font-semibold text-base">{t.interestsTitle}</h3>
                {myChannel ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {INTEREST_CATEGORIES.map((cat) => {
                      const active = myChannel.interests?.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          disabled={saving}
                          onClick={() => toggleInterest(cat)}
                          className={`p-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                            active
                              ? 'border-red-600 bg-red-600/15 text-red-800 dark:text-red-200'
                              : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                          }`}
                        >
                          <span className="truncate">{trCat(cat)}</span>
                          {active && <Check className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500">{t.interestsSignInHint}</p>
                )}
              </div>
            )}

            {tab === 'notifications' && (
              <div className="space-y-4">
                <h3 className="font-display font-semibold text-base">{t.notificationsTitle}</h3>
                {[
                  { key: 'notifyUploads' as const, title: t.notifyUploads },
                  { key: 'notifyReplies' as const, title: t.notifyReplies },
                  { key: 'notifyMessages' as const, title: t.notifyMessages },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0B0F0E] cursor-pointer"
                  >
                    <span className="font-medium">{item.title}</span>
                    <input
                      type="checkbox"
                      checked={settings[item.key]}
                      onChange={(e) => update(item.key, e.target.checked)}
                      className="w-4 h-4 accent-red-600"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
