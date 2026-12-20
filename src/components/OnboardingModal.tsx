import React, { useRef, useState } from 'react';
import { Check, ImagePlus, Shield, Sparkles, Upload } from 'lucide-react';
import { Channel } from '../types/arabtube';
import { DEFAULT_BANNER_THEMES, INTEREST_CATEGORIES } from '../data/constants';
import { uploadMediaFile } from '../lib/upload';
import { ChannelAvatar } from './ChannelAvatar';

interface OnboardingModalProps {
  open: boolean;
  channel: Channel;
  onComplete: (updates: {
    displayName: string;
    handle: string;
    bio: string;
    avatarUrl: string;
    watermarkUrl: string;
    bannerTheme: string;
    allowMessages: boolean;
    interests: string[];
  }) => Promise<void>;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  open,
  channel,
  onComplete,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [displayName, setDisplayName] = useState(channel.displayName);
  const [handle, setHandle] = useState(channel.handle);
  const [bio, setBio] = useState(channel.bio);
  const [avatarUrl, setAvatarUrl] = useState(channel.avatarUrl || '');
  const [watermarkUrl, setWatermarkUrl] = useState(channel.watermarkUrl || '');
  const [bannerTheme, setBannerTheme] = useState(channel.bannerTheme || 'emerald-mashrabiya');
  const [allowMessages, setAllowMessages] = useState(channel.allowMessages !== false);
  const [interests, setInterests] = useState<string[]>(channel.interests || []);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingWatermark, setUploadingWatermark] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const watermarkInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleUploadImage = async (file: File, kind: 'avatar' | 'watermark') => {
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('يرجى اختيار ملف صورة صالح (JPG / PNG / WebP).');
      return;
    }
    if (kind === 'avatar') setUploadingAvatar(true);
    else setUploadingWatermark(true);

    try {
      const res = await uploadMediaFile(file, file.type);
      if (kind === 'avatar') setAvatarUrl(res.url);
      else setWatermarkUrl(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر رفع الصورة.');
    } finally {
      if (kind === 'avatar') setUploadingAvatar(false);
      else setUploadingWatermark(false);
    }
  };

  const toggleInterest = (cat: string) => {
    setInterests((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleNext = () => {
    setError('');
    if (displayName.trim().length < 2) {
      setError('يرجى كتابة اسم القناة (حرفان على الأقل).');
      return;
    }
    setStep(2);
  };

  const handleFinish = async () => {
    setError('');
    setSaving(true);
    try {
      await onComplete({
        displayName,
        handle,
        bio,
        avatarUrl,
        watermarkUrl,
        bannerTheme,
        allowMessages,
        interests: interests.length > 0 ? interests : ['تقنية وبرمجة', 'تعليم'],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ إعدادات القناة.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#101513] shadow-2xl">
        {/* Progress Header */}
        <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-lg text-zinc-950 dark:text-white">
              {step === 1 ? 'تخصيص قناتك للمرة الأولى' : 'اختر المحتوى الذي يهمك'}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              الخطوة {step} من 2 · يمكنك تعديل هذه الخيارات لاحقاً من الإعدادات
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`w-8 h-1.5 rounded-full ${step >= 1 ? 'bg-red-600' : 'bg-zinc-300 dark:bg-zinc-700'}`} />
            <span className={`w-8 h-1.5 rounded-full ${step >= 2 ? 'bg-amber-500' : 'bg-zinc-300 dark:bg-zinc-700'}`} />
          </div>
        </div>

        <div className="p-6 space-y-5 text-sm">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs">
              {error}
            </div>
          )}

          {step === 1 ? (
            <>
              {/* Avatar + Watermark Uploaders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0B0F0E] flex items-center gap-4">
                  <ChannelAvatar
                    name={displayName || 'قناتي'}
                    initials={channel.avatarInitials}
                    color={channel.avatarColor}
                    avatarUrl={avatarUrl || undefined}
                    size="xl"
                  />
                  <div className="min-w-0 space-y-2">
                    <div className="font-semibold text-xs text-zinc-800 dark:text-zinc-200">
                      صورة القناة
                    </div>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadImage(file, 'avatar');
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploadingAvatar}
                      onClick={() => avatarInputRef.current?.click()}
                      className="h-8 px-3 rounded-lg bg-red-700 hover:bg-red-600 text-white text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingAvatar ? 'جارٍ الرفع...' : 'اختر صورة'}
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0B0F0E] flex items-center gap-4">
                  <div className="w-20 h-20 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 flex items-center justify-center overflow-hidden bg-zinc-100 dark:bg-zinc-900 shrink-0">
                    {watermarkUrl ? (
                      <img
                        src={watermarkUrl}
                        alt="العلامة المائية"
                        className="w-full h-full object-contain p-1.5"
                      />
                    ) : (
                      <ImagePlus className="w-6 h-6 text-zinc-400" />
                    )}
                  </div>
                  <div className="min-w-0 space-y-2">
                    <div className="font-semibold text-xs text-zinc-800 dark:text-zinc-200">
                      العلامة المائية (اختياري)
                    </div>
                    <p className="text-[11px] text-zinc-500">تظهر بوضوح خفيف فوق فيديوهاتك</p>
                    <input
                      ref={watermarkInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadImage(file, 'watermark');
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploadingWatermark}
                      onClick={() => watermarkInputRef.current?.click()}
                      className="h-8 px-3 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      {uploadingWatermark ? 'جارٍ الرفع...' : 'رفع شعار'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    اسم القناة
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="مثال: عدسة الشام"
                    className="w-full h-10 px-3.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0B0F0E] focus:outline-none focus:border-red-600"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    المعرّف بالإنجليزية
                  </span>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={50}
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="sham_lens"
                    className="w-full h-10 px-3.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0B0F0E] focus:outline-none focus:border-red-600"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  وصف القناة
                </span>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="عرّف المشاهدين بنوع المحتوى الذي تقدمه..."
                  className="w-full p-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0B0F0E] focus:outline-none focus:border-red-600 resize-none"
                />
              </label>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 block">
                  طابع غلاف القناة
                </span>
                <div className="flex flex-wrap gap-2">
                  {DEFAULT_BANNER_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setBannerTheme(t.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                        bannerTheme === t.id
                          ? 'border-red-600 bg-red-600/15 text-red-700 dark:text-red-300 font-semibold'
                          : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-start gap-3 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0B0F0E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowMessages}
                  onChange={(e) => setAllowMessages(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-red-600"
                />
                <div className="text-xs leading-relaxed">
                  <div className="font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-amber-500" />
                    السماح للجمهور بمراسلتي عبر الرسائل المباشرة
                  </div>
                  <p className="text-zinc-500 dark:text-zinc-400 mt-0.5">
                    يمكنك تعطيل هذا الخيار في أي وقت من الإعدادات لمنع الرسائل المزعجة.
                  </p>
                </div>
              </label>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleNext}
                  className="h-10 px-6 rounded-xl bg-red-700 hover:bg-red-600 text-white font-medium text-sm transition-colors"
                >
                  التالي: اختيار اهتماماتك
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-400">
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <p>
                  اختر التصنيفات التي تفضّل ظهورها أولاً في صفحتك الرئيسية.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {INTEREST_CATEGORIES.map((cat) => {
                  const selected = interests.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleInterest(cat)}
                      className={`p-3 rounded-xl border text-sm font-medium flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? 'border-red-600 bg-red-600/15 text-red-800 dark:text-red-200'
                          : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0B0F0E] text-zinc-700 dark:text-zinc-300 hover:border-zinc-400'
                      }`}
                    >
                      <span className="truncate">{cat}</span>
                      {selected && <Check className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="h-10 px-4 rounded-xl text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm"
                >
                  رجوع
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleFinish}
                  className="h-10 px-6 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-60 text-white font-medium text-sm transition-colors"
                >
                  {saving ? 'جارٍ الحفظ...' : 'ابدأ استخدام مغربتيوب'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
