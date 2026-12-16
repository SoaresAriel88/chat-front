import { useRef, useState } from "react";
import { isAxiosError } from "axios";
import type { Message } from "../types/chat";
import { api } from "../services/api";

export function QuickReplyButtons({
  message,
  own,
}: {
  message: Message;
  own: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const busy = useRef(false);
  async function respond(id: string) {
    if (busy.current || own) return;
    busy.current = true;
    setPending(true);
    setNotice("");
    try {
      const response = await api.post(
        `/conversations/${message.conversationId}/messages/${message.id}/buttons/${encodeURIComponent(id)}`,
      );
      setNotice(response.data.notice || "Resposta enviada");
    } catch (err) {
      setNotice(
        isAxiosError(err)
          ? (err.response?.data?.message ?? "Não foi possível responder.")
          : "Não foi possível responder.",
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  if (!message.interactive?.buttons?.length) return null;
  return (
    <div className="quick-reply-buttons">
      {message.interactive.buttons.map((button) => (
        <button
          type="button"
          key={button.id}
          disabled={own || pending}
          onClick={() => void respond(button.id)}
        >
          {button.label}
        </button>
      ))}
      {notice && <span role="status">{notice}</span>}
    </div>
  );
}
