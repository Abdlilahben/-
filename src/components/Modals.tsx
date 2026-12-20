import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  FileVideo,
  Globe,
  ImagePlus,
  Lock,
  Plus,
  Save,
  Upload,
  X,
} from 'lucide-react';
import { Playlist, Video, VideoVisibility } from '../types/arabtube';
import { ARABIC_CATEGORIES } from '../data/constants';
import { formatTimeSeconds } from '../lib/format';
import { extractVideoMetadata, uploadMediaFile } from '../lib/upload';

export interface UploadSubmitPayload {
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

interface UploadModalProps {
  open: boolean;
  editingVideo: Video | null;
  myVideos: Video[];
  onClose: () => void;
  onSubmit: (data: UploadSubmitPayload) => Promise<void>;
}

const VISIBILITY_OPTIONS: Array<{
  id: VideoVisibility;
  label: string;
  desc: string;
  Icon: React.ElementType;
}> = [
  { id: 'public', label: 'علني', desc: 'يظهر للجميع في مغربتيوب', Icon: Globe },
  { id: 'private', label: 'خاص', desc: 'لك أنت فقط', Icon: Lock },
  { id: 'draft', label: 'مسودة', desc: 'محفوظ قبل النشر', Icon: Save },
  { id: 'scheduled', label: 'مجدول', desc: 'ينشر في وقت محدد', Icon: Calendar },
];

export const UploadModal: React.FC<UploadModalProps> = ({
  open,
  editingVideo,
  myVideos,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('تقنية وبرمجة');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoFileName, setVideoFileName] = useState('');
  const [videoUploadPct, setVideoUploadPct] = useState<number | null>(null);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [thumbnailPreview, setThumbnailPreview] = useState('');
  const [thumbnailUploading, setThumbnailUploading] = useState(false);
  const [autoThumbBlob, setAutoThumbBlob] = useState<Blob | null>(null);
  const [isShort, setIsShort] = useState(false);
  const [visibility, setVisibility] = useState<VideoVisibility>('public');
  const [scheduledFor, setScheduledFor] = useState('');
  const [endScreenVideoId, setEndScreenVideoId] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [draggingVideo, setDraggingVideo] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const videoInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (editingVideo) {
      setTitle(editingVideo.title);
      setDescription(editingVideo.description);
      setCategory(editingVideo.category);
      setVideoUrl(editingVideo.videoUrl);
      setVideoFileName(editingVideo.title);
      setDurationSeconds(editingVideo.durationSeconds);
      setThumbnailUrl(editingVideo.thumbnailUrl);
      setThumbnailPreview(editingVideo.thumbnailUrl);
      setIsShort(editingVideo.isShort);
      setVisibility(editingVideo.visibility || 'public');
      setScheduledFor(editingVideo.scheduledFor || '');
      setEndScreenVideoId(editingVideo.endScreenVideoId || '');
      setTagsRaw(editingVideo.tags.join(', '));
    } else {
      setTitle('');
      setDescription('');
      setCategory('تقنية وبرمجة');
      setVideoUrl('');
      setVideoFileName('');
      setDurationSeconds(0);
      setThumbnailUrl('');
      setThumbnailPreview('');
      setIsShort(false);
      setVisibility('public');
      setScheduledFor('');
      setEndScreenVideoId('');
      setTagsRaw('');
    }
    setAutoThumbBlob(null);
    setVideoUploadPct(null);
    setThumbnailUploading(false);
    setDraggingVideo(false);
    setError('');
  }, [open, editingVideo]);

  if (!open) return null;

  const endScreenCandidates = myVideos.filter((v) => v.id !== editingVideo?.id);

  const handleVideoFile = async (file: File) => {
    setError('');
    if (!file.type.startsWith('video/')) {
      setError('يرجى اختيار ملف فيديو صالح (MP4 أو WebM أو MOV).');
      return;
    }
    if (file.size > 120 * 1024 * 1024) {
      setError('حجم الفيديو يتجاوز الحد المسموح (120 ميجابايت).');
      return;
    }

    setVideoFileName(file.name);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
    }

    try {
      const meta = await extractVideoMetadata(file);
      setDurationSeconds(meta.durationSeconds);
      if (meta.isVertical && meta.durationSeconds <= 90) {
        setIsShort(true);
      }
      if (meta.autoThumbnailBlob && !thumbnailUrl) {
        setAutoThumbBlob(meta.autoThumbnailBlob);
        setThumbnailPreview((prev) => {
          if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
          return URL.createObjectURL(meta.autoThumbnailBlob!);
        });
      }

      setVideoUploadPct(1);
      const uploaded = await uploadMediaFile(file, file.type, (pct) => {
        setVideoUploadPct(pct);
      });
      setVideoUrl(uploaded.url);
      setVideoUploadPct(100);
    } catch (err) {
      setVideoUploadPct(null);
      setVideoUrl('');
      setError(err instanceof Error ? err.message : 'تعذر رفع ملف الفيديو.');
    }
  };

  const handleThumbFile = async (file: File) => {
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('يرجى اختيار صورة صالحة (JPG أو PNG أو WebP).');
      return;
    }
    setThumbnailUploading(true);
    try {
      const uploaded = await uploadMediaFile(file, file.type);
      setThumbnailUrl(uploaded.url);
      setThumbnailPreview(uploaded.url);
      setAutoThumbBlob(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر رفع الصورة المصغّرة.');
    } finally {
      setThumbnailUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < 2) {
      setError('يرجى إدخال عنوان واضح للفيديو.');
      return;
    }
    if (!editingVideo && !videoUrl) {
      setError('يرجى رفع ملف الفيديو من جهازك أولاً.');
      return;
    }
    if (visibility === 'scheduled' && !scheduledFor) {
      setError('يرجى تحديد تاريخ ووقت النشر المجدول.');
      return;
    }

    setSubmitting(true);
    try {
      let finalThumbUrl = thumbnailUrl;
      if (!finalThumbUrl && autoThumbBlob) {
        try {
          const uploadedThumb = await uploadMediaFile(autoThumbBlob, 'image/jpeg');
          finalThumbUrl = uploadedThumb.url;
        } catch {
          finalThumbUrl = '';
        }
      }

      const safeDurationSec = Math.max(1, Math.round(durationSeconds || editingVideo?.durationSeconds || 1));

      await onSubmit({
        title: title.trim(),
        description,
        category,
        videoUrl: editingVideo ? editingVideo.videoUrl : videoUrl,
        thumbnailUrl: finalThumbUrl,
        thumbnailVariant: finalThumbUrl ? 'photo' : 'emerald-mashrabiya',
        duration: formatTimeSeconds(safeDurationSec),
        durationSeconds: safeDurationSec,
        isShort,
        visibility,
        scheduledFor: visibility === 'scheduled' ? scheduledFor : '',
        endScreenVideoId,
        tagsRaw,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'تعذر حفظ الفيديو. تأكد من تسجيل الدخول والمحاولة مرة أخرى.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#101513] shadow-2xl">
        <div className="sticky top-0 z-10 px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#101513] flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-zinc-950 dark:text-white">
            {editingVideo ? 'تعديل تفاصيل الفيديو' : 'رفع فيديو من جهازك'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-sm">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs">
              {error}
            </div>
          )}

          {/* Video File Dropzone (only on new upload) */}
          {!editingVideo && (
            <div className="space-y-2">
              <span className="font-medium text-zinc-700 dark:text-zinc-300 block">
                ملف الفيديو من جهازك (MP4 / WebM / MOV)
              </span>
              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleVideoFile(file);
                }}
              />
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDraggingVideo(true);
                }}
                onDragLeave={() => setDraggingVideo(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDraggingVideo(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleVideoFile(file);
                }}
                onClick={() => videoInputRef.current?.click()}
                className={`p-6 rounded-2xl border-2 border-dashed cursor-pointer text-center transition-colors ${
                  draggingVideo
                    ? 'border-red-500 bg-red-500/10'
                    : videoUrl
                    ? 'border-red-600/60 bg-red-600/5'
                    : 'border-zinc-300 dark:border-zinc-700 hover:border-red-500 bg-zinc-50 dark:bg-[#0B0F0E]'
                }`}
              >
                <FileVideo className="w-8 h-8 mx-auto text-red-600 dark:text-red-400 mb-2" />
                {videoUrl ? (
                  <div className="space-y-1">
                    <p className="font-semibold text-red-700 dark:text-red-300 text-xs">
                      تم رفع الفيديو بنجاح: {videoFileName}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      اضغط لاستبدال الملف إذا أردت
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className="font-medium text-zinc-800 dark:text-zinc-200">
                      اسحب ملف الفيديو هنا أو اضغط لاختياره من جهازك
                    </p>
                    <p className="text-xs text-zinc-500">
                      الحد الأقصى 120 ميجابايت · تُقرأ المدة تلقائياً من الملف
                    </p>
                  </div>
                )}

                {videoUploadPct !== null && videoUploadPct < 100 && (
                  <div className="mt-4 max-w-xs mx-auto space-y-1.5">
                    <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full bg-red-600 transition-all"
                        style={{ width: `${videoUploadPct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-zinc-500 tabular-nums">
                      جارٍ رفع الملف... {videoUploadPct}%
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Title */}
          <label className="block space-y-1.5">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">عنوان الفيديو</span>
            <input
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: تجربتي في تصوير المعالم العربية القديمة"
              className="w-full h-10 px-3.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0B0F0E] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-red-600"
            />
          </label>

          {/* Description */}
          <label className="block space-y-1.5">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              الوصف (يمكنك كتابة فصول مثل: 01:20 عنوان الفصل)
            </span>
            <textarea
              rows={3}
              maxLength={4000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={'ملخص عن محتوى الفيديو...\n\n00:00 المقدمة\n01:30 الجزء الأساسي'}
              className="w-full p-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0B0F0E] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-red-600 resize-none"
            />
          </label>

          {/* Thumbnail Uploader */}
          <div className="space-y-2">
            <span className="font-medium text-zinc-700 dark:text-zinc-300 block">
              الصورة المصغّرة (تُلتقط تلقائياً من الفيديو أو يمكنك رفع صورة من جهازك)
            </span>
            <input
              ref={thumbInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleThumbFile(file);
              }}
            />
            <div className="flex items-center gap-4">
              <div className="w-40 aspect-video rounded-xl overflow-hidden border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-[#0B0F0E] flex items-center justify-center shrink-0">
                {thumbnailPreview ? (
                  <img
                    src={thumbnailPreview}
                    alt="معاينة الصورة المصغّرة"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImagePlus className="w-6 h-6 text-zinc-400" />
                )}
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={thumbnailUploading}
                  onClick={() => thumbInputRef.current?.click()}
                  className="h-9 px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium inline-flex items-center gap-2"
                >
                  <ImagePlus className="w-4 h-4 text-red-600" />
                  <span>{thumbnailUploading ? 'جارٍ رفع الصورة...' : 'رفع صورة من ملفاتك'}</span>
                </button>
                <p className="text-[11px] text-zinc-500">
                  JPG أو PNG أو WebP · يفضّل مقاس 16:9
                </p>
              </div>
            </div>
          </div>

          {/* Category + Short toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">التصنيف</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0B0F0E] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-red-600"
              >
                {ARABIC_CATEGORIES.filter((c) => c !== 'الكل').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isShort}
                  onChange={(e) => setIsShort(e.target.checked)}
                  className="w-4 h-4 accent-red-600 rounded"
                />
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  نشر كمقطع قصير (شورتس)
                </span>
              </label>
            </div>
          </div>

          {/* Visibility selector */}
          <div className="space-y-2">
            <span className="font-medium text-zinc-700 dark:text-zinc-300 block">
              حالة النشر والظهور
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {VISIBILITY_OPTIONS.map(({ id, label, desc, Icon }) => {
                const selected = visibility === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setVisibility(id)}
                    className={`p-3 rounded-xl border text-start transition-colors ${
                      selected
                        ? 'border-red-600 bg-red-600/12 text-red-800 dark:text-red-200'
                        : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0B0F0E] text-zinc-700 dark:text-zinc-300 hover:border-zinc-400'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-xs">
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{label}</span>
                    </div>
                    <p className="text-[10px] opacity-75 mt-1">{desc}</p>
                  </button>
                );
              })}
            </div>

            {visibility === 'scheduled' && (
              <label className="block space-y-1.5 pt-2">
                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  تاريخ ووقت النشر
                </span>
                <input
                  type="datetime-local"
                  dir="ltr"
                  required
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="w-full sm:w-auto h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0B0F0E] text-xs focus:outline-none focus:border-red-600"
                />
              </label>
            )}
          </div>

          {/* End-screen suggested video */}
          <label className="block space-y-1.5">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              فيديو شاشة النهاية (اختياري)
            </span>
            <select
              value={endScreenVideoId}
              onChange={(e) => setEndScreenVideoId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0B0F0E] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-red-600"
            >
              <option value="">بدون اقتراح في نهاية الفيديو</option>
              {endScreenCandidates.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.title}
                </option>
              ))}
            </select>
            {endScreenCandidates.length === 0 && (
              <p className="text-[11px] text-zinc-500">
                بعد نشر فيديو ثانٍ في قناتك يمكنك اختياره ليظهر في نهاية هذا الفيديو.
              </p>
            )}
          </label>

          {/* Tags */}
          <label className="block space-y-1.5">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              الوسوم (مفصولة بفاصلة، حتى 10 وسوم)
            </span>
            <input
              type="text"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="تقنية, برمجة, تعليم"
              className="w-full h-10 px-3.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0B0F0E] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-red-600"
            />
          </label>

          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting || (videoUploadPct !== null && videoUploadPct < 100) || thumbnailUploading}
              className="h-10 px-5 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-60 text-white font-medium inline-flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              {submitting
                ? 'جارٍ الحفظ...'
                : editingVideo
                ? 'حفظ التعديلات'
                : visibility === 'draft'
                ? 'حفظ كمسودة'
                : visibility === 'scheduled'
                ? 'جدولة الفيديو'
                : 'نشر مجاناً'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface PlaylistModalProps {
  open: boolean;
  video: Video | null;
  playlists: Playlist[];
  membershipMap: Record<string, Set<string>>;
  onClose: () => void;
  onToggleVideoInPlaylist: (playlist: Playlist, video: Video) => Promise<void>;
  onCreatePlaylist: (title: string, visibility: 'private' | 'public') => Promise<Playlist | null>;
}

export const PlaylistModal: React.FC<PlaylistModalProps> = ({
  open,
  video,
  playlists,
  membershipMap,
  onClose,
  onToggleVideoInPlaylist,
  onCreatePlaylist,
}) => {
  const [newTitle, setNewTitle] = useState('');
  const [visibility, setVisibility] = useState<'private' | 'public'>('private');
  const [creating, setCreating] = useState(false);

  if (!open || !video) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || creating) return;
    setCreating(true);
    try {
      const created = await onCreatePlaylist(newTitle.trim(), visibility);
      if (created) {
        await onToggleVideoInPlaylist(created, video);
      }
      setNewTitle('');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#101513] shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="font-display font-bold text-base text-zinc-950 dark:text-white">
            حفظ الفيديو في...
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 max-h-60 overflow-y-auto space-y-1">
          {playlists.length === 0 ? (
            <p className="text-xs text-zinc-500 text-center py-4">
              لا توجد قوائم تشغيل بعد. أنشئ قائمة جديدة بالأسفل.
            </p>
          ) : (
            playlists.map((pl) => {
              const checked = membershipMap[pl.id]?.has(video.id) || false;
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onToggleVideoInPlaylist(pl, video)}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-between text-sm transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 ${
                        checked
                          ? 'bg-red-600 border-red-600 text-white'
                          : 'border-zinc-400 dark:border-zinc-600'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span className="truncate text-zinc-900 dark:text-zinc-100">{pl.title}</span>
                  </div>
                  <span className="text-xs text-zinc-500 shrink-0 ms-2">
                    {pl.visibility === 'public' ? 'عامة' : 'خاصة'}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <form
          onSubmit={handleCreate}
          className="p-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3 bg-zinc-50 dark:bg-[#0B0F0E]"
        >
          <input
            type="text"
            maxLength={100}
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="اسم قائمة تشغيل جديدة..."
            className="w-full h-9 px-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#101513] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-red-600"
          />
          <div className="flex items-center justify-between gap-2">
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as 'private' | 'public')}
              className="h-8 px-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#101513] text-xs"
            >
              <option value="private">خاصة</option>
              <option value="public">عامة</option>
            </select>
            <button
              type="submit"
              disabled={!newTitle.trim() || creating}
              className="h-8 px-3.5 rounded-lg bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              إنشاء وحفظ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ShareModalProps {
  open: boolean;
  video: Video | null;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ open, video, onClose }) => {
  const [copied, setCopied] = useState(false);
  if (!open || !video) return null;
  const shareUrl = `${window.location.origin}${window.location.pathname}#watch=${video.id}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#101513] shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base text-zinc-950 dark:text-white">
            مشاركة الفيديو
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">{video.title}</p>
        <div className="flex items-center gap-2 p-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0B0F0E]">
          <input
            type="text"
            dir="ltr"
            readOnly
            value={shareUrl}
            className="flex-1 bg-transparent text-xs text-zinc-700 dark:text-zinc-300 focus:outline-none truncate"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="h-8 px-3 rounded-lg bg-red-700 hover:bg-red-600 text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'تم النسخ' : 'نسخ'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const ShortcutsModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  if (!open) return null;
  const rows = [
    ['Space / K', 'تشغيل أو إيقاف مؤقت'],
    ['M', 'كتم أو تشغيل الصوت'],
    ['F', 'تبديل وضع ملء الشاشة'],
    ['T', 'تبديل وضع المسرح'],
    ['J / L', 'رجوع أو تقديم 10 ثوانٍ'],
    ['← / →', 'رجوع أو تقديم 5 ثوانٍ'],
    ['↑ / ↓', 'التنقل بين مقاطع شورتس'],
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#101513] shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base text-zinc-950 dark:text-white">
            اختصارات لوحة المفاتيح
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800 text-sm">
          {rows.map(([key, label]) => (
            <div key={key} className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-zinc-700 dark:text-zinc-300">{label}</span>
              <kbd
                dir="ltr"
                className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-[#0B0F0E] text-xs font-mono"
              >
                {key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
