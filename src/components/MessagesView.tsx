import React, { useEffect, useState } from 'react';
import { Lock, MessageSquare, Send } from 'lucide-react';
import { Channel, Conversation, DirectMessage } from '../types/arabtube';
import { ChannelAvatar } from './ChannelAvatar';
import { useI18n } from '../lib/i18n';

interface MessagesViewProps {
  currentUserId: string | null;
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: DirectMessage[];
  pendingRecipientChannel: Channel | null;
  onSignIn: () => void;
  onSelectConversation: (convId: string) => void;
  onSendMessage: (recipientChannel: Channel | null, text: string) => Promise<void>;
}

export const MessagesView: React.FC<MessagesViewProps> = ({
  currentUserId,
  conversations,
  activeConversationId,
  messages,
  pendingRecipientChannel,
  onSignIn,
  onSelectConversation,
  onSendMessage,
}) => {
  const { t, fmtDate, lang } = useI18n();
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
  }, [activeConversationId, pendingRecipientChannel?.id]);

  if (!currentUserId) {
    return (
      <div className="max-w-lg mx-auto px-6 py-24 text-center space-y-4">
        <MessageSquare className="w-10 h-10 mx-auto text-red-600 opacity-75" />
        <h1 className="font-display font-bold text-2xl">{t.directMessages}</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{t.messagesSignInDesc}</p>
        <button
          type="button"
          onClick={onSignIn}
          className="h-10 px-6 rounded-xl bg-red-700 hover:bg-red-600 text-white text-sm font-medium"
        >
          {t.signIn}
        </button>
      </div>
    );
  }

  const activeConv = conversations.find((c) => c.id === activeConversationId) || null;
  const headerName = pendingRecipientChannel
    ? pendingRecipientChannel.displayName
    : activeConv
    ? activeConv.senderId === currentUserId
      ? activeConv.recipientName
      : activeConv.senderName
    : '';
  const headerColor = pendingRecipientChannel
    ? pendingRecipientChannel.avatarColor
    : activeConv
    ? activeConv.senderId === currentUserId
      ? activeConv.recipientAvatarColor
      : activeConv.senderAvatarColor
    : '#B91C1C';
  const headerInitials = pendingRecipientChannel
    ? pendingRecipientChannel.avatarInitials
    : activeConv
    ? activeConv.senderId === currentUserId
      ? activeConv.recipientInitials
      : activeConv.senderInitials
    : 'ع';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean || sending) return;
    setError('');
    setSending(true);
    try {
      await onSendMessage(pendingRecipientChannel, clean);
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t.sendError);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <h1 className="font-display font-bold text-xl mb-5 flex items-center gap-2">
        <MessageSquare className="w-5 h-5 text-red-600" />
        {t.directMessages}
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#101513] overflow-hidden min-h-[540px]">
        {/* Thread list */}
        <aside className="border-b md:border-b-0 md:border-e border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200/70 dark:divide-zinc-800/70 overflow-y-auto max-h-[540px]">
          {conversations.length === 0 && !pendingRecipientChannel ? (
            <div className="p-8 text-center text-xs text-zinc-500">{t.noConversations}</div>
          ) : (
            conversations.map((conv) => {
              const otherName =
                conv.senderId === currentUserId ? conv.recipientName : conv.senderName;
              const otherColor =
                conv.senderId === currentUserId ? conv.recipientAvatarColor : conv.senderAvatarColor;
              const otherInitials =
                conv.senderId === currentUserId ? conv.recipientInitials : conv.senderInitials;
              const active = conv.id === activeConversationId && !pendingRecipientChannel;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onSelectConversation(conv.id)}
                  className={`w-full p-4 flex items-center gap-3 text-start transition-colors ${
                    active
                      ? 'bg-red-600/10'
                      : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                  }`}
                >
                  <ChannelAvatar
                    name={otherName}
                    initials={otherInitials}
                    color={otherColor}
                    size="md"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm truncate">{otherName}</span>
                      <span className="text-[11px] text-zinc-500 shrink-0">
                        {fmtDate(conv.updatedAtMs)}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      {conv.lastMessageText}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </aside>

        {/* Active chat pane */}
        <section className="md:col-span-2 flex flex-col">
          {!activeConv && !pendingRecipientChannel ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-zinc-500 space-y-2">
              <MessageSquare className="w-8 h-8 opacity-40" />
              <p className="text-sm">{t.selectConversation}</p>
            </div>
          ) : (
            <>
              <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-3">
                <ChannelAvatar
                  name={headerName}
                  initials={headerInitials}
                  color={headerColor}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="font-semibold text-sm truncate">{headerName}</div>
                  {pendingRecipientChannel && !pendingRecipientChannel.allowMessages && (
                    <div className="text-[11px] text-amber-600 flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      {t.channelDisabledMessages}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3 max-h-[410px]">
                {messages.length === 0 ? (
                  <p className="text-center text-xs text-zinc-500 py-10">
                    {lang === 'en'
                      ? 'Start the conversation with a kind and respectful message.'
                      : 'ابدأ المحادثة برسالة لطيفة ومحترمة.'}
                  </p>
                ) : (
                  messages.map((m) => {
                    const mine = m.senderId === currentUserId;
                    return (
                      <div key={m.id} className={`flex ${mine ? 'justify-start' : 'justify-end'}`}>
                        <div
                          className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                            mine
                              ? 'bg-red-700 text-white rounded-se-sm'
                              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-ss-sm'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{m.text}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {error && (
                <div className="px-5 py-2 text-xs text-rose-600 dark:text-rose-400">{error}</div>
              )}

              <form
                onSubmit={handleSubmit}
                className="p-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2"
              >
                <input
                  type="text"
                  maxLength={1500}
                  value={draft}
                  disabled={Boolean(pendingRecipientChannel && !pendingRecipientChannel.allowMessages)}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={t.typeMessage}
                  className="flex-1 h-10 px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0B0F0E] text-sm focus:outline-none focus:border-red-600 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending || Boolean(pendingRecipientChannel && !pendingRecipientChannel.allowMessages)}
                  className="h-10 px-4 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  {t.send}
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
