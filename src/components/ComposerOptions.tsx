import { useEffect, useRef, useState } from 'react';
import { FileText, Image, Plus, Video } from 'lucide-react';
import { QuickReplyComposer } from './QuickReplyComposer';

export function ComposerOptions({
  disabled,
  conversationId,
  onDocument,
  onImage,
  onVideo,
}: {
  disabled?: boolean;
  conversationId?: string;
  onDocument: () => void;
  onImage: () => void;
  onVideo: () => void;
}) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    function keyboard(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', keyboard);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', keyboard);
    };
  }, [open]);
  useEffect(() => {
    setOpen(false);
  }, [conversationId, disabled]);
  function select(action: () => void) {
    setOpen(false);
    action();
  }
  return (
    <div className="composer-options" ref={container}>
      <button
        ref={trigger}
        className={`composer-options-trigger ${open ? 'is-open' : ''}`}
        type="button"
        aria-label="Adicionar à mensagem"
        title="Adicionar à mensagem"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen(!open)}
      >
        <Plus size={25} />
      </button>
      {open && (
        <div
          className="composer-options-popover"
          aria-label="Opções da mensagem"
        >
          <span className="composer-options-caption">ADICIONAR À CONVERSA</span>
          <button type="button" onClick={() => select(onDocument)}>
            <span className="composer-option-icon document">
              <FileText size={21} />
            </span>
            <span>
              Documento<small>Compartilhe um arquivo</small>
            </span>
          </button>
          <button type="button" onClick={() => select(onImage)}>
            <span className="composer-option-icon photo">
              <Image size={21} />
            </span>
            <span>
              Fotos<small>Envie uma imagem</small>
            </span>
          </button>
          <button type="button" onClick={() => select(onVideo)}>
            <span className="composer-option-icon video">
              <Video size={21} />
            </span>
            <span>
              Vídeo<small>Compartilhe um momento</small>
            </span>
          </button>
          {conversationId && (
            <QuickReplyComposer
              conversationId={conversationId}
              disabled={disabled}
              onComplete={() => {
                setOpen(false);
                trigger.current?.focus();
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
