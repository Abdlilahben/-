import React from 'react';
import { Eye, LogIn, ShieldCheck, Upload } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { useI18n } from '../lib/i18n';

interface WelcomeAuthScreenProps {
  onSignIn: () => void;
  onContinueAsGuest: () => void;
  loading?: boolean;
}

export const WelcomeAuthScreen: React.FC<WelcomeAuthScreenProps> = ({
  onSignIn,
  onContinueAsGuest,
  loading = false,
}) => {
  const { t, dir, lang } = useI18n();

  return (
    <div
      dir={dir}
      className="min-h-screen bg-[#FAF8F4] dark:bg-[#090C0B] text-zinc-950 dark:text-zinc-100 arabesque-pattern flex items-center justify-center p-6 relative overflow-hidden"
    >
      {/* Subtle geometric arch glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 start-1/2 -translate-x-1/2 w-[640px] h-[640px] rounded-full bg-red-600/10 dark:bg-red-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 end-1/4 w-[480px] h-[480px] rounded-full bg-amber-500/10 dark:bg-amber-500/8 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 rounded-3xl overflow-hidden border border-zinc-200 dark:border-zinc-800/80 bg-white/95 dark:bg-[#101513]/95 shadow-2xl backdrop-blur-sm">
        <div aria-hidden="true" className="zellige-frieze h-[12px] lg:col-span-2" />
        {/* Brand & Identity */}
        <div className="p-8 sm:p-10 zellige-panel text-white flex flex-col justify-between relative overflow-hidden">
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/15 pointer-events-none" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-3">
              <BrandMark size="lg" showText={false} />
              <span className={`${lang === 'ar' ? 'font-arabesque' : 'font-display'} text-3xl font-bold text-white`}>
                {t.brandName}
              </span>
            </div>
            <h1 className="mt-7 font-display font-bold text-2xl sm:text-3xl leading-snug text-balance">
              {t.welcomeHeadline}
            </h1>
            <p className="mt-3 text-sm text-white/85 leading-relaxed">
              {t.welcomeSub}
            </p>
          </div>

          <div className="relative z-10 mt-10 space-y-3 text-xs text-white/85">
            <div className="flex items-center gap-2.5">
              <Upload className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{t.welcomeFeature1}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{t.welcomeFeature2}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Eye className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{t.welcomeFeature3}</span>
            </div>
          </div>
        </div>

        {/* Sign In / Guest Actions */}
        <div className="p-8 sm:p-10 flex flex-col justify-center space-y-6">
          <div>
            <h2 className="font-display font-bold text-xl text-zinc-950 dark:text-white">
              {t.welcomeTitle}
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {t.welcomeDesc}
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={onSignIn}
              className="w-full h-12 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-60 text-white font-medium text-sm inline-flex items-center justify-center gap-2.5 transition-colors shadow-sm"
            >
              <LogIn className="w-4 h-4" />
              <span>{t.signInGoogle}</span>
            </button>

            <button
              type="button"
              onClick={onContinueAsGuest}
              className="w-full h-12 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 text-zinc-800 dark:text-zinc-200 font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>{t.continueAsGuest}</span>
            </button>
          </div>

          <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-500 text-center">
            {t.guestNotice}
          </p>
        </div>
      </div>
    </div>
  );
};
