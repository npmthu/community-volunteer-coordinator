export type MessageTemplateId = 'reminder-before-event' | 'shift-update' | 'thank-you' | 'custom';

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
    subject: 'Reminder: Upcoming volunteer event',
    body: 'Hi volunteers,\n\nThis is a friendly reminder about your upcoming shift. Please arrive 15 minutes early for check-in and bring a reusable water bottle.\n\nThank you for showing up for our community!',
  },
  {
    id: 'shift-update',
    label: 'Shift update / schedule change',
    subject: 'Important update regarding your shift',
    body: 'Hi team,\n\nWe have a quick update regarding the schedule or meeting point for your upcoming shift. Please double-check the event details before heading out and reply if you have any questions.',
  },
  {
    id: 'thank-you',
    label: 'Thank you after event',
    subject: 'Thank you for volunteering with us!',
    body: 'Hi everyone,\n\nThank you so much for your time and energy at our recent event. Your contribution made a real difference in our community.\n\nWe hope to see you at the next one!',
  },
  {
    id: 'custom',
    label: 'Custom message',
    subject: '',
    body: '',
  },
];

export const MAX_MESSAGE_WORDS = 500;

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
