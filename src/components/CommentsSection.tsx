import React, { useMemo, useRef, useState } from 'react';
import {
  CornerDownLeft,
  ImagePlus,
  MessageSquare,
  Send,
  SmilePlus,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { CommentItem } from '../types/arabtube';
import { ARABIC_MEMES } from '../data/constants';
import { formatRelativeArabicDate } from '../lib/format';
import { uploadMediaFile } from '../lib/upload';
import { ChannelAvatar } from './ChannelAvatar';

interface CommentsSectionProps {
  comments: CommentItem[];
  currentUserId: string | null;
  currentUserName: string;
  currentUserInitials: string;
  currentUserColor: string;
  likedCommentIds: Record<string, boolean>;
  onPostComment: (input: {
    text: string;
    memeId?: string;
    memeUrl?: string;
    parentCommentId?: string;
  }) => Promise<void>;
  onDeleteComment: (comment: CommentItem) => Promise<void>;
  onToggleCommentLike: (commentId: string) => void;
  onRequireAuth?: () => void;
}

const renderMemeBadge = (memeId: string, memeUrl: string) => {
  if (memeUrl) {
    return (
      <div className="mt-2 rounded-xl overflow-hidden max-w-[240px] border border-zinc-200 dark:border-zinc-800 bg-black">
        <img
          src={memeUrl}
          alt="ميمز"
          referrerPolicy="no-referrer"
          className="w-full max-h-52 object-contain"
        />
      </div>
    );
  }

  const preset = ARABIC_MEMES.find((m) => m.id === memeId);
  if (!preset) return null;

  return (
    <div
      className={`mt-2 inline-flex flex-col justify-center px-5 py-3.5 rounded-2xl bg-gradient-to-br ${preset.bg} border border-white/10 shadow-md max-w-[250px]`}
    >
      <span
        className="font-arabesque font-bold text-xl leading-tight"
        style={{ color: preset.accent }}
      >
        {preset.caption}
      </span>
      <span className="text-[11px] text-white/80 mt-1">{preset.sub}</span>
    </div>
  );
};

export const CommentsSection: React.FC<CommentsSectionProps> = ({
  comments,
  currentUserId,
  currentUserName,
  currentUserInitials,
  currentUserColor,
  likedCommentIds,
  onPostComment,
  onDeleteComment,
  onToggleCommentLike,
  onRequireAuth,
}) => {
  const [sortBy, setSortBy] = useState<'top' | 'newest'>('top');
  const [draft, setDraft] = useState('');
  const [selectedMemeId, setSelectedMemeId] = useState('');
  const [selectedMemeUrl, setSelectedMemeUrl] = useState('');
  const [memePickerOpen, setMemePickerOpen] = useState(false);
  const [uploadingMeme, setUploadingMeme] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const memeInputRef = useRef<HTMLInputElement>(null);

  const topLevel = useMemo(() => {
    const roots = comments.filter((c) => !c.parentCommentId);
    return [...roots].sort((a, b) =>
      sortBy === 'top' ? b.likesCount - a.likesCount : b.createdAtMs - a.createdAtMs
    );
  }, [comments, sortBy]);

  const repliesByParent = useMemo(() => {
    const map: Record<string, CommentItem[]> = {};
    for (const c of comments) {
      if (c.parentCommentId) {
        if (!map[c.parentCommentId]) map[c.parentCommentId] = [];
        map[c.parentCommentId].push(c);
      }
    }
    Object.values(map).forEach((arr) => arr.sort((a, b) => a.createdAtMs - b.createdAtMs));
    return map;
  }, [comments]);

  const handleUploadMeme = async (file: File) => {
    if (!currentUserId) {
      onRequireAuth?.();
      return;
    }
    if (!file.type.startsWith('image/')) return;
    setUploadingMeme(true);
    try {
      const res = await uploadMediaFile(file, file.type);
      setSelectedMemeUrl(res.url);
      setSelectedMemeId('');
      setMemePickerOpen(false);
    } finally {
      setUploadingMeme(false);
    }
  };

  const submitRoot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) {
      onRequireAuth?.();
      return;
    }
    const clean = draft.trim();
    if ((!clean && !selectedMemeId && !selectedMemeUrl) || submitting) return;
    setSubmitting(true);
    try {
      await onPostComment({
        text: clean,
        memeId: selectedMemeId,
        memeUrl: selectedMemeUrl,
        parentCommentId: '',
      });
      setDraft('');
      setSelectedMemeId('');
      setSelectedMemeUrl('');
      setMemePickerOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const submitReply = async (parentId: string) => {
    if (!currentUserId) {
      onRequireAuth?.();
      return;
    }
    const clean = replyDraft.trim();
    if (!clean || submitting) return;
    setSubmitting(true);
    try {
      await onPostComment({ text: clean, parentCommentId: parentId });
      setReplyDraft('');
      setReplyingTo(null);
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmit = Boolean(draft.trim() || selectedMemeId || selectedMemeUrl);

  return (
    <section className="mt-8 pt-6 border-t border-zinc-200 dark:border-zinc-800/80">
      <div className="flex items-center justify-between gap-4 mb-5">
        <h2 className="font-display font-bold text-lg text-zinc-950 dark:text-white tabular-nums">
          {comments.length} تعليق
        </h2>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-[#121715]">
          <button
            type="button"
            onClick={() => setSortBy('top')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              sortBy === 'top'
                ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            الأكثر تفاعلاً
          </button>
          <button
            type="button"
            onClick={() => setSortBy('newest')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              sortBy === 'newest'
                ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            الأحدث
          </button>
        </div>
      </div>

      {/* Comment + Meme Composer */}
      <form onSubmit={submitRoot} className="flex items-start gap-3 mb-7">
        <ChannelAvatar
          name={currentUserName}
          initials={currentUserInitials}
          color={currentUserColor}
          size="md"
        />
        <div className="flex-1 min-w-0 space-y-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={draft ? 2 : 1}
            maxLength={1500}
            placeholder={
              currentUserId
                ? 'أضف تعليقاً أو أرفق ميمز عربياً...'
                : 'سجّل دخولك للتعليق أو إرسال ميمز...'
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#121715] text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-red-600 resize-none transition-colors"
          />

          {(selectedMemeId || selectedMemeUrl) && (
            <div className="relative inline-block">
              {renderMemeBadge(selectedMemeId, selectedMemeUrl)}
              <button
                type="button"
                aria-label="إزالة الميمز"
                onClick={() => {
                  setSelectedMemeId('');
                  setSelectedMemeUrl('');
                }}
                className="absolute -top-1 -end-1 w-6 h-6 rounded-full bg-zinc-900 text-white flex items-center justify-center shadow"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMemePickerOpen((o) => !o)}
                className="h-8 px-3 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300"
              >
                <SmilePlus className="w-3.5 h-3.5 text-amber-500" />
                <span>ميمز عربية</span>
              </button>

              <input
                ref={memeInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleUploadMeme(file);
                }}
              />
              <button
                type="button"
                disabled={uploadingMeme}
                onClick={() => memeInputRef.current?.click()}
                className="h-8 px-3 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300"
              >
                <ImagePlus className="w-3.5 h-3.5 text-red-600" />
                <span>{uploadingMeme ? 'جارٍ الرفع...' : 'رفع ميمز من جهازك'}</span>
              </button>
            </div>

            {canSubmit && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDraft('');
                    setSelectedMemeId('');
                    setSelectedMemeUrl('');
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded-lg bg-red-700 hover:bg-red-600 disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  نشر التعليق
                </button>
              </div>
            )}
          </div>

          {/* Arabic Meme Picker Grid */}
          {memePickerOpen && (
            <div className="p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#121715] grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ARABIC_MEMES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMemeId(m.id);
                    setSelectedMemeUrl('');
                    setMemePickerOpen(false);
                  }}
                  className={`p-3 rounded-xl bg-gradient-to-br ${m.bg} border border-white/10 hover:scale-[1.02] transition-transform text-start`}
                >
                  <div className="font-arabesque font-bold text-base leading-tight" style={{ color: m.accent }}>
                    {m.caption}
                  </div>
                  <div className="text-[10px] text-white/75 mt-1 truncate">{m.sub}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </form>

      {/* Comments List */}
      {topLevel.length === 0 ? (
        <div className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400 flex flex-col items-center gap-2">
          <MessageSquare className="w-6 h-6 opacity-50" />
          <span>لا توجد تعليقات بعد. شارك رأيك أو أرسل ميمز.</span>
        </div>
      ) : (
        <div className="space-y-6">
          {topLevel.map((comment) => {
            const replies = repliesByParent[comment.id] || [];
            const liked = Boolean(likedCommentIds[comment.id]);
            const canDelete = Boolean(currentUserId && comment.ownerId === currentUserId);

            return (
              <div key={comment.id} className="flex items-start gap-3">
                <ChannelAvatar
                  name={comment.authorName}
                  initials={comment.authorInitials}
                  color={comment.authorColor}
                  size="md"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {comment.authorName}
                    </span>
                    <span aria-hidden="true" className="text-zinc-400">·</span>
                    <span className="text-zinc-500 dark:text-zinc-400">
                      {formatRelativeArabicDate(comment.createdAtMs)}
                    </span>
                  </div>

                  {comment.text && (
                    <p className="mt-1.5 text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed whitespace-pre-wrap break-words">
                      {comment.text}
                    </p>
                  )}

                  {(comment.memeId || comment.memeUrl) &&
                    renderMemeBadge(comment.memeId, comment.memeUrl)}

                  <div className="mt-2 flex items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
                    <button
                      type="button"
                      onClick={() => onToggleCommentLike(comment.id)}
                      className={`inline-flex items-center gap-1.5 hover:text-zinc-950 dark:hover:text-white tabular-nums ${
                        liked ? 'text-red-600 dark:text-red-400 font-semibold' : ''
                      }`}
                    >
                      <ThumbsUp className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                      <span>{comment.likesCount + (liked ? 1 : 0)}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setReplyingTo((prev) => (prev === comment.id ? null : comment.id))
                      }
                      className="inline-flex items-center gap-1 hover:text-zinc-950 dark:hover:text-white"
                    >
                      <CornerDownLeft className="w-3.5 h-3.5" />
                      <span>رد</span>
                    </button>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => onDeleteComment(comment)}
                        className="inline-flex items-center gap-1 text-rose-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    )}
                  </div>

                  {replyingTo === comment.id && (
                    <div className="mt-3 flex items-start gap-2">
                      <input
                        type="text"
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            submitReply(comment.id);
                          }
                        }}
                        placeholder={`رد على ${comment.authorName}...`}
                        className="flex-1 h-9 px-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#121715] text-xs focus:outline-none focus:border-red-600"
                      />
                      <button
                        type="button"
                        onClick={() => submitReply(comment.id)}
                        disabled={!replyDraft.trim() || submitting}
                        className="h-9 px-3 rounded-lg bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-xs font-medium"
                      >
                        إرسال
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingTo(null);
                          setReplyDraft('');
                        }}
                        className="h-9 px-2.5 rounded-lg text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        إلغاء
                      </button>
                    </div>
                  )}

                  {replies.length > 0 && (
                    <div className="mt-4 space-y-4 ps-4 border-s border-zinc-200 dark:border-zinc-800">
                      {replies.map((reply) => {
                        const rLiked = Boolean(likedCommentIds[reply.id]);
                        const rCanDelete = Boolean(
                          currentUserId && reply.ownerId === currentUserId
                        );
                        return (
                          <div key={reply.id} className="flex items-start gap-2.5">
                            <ChannelAvatar
                              name={reply.authorName}
                              initials={reply.authorInitials}
                              color={reply.authorColor}
                              size="sm"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                                  {reply.authorName}
                                </span>
                                <span aria-hidden="true" className="text-zinc-400">·</span>
                                <span className="text-zinc-500 dark:text-zinc-400">
                                  {formatRelativeArabicDate(reply.createdAtMs)}
                                </span>
                              </div>
                              <p className="mt-1 text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed break-words">
                                {reply.text}
                              </p>
                              <div className="mt-1.5 flex items-center gap-3 text-xs text-zinc-500">
                                <button
                                  type="button"
                                  onClick={() => onToggleCommentLike(reply.id)}
                                  className={`inline-flex items-center gap-1 tabular-nums ${
                                    rLiked ? 'text-red-600 font-semibold' : ''
                                  }`}
                                >
                                  <ThumbsUp className={`w-3 h-3 ${rLiked ? 'fill-current' : ''}`} />
                                  <span>{reply.likesCount + (rLiked ? 1 : 0)}</span>
                                </button>
                                {rCanDelete && (
                                  <button
                                    type="button"
                                    onClick={() => onDeleteComment(reply)}
                                    className="text-rose-500"
                                  >
                                    حذف
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
