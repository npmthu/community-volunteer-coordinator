import { useCallback, useState } from 'react';
import type { MessageTemplateId, SentMessage } from '../communication.types';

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

export function useCommunication() {
  const [sentMessages, setSentMessages] = useState<SentMessage[]>([]);
  const [isSending, setIsSending] = useState(false);

  const sendMessage = useCallback(async (payload: SendMessagePayload) => {
    setIsSending(true);
    try {
      // TODO: Replace with GraphQL mutation when backend endpoint is ready
      const newEntry: SentMessage = {
        id: `${Date.now()}`,
        ...payload,
        sentAt: new Date().toISOString(),
      };

      setSentMessages((prev) => [newEntry, ...prev]);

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
