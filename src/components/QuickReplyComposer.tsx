import { useRef, useState } from 'react';
import { ListPlus, X } from 'lucide-react';
import { isAxiosError } from 'axios';
import { api } from '../services/api';

export function QuickReplyComposer({
  conversationId,
  disabled,
  onComplete,
}: {
  conversationId: string;
  disabled?: boolean;
  onComplete?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);

  async function send() {
    if (busy.current || disabled) return;
    const buttons = options.map((option) => option.trim());
    if (
      !question.trim() ||
      buttons.some((label) => !label) ||
      new Set(buttons).size !== buttons.length
    ) {
      setError('Preencha a mensagem e opções distintas.');
      return;
    }
    busy.current = true;
    setSending(true);
    setError('');
    try {
      await api.post(`/conversations/${conversationId}/messages`, {
        message: question.trim(),
        buttons,
      });
      setQuestion('');
      setOptions(['', '']);
      setOpen(false);
      onComplete?.();
    } catch (err) {
      setError(
        isAxiosError(err)
          ? (err.response?.data?.message ?? 'Não foi possível enviar.')
          : 'Não foi possível enviar.',
      );
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  return (
    <div className={`quick-reply-composer ${open ? 'is-editing' : ''}`}>
      <button
        type="button"
        disabled={disabled || sending}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="composer-option-icon interactive">
          <ListPlus size={21} />
        </span>
        <span>
          Mensagem com botões<small>Crie respostas rápidas</small>
        </span>
      </button>
      {open && (
        <div
          className="quick-reply-editor"
          role="group"
          aria-label="Criar mensagem com botões"
        >
          <div className="quick-reply-heading">
            <strong>Respostas rápidas</strong>
            <button
              type="button"
              aria-label="Fechar editor"
              disabled={sending}
              onClick={() => setOpen(false)}
            >
              <X size={16} />
            </button>
          </div>
          <label>
            Mensagem
            <textarea
              autoFocus
              maxLength={1024}
              disabled={sending}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
            />
          </label>
          {options.map((option, index) => (
            <label key={index}>
              Opção {index + 1}
              <input
                maxLength={20}
                disabled={sending}
                value={option}
                onChange={(event) =>
                  setOptions(
                    options.map((value, i) =>
                      i === index ? event.target.value : value,
                    ),
                  )
                }
              />
            </label>
          ))}
          <div className="quick-reply-actions">
            {options.length < 3 && (
              <button
                type="button"
                disabled={sending}
                onClick={() => setOptions([...options, ''])}
              >
                Adicionar opção
              </button>
            )}
            {options.length > 1 && (
              <button
                type="button"
                disabled={sending}
                onClick={() => setOptions(options.slice(0, -1))}
              >
                Remover última opção
              </button>
            )}
            <button
              type="button"
              disabled={sending || disabled}
              onClick={() => void send()}
            >
              {sending ? 'Enviando…' : 'Enviar'}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
        </div>
      )}
    </div>
  );
}
