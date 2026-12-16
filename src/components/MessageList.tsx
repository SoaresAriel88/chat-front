import { Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import type { Message } from '../types/chat';

import { MessageBubble } from './MessageBubble';

type MessageListProps = {
  messages: Message[];
  isLoading: boolean;
  typingUser: string | null;
  onReply: (message: Message) => void;
  onReact: (message: Message, emoji: string) => void;
  onDelete: (message: Message, mode: 'everyone' | 'me') => void;
  onEdit: (message: Message) => void;
};

export function MessageList({
  messages,
  isLoading,
  typingUser,
  onReply,
  onReact,
  onDelete,
  onEdit,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const messageElements = useRef(new Map<string, HTMLDivElement>());
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [navigationNotice, setNavigationNotice] = useState('');
  useEffect(() => {
    if (!highlightedId) return;
    const timeout = window.setTimeout(() => setHighlightedId(null), 2200);
    return () => window.clearTimeout(timeout);
  }, [highlightedId]);
  function navigateToMessage(id: string) {
    const element = messageElements.current.get(id);
    if (!element) {
      setNavigationNotice(
        'A mensagem original não está disponível no histórico.',
      );
      return;
    }
    setNavigationNotice('');
    setHighlightedId(id);
    element.scrollIntoView({
      block: 'center',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
    element.focus({ preventScroll: true });
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'end',
    });
  }, [messages.length, typingUser]);

  if (isLoading) {
    return (
      <main className="message-list loading">
        <Loader2 className="spin" size={28} />

        <span>Carregando histórico da conversa...</span>
      </main>
    );
  }

  return (
    <main className="message-list">
      {navigationNotice && <p role="status">{navigationNotice}</p>}
      {messages
        .filter(
          (message) =>
            message.type !== 'TEXT' ||
            message.content?.trim() ||
            message.deletedAt ||
            message.deletedForMe ||
            message.interactive?.buttons.length,
        )
        .map((message) => (
          <div
            key={message.id}
            tabIndex={-1}
            className={`message-anchor ${highlightedId === message.id ? 'is-highlighted' : ''}`}
            ref={(element) => {
              if (element) messageElements.current.set(message.id, element);
              else messageElements.current.delete(message.id);
            }}
          >
            <MessageBubble
              key={message.id}
              message={message}
              onReply={onReply}
              onReact={onReact}
              onDelete={onDelete}
              onEdit={onEdit}
              onNavigateToMessage={navigateToMessage}
            />
          </div>
        ))}

      {typingUser && (
        <div className="typing-indicator">
          <span>{typingUser} está digitando</span>

          <div className="typing-dots">
            <i />
            <i />
            <i />
          </div>
        </div>
      )}

      {!messages.length && (
        <div className="empty-chat">
          <h3>Nenhuma mensagem ainda</h3>

          <p>Envie a primeira mensagem para testar o Socket.IO.</p>
        </div>
      )}

      <div ref={bottomRef} />
    </main>
  );
}
