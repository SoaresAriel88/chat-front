import { QuickReplyButtons } from './QuickReplyButtons';
import {
  Check,
  CheckCheck,
  FileText,
  MoreVertical,
  Pencil,
  Reply,
  Trash2,
  UserX,
} from 'lucide-react';

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { getCurrentUser } from '../lib/currentUser';
import type { Message } from '../types/chat';
import { Avatar } from './Avatar';
import platformLogo from '../assets/image.png';

type MessageBubbleProps = {
  message: Message;
  onReply: (message: Message) => void;
  onReact: (message: Message, emoji: string) => void;
  onDelete: (message: Message, mode: 'everyone' | 'me') => void;
  onEdit: (message: Message) => void;
  onNavigateToMessage: (messageId: string) => void;
};

const urlRegex = /(https?:\/\/[^\s<]+|www\.[^\s<]+)/gi;

function normalizeUrl(url: string) {
  return url.startsWith('www.') ? `https://${url}` : url;
}

function trimTrailingPunctuation(url: string) {
  const match = url.match(/[).,!?;:]+$/);

  if (!match) {
    return { hrefText: url, suffix: '' };
  }

  return {
    hrefText: url.slice(0, -match[0].length),
    suffix: match[0],
  };
}

function renderTextWithLinks(text: string) {
  const parts: ReactNode[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(urlRegex)) {
    const rawUrl = match[0];
    const index = match.index ?? 0;
    const { hrefText, suffix } = trimTrailingPunctuation(rawUrl);

    if (index > lastIndex) {
      parts.push(text.slice(lastIndex, index));
    }

    parts.push(
      <a
        key={`${hrefText}-${index}`}
        href={normalizeUrl(hrefText)}
        target="_blank"
        rel="noopener noreferrer"
        className="message-link"
      >
        {hrefText}
      </a>,
    );

    if (suffix) {
      parts.push(suffix);
    }

    lastIndex = index + rawUrl.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length ? parts : text;
}

function formatTime(date: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
}

function formatFileSize(size: number | null) {
  if (!size) {
    return '';
  }

  const sizeInKilobytes = size / 1024;

  if (sizeInKilobytes < 1024) {
    return `${sizeInKilobytes.toFixed(1)} KB`;
  }

  const sizeInMegabytes = sizeInKilobytes / 1024;

  return `${sizeInMegabytes.toFixed(1)} MB`;
}

function getReplyPreview(message: {
  content?: string | null;
  type: Message['type'];
  fileName?: string | null;
}) {
  if (message.content?.trim()) {
    return message.content;
  }

  switch (message.type) {
    case 'IMAGE':
      return '🖼️ Imagem';

    case 'VIDEO':
      return '🎥 Vídeo';

    case 'AUDIO':
      return '🎤 Áudio';

    case 'FILE':
      return message.fileName ? `📎 ${message.fileName}` : '📎 Arquivo';

    case 'STICKER':
      return '🎨 Figurinha';

    default:
      return 'Mensagem';
  }
}

function getFileUrl(fileUrl: string | null) {
  if (!fileUrl) {
    return '';
  }

  if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
    return fileUrl;
  }

  const apiUrl = import.meta.env.VITE_API_URL;

  if (!apiUrl) {
    console.error('VITE_API_URL não configurada.');
    return fileUrl;
  }

  return `${apiUrl.replace(/\/$/, '')}/${fileUrl.replace(/^\//, '')}`;
}

function MessageStatusIndicator({ status }: { status: Message['status'] }) {
  if (status === 'PENDING') {
    return <span className="message-status">...</span>;
  }

  if (status === 'ERROR') {
    return <span className="message-status error">!</span>;
  }

  if (status === 'DELIVERED' || status === 'READ') {
    return (
      <CheckCheck
        size={14}
        className={`message-status ${status === 'READ' ? 'read' : ''}`}
        aria-label={status === 'READ' ? 'Lida' : 'Entregue'}
      />
    );
  }

  return <Check size={14} className="message-status" aria-label="Enviada" />;
}

export function MessageBubble({
  message,
  onReply,
  onReact,
  onDelete,
  onEdit,
  onNavigateToMessage,
}: MessageBubbleProps) {
  const currentUser = getCurrentUser();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuRef.current?.querySelector('button')?.focus();
      }
    };
    const closeOther = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== message.id)
        setMenuOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('message-menu-open', closeOther);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('message-menu-open', closeOther);
    };
  }, [menuOpen, message.id]);

  const isOwnMessage =
    currentUser != null &&
    (message.authorId === currentUser.id || message.isFromMe === true);

  const isDeleted = Boolean(message.deletedAt);
  const isDeletedForMe = Boolean(message.deletedForMe);

  const canDelete = isOwnMessage || currentUser?.isAdmin === true;

  const canEdit = isOwnMessage && message.type === 'TEXT';

  const authorName = isOwnMessage
    ? (currentUser?.name ?? 'Você')
    : (message.contact?.name ?? message.author?.name ?? 'Usuário');

  const authorStatus = message.author?.status;

  const attachmentUrl = getFileUrl(message.fileUrl);

  const ownReaction = message.reactions?.find(
    (reaction) => currentUser && reaction.authorId === currentUser.id,
  );
  const reactionGroups = Array.from(
    (message.reactions ?? [])
      .reduce((groups, reaction) => {
        const group = groups.get(reaction.emoji) ?? [];
        if (!group.some((item) => item.id === reaction.id))
          group.push(reaction);
        groups.set(reaction.emoji, group);
        return groups;
      }, new Map<string, NonNullable<Message['reactions']>>())
      .entries(),
  );

  if (isDeleted || isDeletedForMe) {
    return (
      <div className={`message-row ${isOwnMessage ? 'own' : ''}`}>
        <div className="message-bubble deleted">
          <p className="message-deleted-text">
            {isDeletedForMe ? 'apagada para você' : 'mensagem apagada'}
          </p>
        </div>
      </div>
    );
  }

  function handleReply() {
    setMenuOpen(false);
    onReply(message);
  }

  function canRemoveReaction(
    reaction: NonNullable<Message['reactions']>[number],
  ) {
    return Boolean(
      currentUser && reaction.authorId && reaction.authorId === currentUser.id,
    );
  }

  return (
    <div className={`message-row ${isOwnMessage ? 'own' : ''}`}>
      {!isOwnMessage && (
        <Avatar
          name={authorName}
          status={authorStatus}
          imageUrl={message.contact?.avatarUrl}
        />
      )}

      {isOwnMessage && (
        <div
          className="platform-message-mark"
          aria-label="Mensagem enviada pela Sertanus Tecnologia"
          title="Sertanus Tecnologia"
        >
          <img src={platformLogo} alt="Sertanus Tecnologia" />
        </div>
      )}

      <div className={`message-bubble ${isOwnMessage ? 'own' : ''}`}>
        <div className="message-menu" ref={menuRef}>
          <button
            type="button"
            className="message-menu-trigger"
            onClick={() => {
              if (!menuOpen)
                document.dispatchEvent(
                  new CustomEvent('message-menu-open', { detail: message.id }),
                );
              setMenuOpen((current) => !current);
            }}
            aria-expanded={menuOpen}
            aria-label="Opções da mensagem"
          >
            <MoreVertical size={15} />
          </button>

          {menuOpen && (
            <div className="message-menu-dropdown">
              <div className="reaction-picker">
                {['❤️', '👍', '😂', '😮', '😢', '🙏'].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={`Reagir com ${emoji}`}
                    onClick={() => {
                      onReact(message, emoji);
                      setMenuOpen(false);
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={!ownReaction}
                aria-label="Remover minha reação"
                title={
                  ownReaction
                    ? 'Remover minha reação'
                    : 'Você ainda não reagiu a esta mensagem'
                }
                onClick={() => {
                  if (!ownReaction) {
                    return;
                  }

                  onReact(message, '');
                  setMenuOpen(false);
                }}
              >
                Remover reação
              </button>

              <button type="button" onClick={handleReply}>
                <Reply size={14} />
                Responder
              </button>

              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit(message);
                  }}
                >
                  <Pencil size={14} />
                  Editar
                </button>
              )}

              {!isDeleted && (
                <>
                  <button
                    type="button"
                    className="message-delete-button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(message, 'me');
                    }}
                  >
                    <UserX size={14} />
                    Apagar para mim
                  </button>

                  {canDelete && (
                    <button
                      type="button"
                      className="message-delete-button"
                      onClick={() => {
                        setMenuOpen(false);
                        onDelete(message, 'everyone');
                      }}
                    >
                      <Trash2 size={14} />
                      Apagar para todos
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {!isOwnMessage && <strong>{authorName}</strong>}

        {message.replyTo && (
          <button
            type="button"
            className="message-reply"
            onClick={() => onNavigateToMessage(message.replyTo!.id)}
            title="Ir para a mensagem original"
          >
            <strong>
              {message.replyTo.author?.name ??
                message.replyTo.contact?.name ??
                message.replyTo.authorName ??
                'Resposta'}
            </strong>
            <span>{getReplyPreview(message.replyTo)}</span>
          </button>
        )}

        {message.type === 'TEXT' && message.content && (
          <p>{renderTextWithLinks(message.content)}</p>
        )}

        {message.type === 'IMAGE' && attachmentUrl && (
          <a href={attachmentUrl} target="_blank" rel="noreferrer">
            <img
              src={attachmentUrl}
              alt={message.fileName ?? 'Imagem enviada'}
              className="message-image"
            />
          </a>
        )}

        {message.type === 'STICKER' && attachmentUrl && (
          <>
            {message.mimeType === 'application/x-tgsticker' ? (
              <div className="message-sticker-placeholder">
                <div className="sticker-animated-indicator">
                  🎞️ {message.fileName || 'Figurinha animada'}
                </div>
              </div>
            ) : (
              <img
                src={attachmentUrl}
                alt="Figurinha"
                className="message-sticker"
              />
            )}
          </>
        )}

        {message.type === 'VIDEO' && attachmentUrl && (
          <video
            controls
            preload="metadata"
            src={attachmentUrl}
            className="message-video"
          >
            Seu navegador não suporta reprodução de vídeo.
          </video>
        )}

        {message.type === 'FILE' && attachmentUrl && (
          <a
            href={attachmentUrl}
            target="_blank"
            rel="noreferrer"
            className="message-file"
          >
            <FileText size={24} />

            <div>
              <strong>{message.fileName ?? 'Arquivo enviado'}</strong>

              {message.fileSize && (
                <small>{formatFileSize(message.fileSize)}</small>
              )}
            </div>
          </a>
        )}

        {message.type === 'AUDIO' && attachmentUrl && (
          <audio
            controls
            preload="metadata"
            src={attachmentUrl}
            className="message-audio"
          >
            Seu navegador não suporta reprodução de áudio.
          </audio>
        )}

        {message.type !== 'TEXT' && message.content && (
          <p>{renderTextWithLinks(message.content)}</p>
        )}

        <QuickReplyButtons message={message} own={isOwnMessage} />

        {!!message.reactions?.length && (
          <div className="message-reactions">
            {reactionGroups.map(([emoji, reactions]) => {
              const isRemovable = reactions.some(canRemoveReaction);

              if (!isRemovable) {
                return (
                  <span key={emoji} title={`${reactions.length} reação(ões)`}>
                    {emoji} <b>{reactions.length}</b>
                  </span>
                );
              }

              return (
                <button
                  key={emoji}
                  type="button"
                  aria-label={`${emoji}: ${reactions.length} reação(ões). Remover minha reação`}
                  title="Remover reação"
                  onClick={() => onReact(message, '')}
                >
                  {emoji} <b>{reactions.length}</b>
                </button>
              );
            })}
          </div>
        )}

        <span className="message-meta">
          {formatTime(message.createdAt)}

          {isOwnMessage && (
            <MessageStatusIndicator status={message.status ?? 'SENT'} />
          )}

          {message.editedAt && (
            <span className="message-edited-label">editada</span>
          )}
        </span>
      </div>
    </div>
  );
}
