import { useCallback, useState } from 'react';
import type { MessageTemplateId, SentMessage } from '../communication.types';

const STORAGE_KEY = 'cvc_communication_sent_messages';

export interface SendMessagePayload {
  eventId: number | null;
  eventTitle: string;
  eventDate: string;
  recipientGroup: string;
  sendToAll: boolean;
  templateId: MessageTemplateId;
  subject: string;
  body: string;
  wordCount: number;
}

function loadSentMessages(): SentMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SentMessage[]) : [];
  } catch {
    return [];
  }
}

export function useCommunication() {
  const [sentMessages, setSentMessages] = useState<SentMessage[]>(() => loadSentMessages());
  const [isSending, setIsSending] = useState(false);

  const sendMessage = useCallback(async (payload: SendMessagePayload) => {
    setIsSending(true);
    try {
      // TODO: Thay bằng GraphQL mutation khi BE sẵn sàng
      const newEntry: SentMessage = {
        id: `${Date.now()}`,
        ...payload,
        sentAt: new Date().toISOString(),
      };

      setSentMessages((prev) => {
        const updated = [newEntry, ...prev];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        return updated;
      });

      return newEntry;
    } finally {
      setIsSending(false);
    }
  }, []);

  return {
    sentMessages,
    isSending,
    sendMessage,
  };
}
