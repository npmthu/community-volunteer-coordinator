export type MessageTemplateId = 'reminder-before-event' | 'thank-you';

export interface MessageTemplate {
  id: MessageTemplateId;
  label: string;
  subject: string;
  body: string;
}

export interface SentMessage {
  id: string;
  eventId: number | null;
  eventTitle: string;
  eventDate: string;
  recipientGroup: string;
  sendToAll: boolean;
  templateId: MessageTemplateId;
  subject: string;
  body: string;
  wordCount: number;
  sentAt: string;
}

export const MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    id: 'reminder-before-event',
    label: 'Reminder before event',
    subject: 'Reminder: {{eventTitle}}',
    body: 'Hi volunteers,\n\nThis is a friendly reminder about {{eventTitle}} on {{eventDate}}. Please arrive 15 minutes early for check-in and bring a reusable water bottle.\n\nThank you for showing up for our community!',
  },
  {
    id: 'thank-you',
    label: 'Thank you after event',
    subject: 'Thank you for volunteering at {{eventTitle}}!',
    body: 'Hi everyone,\n\nThank you so much for your time and energy at {{eventTitle}} on {{eventDate}}. Your contribution made a real difference in our community.\n\nWe hope to see you at the next one!',
  },
];

export const MAX_MESSAGE_WORDS = 500;

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
