import React, { useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { Edit3, ImagePlus, LogIn, Save, Shield, Trash2, Upload } from 'lucide-react';
import { Channel, Video, VideoVisibility } from '../types/arabtube';
import { DEFAULT_BANNER_THEMES } from '../data/constants';
import { formatViews } from '../lib/format';
import { uploadMediaFile } from '../lib/upload';
import { ChannelAvatar } from './ChannelAvatar';

interface StudioViewProps {
  user: User | null;
  channel: Channel | null;
  myVideos: Video[];
  onSignIn: () => void;
  onOpenUpload: () => void;
  onEditVideo: (video: Video) => void;
  onDeleteVideo: (video: Video) => Promise<void>;
  onOpenVideo: (video: Video) => void;
  onUpdateChannel: (data: {
    displayName: string;
    handle: string;
    bio: string;
    bannerTheme: string;
    avatarUrl: string;
    watermarkUrl: string;
    allowMessages: boolean;
  }) => Promise<void>;
}

const VISIBILITY_LABELS: Record<VideoVisibility, string> = {
  public: 'علني',
  private: 'خاص',
  draft: 'مسودة',
  scheduled: 'مجدول',
};

export const StudioView: React.FC<StudioViewProps> = ({
  user,
  channel,
  myVideos,
  onSignIn,
  onOpenUpload,
  onEditVideo,
  onDeleteVideo,
  onOpenVideo,
  onUpdateChannel,
}) => {
  const [editingProfile, setEditingProfile] = useState(false);
  const [displayName, setDisplayName] = useState(channel?.displayName || '');
  const [handle, setHandle] = useState(channel?.handle || '');
  const [bio, setBio] = useState(channel?.bio || '');
  const [bannerTheme, setBannerTheme] = useState(channel?.bannerTheme || 'emerald-mashrabiya');
  const [avatarUrl, setAvatarUrl] = useState(channel?.avatarUrl || '');
  const [watermarkUrl, setWatermarkUrl] = useState(channel?.watermarkUrl || '');
  const [allowMessages, setAllowMessages] = useState(channel?.allowMessages !== false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingWatermark, setUploadingWatermark] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [saving, setSaving] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const watermarkInputRef = useRef<HTMLInputElement>(null);

  if (!user || !channel) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center space-y-5">
        <h1 className="font-display font-bold text-2xl text-zinc-950 dark:text-white">
          استوديو قناتك على مغربتيوب
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
          سجّل دخولك لإنشاء قناتك، رفع الفيديوهات والشورتس من جهازك، وإدارة محتواك مجاناً بالكامل بدون إعلانات أو رسوم اشتراك.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="h-11 px-6 rounded-xl bg-red-700 hover:bg-red-600 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors"
        >
          <LogIn className="w-4 h-4" />
          تسجيل الدخول بحساب Google
        </button>
      </div>
    );
  }

  const totalViews = myVideos.reduce((acc, v) => acc + v.viewsCount, 0);
  const totalLikes = myVideos.reduce((acc, v) => acc + v.likesCount, 0);

  const openProfileEdit = () => {
    setDisplayName(channel.displayName);
    setHandle(channel.handle);
    setBio(channel.bio);
    setBannerTheme(channel.bannerTheme);
    setAvatarUrl(channel.avatarUrl || '');
    setWatermarkUrl(channel.watermarkUrl || '');
    setAllowMessages(channel.allowMessages !== false);
    setUploadError('');
    setEditingProfile(true);
  };

  const handleImageUpload = async (file: File, kind: 'avatar' | 'watermark') => {
    setUploadError('');
    if (!file.type.startsWith('image/')) {
      setUploadError('يرجى اختيار ملف صورة صالح (JPG / PNG / WebP).');
      return;
    }
    if (kind === 'avatar') setUploadingAvatar(true);
    else setUploadingWatermark(true);

    try {
      const res = await uploadMediaFile(file, file.type);
      if (kind === 'avatar') setAvatarUrl(res.url);
      else setWatermarkUrl(res.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'تعذر رفع الصورة.');
    } finally {
      if (kind === 'avatar') setUploadingAvatar(false);
      else setUploadingWatermark(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onUpdateChannel({
        displayName,
        handle,
        bio,
        bannerTheme,
        avatarUrl,
        watermarkUrl,
        allowMessages,
      });
      setEditingProfile(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <ChannelAvatar
            name={channel.displayName}
            initials={channel.avatarInitials}
            color={channel.avatarColor}
            avatarUrl={channel.avatarUrl}
            size="xl"
          />
          <div>
            <h1 className="font-display font-bold text-2xl text-zinc-950 dark:text-white">
              {channel.displayName}
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
              @{channel.handle} · {channel.allowMessages ? 'الرسائل مفتوحة' : 'الرسائل مغلقة'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={openProfileEdit}
            className="h-10 px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Edit3 className="w-4 h-4" />
            تعديل القناة
          </button>
          <button
            type="button"
            onClick={onOpenUpload}
            className="h-10 px-5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            رفع فيديو جديد
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'الفيديوهات المرفوعة', value: myVideos.length },
          { label: 'المشتركين', value: channel.subscribersCount },
          { label: 'إجمالي المشاهدات', value: totalViews },
          { label: 'إجمالي الإعجابات', value: totalLikes },
        ].map((stat) => (
          <div
            key={stat.label}
            className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#101513]"
          >
            <div className="text-xs text-zinc-500 dark:text-zinc-400">{stat.label}</div>
            <div className="mt-2 text-2xl font-display font-bold tabular-nums text-zinc-950 dark:text-white">
              {stat.value.toLocaleString('en-US')}
            </div>
          </div>
        ))}
      </div>

      {/* Profile Editor */}
      {editingProfile && (
        <form
          onSubmit={handleSaveProfile}
          className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#101513] space-y-5"
        >
          <h2 className="font-display font-bold text-lg text-zinc-950 dark:text-white">
            تخصيص بيانات القناة والهوية
          </h2>

          {uploadError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs">
              {uploadError}
            </div>
          )}

          {/* Avatar & Watermark Upload */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0F0E] flex items-center gap-4">
              <ChannelAvatar
                name={displayName || channel.displayName}
                initials={channel.avatarInitials}
                color={channel.avatarColor}
                avatarUrl={avatarUrl || undefined}
                size="xl"
              />
              <div className="space-y-2">
                <div className="text-xs font-semibold">صورة القناة</div>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageUpload(file, 'avatar');
                  }}
                />
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                  className="h-8 px-3 rounded-lg bg-red-700 hover:bg-red-600 text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingAvatar ? 'جارٍ الرفع...' : 'تغيير الصورة'}
                </button>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0F0E] flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 flex items-center justify-center overflow-hidden bg-zinc-50 dark:bg-zinc-900 shrink-0">
                {watermarkUrl ? (
                  <img
                    src={watermarkUrl}
                    alt="العلامة المائية"
                    className="w-full h-full object-contain p-1"
                  />
                ) : (
                  <ImagePlus className="w-5 h-5 text-zinc-400" />
                )}
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold">العلامة المائية للفيديوهات</div>
                <input
                  ref={watermarkInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageUpload(file, 'watermark');
                  }}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={uploadingWatermark}
                    onClick={() => watermarkInputRef.current?.click()}
                    className="h-8 px-3 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    {uploadingWatermark ? 'جارٍ الرفع...' : 'رفع شعار'}
                  </button>
                  {watermarkUrl && (
                    <button
                      type="button"
                      onClick={() => setWatermarkUrl('')}
                      className="text-xs text-rose-600 hover:underline"
                    >
                      إزالة
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-sm">
              <span className="text-zinc-600 dark:text-zinc-400">اسم القناة</span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0F0E] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-red-600"
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="text-zinc-600 dark:text-zinc-400">المعرّف (Handle بالإنجليزية)</span>
              <input
                type="text"
                dir="ltr"
                required
                maxLength={50}
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0F0E] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-red-600"
              />
            </label>
          </div>
          <label className="block space-y-1.5 text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">نبذة عن القناة</span>
            <textarea
              rows={3}
              maxLength={600}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full p-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0F0E] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-red-600 resize-none"
            />
          </label>
          <div className="space-y-1.5 text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">طابع غلاف القناة</span>
            <div className="flex flex-wrap gap-2">
              {DEFAULT_BANNER_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setBannerTheme(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                    bannerTheme === t.id
                      ? 'border-red-600 bg-red-600/12 text-red-700 dark:text-red-300 font-semibold'
                      : 'border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-start gap-3 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0F0E] cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={allowMessages}
              onChange={(e) => setAllowMessages(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-red-600"
            />
            <div>
              <div className="font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-amber-500" />
                السماح للمشاهدين بمراسلتي عبر الرسائل المباشرة
              </div>
              <p className="text-zinc-500 mt-0.5">
                يمكنك إغلاق الرسائل لمنع الإزعاج في أي وقت.
              </p>
            </div>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className="h-9 px-4 rounded-xl text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 px-5 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-60 text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              حفظ التعديلات
            </button>
          </div>
        </form>
      )}

      {/* Uploaded Videos Table */}
      <section className="space-y-4">
        <h2 className="font-display font-bold text-lg text-zinc-950 dark:text-white">
          محتوى قناتك
        </h2>
        {myVideos.length === 0 ? (
          <div className="py-16 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 text-center space-y-3">
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              لم تقم برفع أي فيديو بعد. شارك أول محتوى لك على مغربتيوب!
            </p>
            <button
              type="button"
              onClick={onOpenUpload}
              className="h-9 px-4 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              رفع أول فيديو
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-sm text-start">
              <thead className="bg-zinc-100 dark:bg-[#101513] text-xs text-zinc-500 dark:text-zinc-400">
                <tr>
                  <th className="py-3 px-4 text-start font-medium">الفيديو</th>
                  <th className="py-3 px-4 text-start font-medium">الحالة</th>
                  <th className="py-3 px-4 text-start font-medium">النوع</th>
                  <th className="py-3 px-4 text-start font-medium">المشاهدات</th>
                  <th className="py-3 px-4 text-start font-medium">الإعجابات</th>
                  <th className="py-3 px-4 text-end font-medium">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {myVideos.map((v) => (
                  <tr key={v.id} className="hover:bg-zinc-50 dark:hover:bg-[#101513]/60">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onOpenVideo(v)}
                        className="font-medium text-zinc-900 dark:text-zinc-100 hover:text-red-700 dark:hover:text-red-400 text-start line-clamp-1"
                      >
                        {v.title}
                      </button>
                      <div className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                        {v.category} · {v.duration}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-zinc-600 dark:text-zinc-300">
                      <span>{VISIBILITY_LABELS[v.visibility] || 'علني'}</span>
                      {v.visibility === 'scheduled' && v.scheduledFor && (
                        <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5" dir="ltr">
                          {v.scheduledFor.replace('T', ' ')}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-zinc-600 dark:text-zinc-400">
                      {v.isShort ? 'شورتس' : 'فيديو'}
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums">{formatViews(v.viewsCount)}</td>
                    <td className="py-3 px-4 text-xs tabular-nums">{v.likesCount}</td>
                    <td className="py-3 px-4 text-end">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditVideo(v)}
                          aria-label="تعديل الفيديو"
                          className="w-8 h-8 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-300"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteVideo(v)}
                          aria-label="حذف الفيديو"
                          className="w-8 h-8 rounded-lg hover:bg-rose-500/15 flex items-center justify-center text-rose-600 dark:text-rose-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
