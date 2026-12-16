import { ComposerOptions } from './ComposerOptions';
import { Mic, Reply, Send, X } from 'lucide-react';

import { useRef, useState } from 'react';

import type { Message } from '../types/chat';

type MessageInputProps = {
  quickReplyConversationId?: string;
  disabled?: boolean;

  replyingTo: Message | null;

  onCancelReply: () => void;

  onSendMessage: (content: string) => boolean | void;

  onTypingStart: () => void;

  onTypingStop: () => void;

  onSelectAttachment: (file: File) => void;
};

function getReplyPreview(message: Message) {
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

export function MessageInput({
  quickReplyConversationId,
  disabled,
  replyingTo,
  onCancelReply,
  onSendMessage,
  onTypingStart,
  onTypingStop,
  onSelectAttachment,
}: MessageInputProps) {
  const [content, setContent] = useState('');
  const textInputRef = useRef<HTMLTextAreaElement>(null);

  const typingTimeoutRef = useRef<number | null>(null);

  const attachmentInputRef = useRef<HTMLInputElement | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const videoInputRef = useRef<HTMLInputElement | null>(null);

  const [isRecording, setIsRecording] = useState(false);

  const [recordingError, setRecordingError] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  const mediaStreamRef = useRef<MediaStream | null>(null);

  const audioChunksRef = useRef<Blob[]>([]);

  function handleTyping(value: string) {
    setContent(value);

    onTypingStart();

    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = window.setTimeout(() => {
      onTypingStop();
    }, 700);
  }

  function handleSubmit() {
    const trimmedContent = content.trim();

    if (!trimmedContent || disabled || isRecording) {
      return;
    }

    const wasAccepted = onSendMessage(trimmedContent);

    if (wasAccepted === false) {
      return;
    }

    setContent('');
    if (textInputRef.current) textInputRef.current.style.height = 'auto';

    onTypingStop();
  }

  function handleFileSelected(file: File | undefined) {
    if (!file) {
      return;
    }

    onSelectAttachment(file);
  }

  async function startRecording() {
    if (disabled || isRecording) {
      return;
    }

    setRecordingError('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      mediaStreamRef.current = stream;

      audioChunksRef.current = [];

      const supportedMimeTypes = ['audio/ogg', 'audio/mp4', 'audio/webm'];

      const supportedMimeType = supportedMimeTypes.find((mimeType) =>
        MediaRecorder.isTypeSupported(mimeType),
      );

      const recorder = supportedMimeType
        ? new MediaRecorder(stream, {
            mimeType: supportedMimeType,
          })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const recorderMimeType =
          recorder.mimeType || supportedMimeType || 'audio/webm';

        const baseMimeType = recorderMimeType.split(';')[0];

        const extension =
          baseMimeType === 'audio/mp4'
            ? 'm4a'
            : baseMimeType === 'audio/ogg'
              ? 'ogg'
              : baseMimeType === 'audio/mpeg'
                ? 'mp3'
                : 'webm';

        const audioBlob = new Blob(audioChunksRef.current, {
          type: baseMimeType,
        });

        const audioFile = new File(
          [audioBlob],
          `audio-${Date.now()}.${extension}`,
          {
            type: baseMimeType,
          },
        );

        audioChunksRef.current = [];

        if (audioFile.size > 0) {
          onSelectAttachment(audioFile);
        }
      };

      recorder.start();

      setIsRecording(true);
    } catch (error) {
      console.error('ERRO COMPLETO DO MICROFONE:', error);

      if (error instanceof DOMException) {
        if (error.name === 'NotAllowedError') {
          setRecordingError(
            'A permissão do microfone foi negada ou bloqueada pelo navegador.',
          );

          setIsRecording(false);

          return;
        }

        if (error.name === 'NotFoundError') {
          setRecordingError('Nenhum microfone foi encontrado no dispositivo.');

          setIsRecording(false);

          return;
        }

        if (error.name === 'NotReadableError') {
          setRecordingError(
            'O microfone está sendo usado ou não pôde ser acessado.',
          );

          setIsRecording(false);

          return;
        }
      }

      setRecordingError('Não foi possível acessar o microfone.');

      setIsRecording(false);
    }
  }

  function stopRecording() {
    const recorder = mediaRecorderRef.current;

    if (!recorder || recorder.state === 'inactive') {
      return;
    }

    recorder.stop();

    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());

    mediaRecorderRef.current = null;

    mediaStreamRef.current = null;

    setIsRecording(false);
  }

  return (
    <footer className="message-input-bar">
      {replyingTo && (
        <div className="reply-preview">
          <div className="reply-preview-icon">
            <Reply size={16} />
          </div>

          <div className="reply-preview-content">
            <strong>Respondendo</strong>

            <span>{getReplyPreview(replyingTo)}</span>
          </div>

          <button
            type="button"
            className="reply-preview-close"
            aria-label="Cancelar resposta"
            onClick={onCancelReply}
          >
            <X size={18} />
          </button>
        </div>
      )}

      <div className="input-actions-left">
        <input
          ref={attachmentInputRef}
          type="file"
          hidden
          accept=".pdf,.doc,.docx,.xls,.xlsx"
          onChange={(event) => {
            handleFileSelected(event.target.files?.[0]);

            event.target.value = '';
          }}
        />

        <input
          ref={imageInputRef}
          type="file"
          hidden
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            handleFileSelected(event.target.files?.[0]);

            event.target.value = '';
          }}
        />

        <input
          ref={videoInputRef}
          type="file"
          hidden
          accept="video/mp4,video/webm,video/quicktime"
          onChange={(event) => {
            handleFileSelected(event.target.files?.[0]);

            event.target.value = '';
          }}
        />

        <ComposerOptions
          disabled={disabled || isRecording}
          conversationId={quickReplyConversationId}
          onDocument={() => attachmentInputRef.current?.click()}
          onImage={() => imageInputRef.current?.click()}
          onVideo={() => videoInputRef.current?.click()}
        />
      </div>

      <textarea
        ref={textInputRef}
        className="composer-text"
        rows={1}
        aria-label="Mensagem"
        disabled={disabled}
        value={content}
        onChange={(event) => {
          event.target.style.height = 'auto';
          event.target.style.height = `${Math.min(event.target.scrollHeight, 136)}px`;
          handleTyping(event.target.value);
        }}
        onKeyDown={(event) => {
          if (
            event.key === 'Enter' &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();

            handleSubmit();
          }
        }}
        placeholder={
          replyingTo ? 'Digite sua resposta...' : 'Digite sua mensagem...'
        }
      />

      <div className="input-actions-right">
        {(!content.trim() || isRecording) && (
          <button
            type="button"
            aria-label={isRecording ? 'Parar gravação' : 'Gravar áudio'}
            disabled={disabled}
            onClick={() => {
              if (isRecording) {
                stopRecording();

                return;
              }

              void startRecording();
            }}
            className={isRecording ? 'recording-button' : ''}
          >
            <Mic size={18} />

            {isRecording && <span>Parar</span>}
          </button>
        )}

        {!!content.trim() && !isRecording && (
          <button
            type="button"
            className="send-button"
            aria-label="Enviar mensagem"
            title="Enviar mensagem"
            onClick={handleSubmit}
            disabled={disabled || !content.trim()}
          >
            <Send size={18} />
          </button>
        )}
      </div>

      {recordingError && (
        <span className="recording-error">{recordingError}</span>
      )}
    </footer>
  );
}
