import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { gql, useMutation, useQuery } from '@apollo/client';
import { CheckCircle2, RotateCcw, Send } from 'lucide-react';
import { ATTENDANCE_HERO_BANNER_IMAGE } from '@/constants/attendance';
import { Header } from '@/shared/components/Header';
import { countWords, MAX_MESSAGE_WORDS } from './communication.types';

type NotificationType = 'BEFORE_EVENT' | 'THANK_YOU';

interface RecipientPreview {
  volunteerId: number;
  fullName: string;
  email: string;
}

interface CommunicationRecipientLog {
  volunteerId: number;
  fullName: string;
  email: string;
  deliveryStatus: 'PENDING' | 'SENT' | 'FAILED';
  sentAt?: string | null;
  failureReason?: string | null;
}

interface CommunicationLogItem {
  id: number;
  eventId: number;
  subject: string;
  message: string;
  type: NotificationType;
  createdAt: string;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  recipients: CommunicationRecipientLog[];
}

interface EventOption {
  id: number;
  title: string;
  startDate?: string | null;
  endDate?: string | null;
}

const GET_COMMUNICATION_EVENTS = gql`
  query GetCommunicationEvents {
    events {
      id
      title
      startDate
      endDate
    }
  }
`;

const EVENT_COMMUNICATION_RECIPIENTS = gql`
  query EventCommunicationRecipients($eventId: Int!, $type: NotificationType!) {
    eventCommunicationRecipients(eventId: $eventId, type: $type) {
      volunteerId
      fullName
      email
    }
  }
`;

const EVENT_COMMUNICATIONS = gql`
  query EventCommunications($eventId: Int!) {
    eventCommunications(eventId: $eventId) {
      id
      eventId
      subject
      message
      type
      createdAt
      totalRecipients
      sentCount
      failedCount
      recipients {
        volunteerId
        fullName
        email
        deliveryStatus
        sentAt
        failureReason
      }
    }
  }
`;

const SEND_EVENT_EMAIL = gql`
  mutation SendEventEmail($input: SendEventEmailInput!) {
    sendEventEmail(input: $input) {
      id
      eventId
      subject
      message
      type
      createdAt
      totalRecipients
      sentCount
      failedCount
      recipients {
        volunteerId
        fullName
        email
        deliveryStatus
        sentAt
        failureReason
      }
    }
  }
`;

const MAX_SUBJECT_LENGTH = 150;

const TEMPLATE_OPTIONS: Array<{
  value: NotificationType;
  label: string;
  audienceHint: string;
  subject: (title: string) => string;
  message: (title: string, date: string) => string;
}> = [
  {
    value: 'BEFORE_EVENT',
    label: 'Reminder email (Assigned volunteers)',
    audienceHint: 'Auto-loaded from assigned volunteers',
    subject: (title) => `Reminder: ${title}`,
    message: (title, date) =>
      `This is a reminder that you are scheduled to volunteer for "${title}"${date ? ` on ${date}` : ''}. \n\nPlease arrive on time and check in with the coordinator upon arrival. \n\nWe look forward to seeing you there!\n\nBest regards,\nCoordinator`,
  },
  {
    value: 'THANK_YOU',
    label: 'Thank you email (Present volunteers)',
    audienceHint: 'Auto-loaded from present volunteers',
    subject: (title) => `Thank you for joining ${title}`,
    message: (title, date) =>
      `We sincerely appreciate your participation and support for "${title}"${date ? ` on ${date}` : ''}. \n\nThank you for bringing such energy and reliability to the team.\n\nBest regards,\nCoordinator`,
  },
];

export function CommunicationPage() {
  const {
    data: eventsData,
    loading: eventsLoading,
    error: eventsError,
  } = useQuery<{ events: EventOption[] }>(GET_COMMUNICATION_EVENTS);
  const events = useMemo(() => eventsData?.events ?? [], [eventsData?.events]);

  const [selectedDate, setSelectedDate] = useState('');
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [templateType, setTemplateType] = useState<NotificationType>('BEFORE_EVENT');

  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isDraftDirty, setIsDraftDirty] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [logsRefreshError, setLogsRefreshError] = useState<string | null>(null);

  const filteredEvents = useMemo(() => {
    if (!selectedDate) return events;
    return events.filter((event) => {
      const start = event.startDate?.slice(0, 10) ?? '';
      const end = event.endDate?.slice(0, 10) ?? start;
      return selectedDate >= start && selectedDate <= end;
    });
  }, [events, selectedDate]);

  useEffect(() => {
    if (!selectedEventId && filteredEvents.length > 0) {
      setSelectedEventId(String(filteredEvents[0].id));
    }
  }, [filteredEvents, selectedEventId]);

  const selectedEvent = useMemo(
    () => events.find((ev) => String(ev.id) === selectedEventId),
    [events, selectedEventId],
  );

  const selectedTemplate = useMemo(
    () => TEMPLATE_OPTIONS.find((t) => t.value === templateType) ?? TEMPLATE_OPTIONS[0],
    [templateType],
  );

  const parsedEventId = selectedEvent ? Number(selectedEvent.id) : null;
  const eventTitleLabel = selectedEvent?.title ?? 'Event';
  const eventDateLabel = selectedDate || selectedEvent?.startDate?.slice(0, 10) || '';

  const applyTemplateDraft = (nextTemplate: NotificationType, title: string, date: string) => {
    const tpl = TEMPLATE_OPTIONS.find((t) => t.value === nextTemplate) ?? TEMPLATE_OPTIONS[0];
    setSubject(tpl.subject(title));
    setMessage(tpl.message(title, date));
    setIsDraftDirty(false);
  };

  useEffect(() => {
    if (!selectedEvent || isDraftDirty) return;
    applyTemplateDraft(templateType, eventTitleLabel, eventDateLabel);
  }, [selectedEvent, templateType, eventTitleLabel, eventDateLabel, isDraftDirty]);

  const {
    data: recipientsData,
    loading: recipientsLoading,
    error: recipientsError,
  } = useQuery<{ eventCommunicationRecipients: RecipientPreview[] }>(
    EVENT_COMMUNICATION_RECIPIENTS,
    {
      variables: {
        eventId: parsedEventId ?? 0,
        type: templateType,
      },
      skip: !parsedEventId,
      fetchPolicy: 'network-only',
    },
  );

  const recipients = recipientsData?.eventCommunicationRecipients ?? [];

  const { data: logsData, refetch: refetchLogs } = useQuery<{
    eventCommunications: CommunicationLogItem[];
  }>(EVENT_COMMUNICATIONS, {
    variables: { eventId: parsedEventId ?? 0 },
    skip: !parsedEventId,
    fetchPolicy: 'cache-and-network',
  });

  const logs = logsData?.eventCommunications ?? [];

  const [sendEventEmail, { loading: isSending }] = useMutation<{
    sendEventEmail: CommunicationLogItem;
  }>(SEND_EVENT_EMAIL);

  const wordCount = countWords(message);
  const isOverLimit = wordCount > MAX_MESSAGE_WORDS;

  const trimmedSubject = subject.trim();
  const isSubjectTooLong = trimmedSubject.length > MAX_SUBJECT_LENGTH;
  const canSend =
    Boolean(parsedEventId) &&
    !recipientsLoading &&
    recipients.length > 0 &&
    trimmedSubject.length > 0 &&
    !isSubjectTooLong &&
    message.trim().length > 0 &&
    !isOverLimit &&
    !isSending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessNotice(null);
    setLogsRefreshError(null);

    if (!parsedEventId) {
      setFormError('Please select an event.');
      return;
    }
    if (recipients.length === 0) {
      setFormError('No eligible volunteers found for this template.');
      return;
    }
    if (!trimmedSubject) {
      setFormError('Please enter a subject.');
      return;
    }
    if (isSubjectTooLong) {
      setFormError(`Subject must be at most ${MAX_SUBJECT_LENGTH} characters.`);
      return;
    }
    if (!message.trim()) {
      setFormError('Please enter a message.');
      return;
    }
    if (isOverLimit) {
      setFormError(`Message exceeds the ${MAX_MESSAGE_WORDS}-word limit.`);
      return;
    }

    try {
      const res = await sendEventEmail({
        variables: {
          input: {
            eventId: parsedEventId,
            type: templateType,
            subject: subject.trim(),
            message: message.trim(),
          },
        },
      });

      const sentLog = res.data?.sendEventEmail;
      if (sentLog && sentLog.sentCount === 0) {
        setFormError(
          `Failed to deliver email to all ${sentLog.totalRecipients} recipient(s). Please check delivery logs and try again.`,
        );
      } else {
        setSuccessNotice(
          sentLog
            ? `Sent: ${sentLog.sentCount}/${sentLog.totalRecipients} delivered${
                sentLog.failedCount > 0 ? `, ${sentLog.failedCount} failed` : ''
              }.`
            : 'Email sent.',
        );
      }

      try {
        await refetchLogs();
      } catch (refreshErr) {
        setLogsRefreshError(
          refreshErr instanceof Error
            ? `Email processed, but failed to refresh history: ${refreshErr.message}`
            : 'Email processed, but failed to refresh history.',
        );
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to send email.');
    }
  };

  return (
    <div
      className="min-h-screen bg-[#e9efe8] pb-12 text-slate-900"
      style={{ fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif" }}
    >
      <Header />

      <div
        className="relative h-44 w-full bg-cover bg-center"
        style={{ backgroundImage: `url(${ATTENDANCE_HERO_BANNER_IMAGE})` }}
      >
        <div className="absolute inset-0 bg-black/55" />
        <div className="relative z-10 flex h-full flex-col justify-center px-4 text-center text-white">
          <h1
            className="text-3xl font-bold tracking-[0.08em] text-white uppercase sm:text-4xl"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            COMMUNICATION
          </h1>
          <p className="mt-1.5 text-sm font-normal text-slate-100 sm:text-base">
            Send updates, reminders and announcements to volunteers
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="mb-5">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 underline-offset-4 hover:underline"
          >
            ← Back to Home
          </Link>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-[#c6d1c9] bg-white p-6 shadow-sm sm:p-8"
        >
          <h2 className="mb-6 text-lg font-semibold text-[#243026]">New message</h2>

          <div className="grid gap-y-5 sm:grid-cols-[120px_1fr] sm:items-start sm:gap-x-4">
            <label htmlFor="comm-date" className="pt-2 text-sm font-medium text-[#243026]">
              Event
            </label>
            <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
              <input
                id="comm-date"
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setSelectedEventId('');
                  setIsDraftDirty(false);
                  setFormError(null);
                  setSuccessNotice(null);
                }}
                aria-label="Filter events by date"
                className="h-10 w-full rounded-xl border border-[#c6d1c9] bg-[#e5eae6] px-3 text-sm text-[#243026] outline-none focus:border-[#3f5139] focus:ring-2 focus:ring-[#3f5139]/20"
              />

              <select
                value={selectedEventId}
                onChange={(e) => {
                  setSelectedEventId(e.target.value);
                  setIsDraftDirty(false);
                  setSuccessNotice(null);
                }}
                aria-label="Select event"
                className="h-10 w-full rounded-xl border border-[#c6d1c9] bg-[#e5eae6] px-3 text-sm text-[#243026] outline-none focus:border-[#3f5139] focus:ring-2 focus:ring-[#3f5139]/20"
              >
                <option value="">
                  {eventsLoading
                    ? 'Loading events...'
                    : eventsError
                      ? 'Failed to load events'
                      : filteredEvents.length === 0
                        ? 'No events found'
                        : 'Select event'}
                </option>
                {filteredEvents.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
              {eventsError && (
                <p className="text-xs text-[#b94a48] sm:col-span-2">
                  Failed to load events: {eventsError.message}
                </p>
              )}
            </div>

            <label htmlFor="comm-template" className="pt-2 text-sm font-medium text-[#243026]">
              Template
            </label>
            <select
              id="comm-template"
              value={templateType}
              onChange={(e) => {
                setTemplateType(e.target.value as NotificationType);
                setIsDraftDirty(false);
                setSuccessNotice(null);
              }}
              className="h-10 w-full rounded-xl border border-[#c6d1c9] bg-[#e5eae6] px-3 text-sm text-[#243026] outline-none focus:border-[#3f5139] focus:ring-2 focus:ring-[#3f5139]/20"
            >
              {TEMPLATE_OPTIONS.map((tpl) => (
                <option key={tpl.value} value={tpl.value}>
                  {tpl.label}
                </option>
              ))}
            </select>

            <div className="pt-2 text-sm font-medium text-[#243026]">Recipients</div>
            <div className="rounded-xl border border-[#c6d1c9] bg-[#f4f7f4] p-3.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#243026]">
                  {recipientsLoading ? 'Loading...' : `${recipients.length} recipient(s)`}
                </span>
                <span className="text-[#5a685d]">{selectedTemplate.audienceHint}</span>
              </div>

              {!parsedEventId ? (
                <p className="text-sm text-[#5a685d]">Select an event to load recipients.</p>
              ) : recipientsLoading ? (
                <p className="text-sm text-[#5a685d]">Loading eligible volunteers...</p>
              ) : recipientsError ? (
                <p className="text-sm text-[#b94a48]">
                  Failed to load recipients: {recipientsError.message}
                </p>
              ) : recipients.length === 0 ? (
                <p className="text-sm text-[#5a685d]">
                  No eligible volunteers found for this template.
                </p>
              ) : (
                <ul className="max-h-48 divide-y divide-[#d8e0da] overflow-y-auto text-sm">
                  {recipients.map((r) => (
                    <li
                      key={r.volunteerId}
                      className="flex flex-wrap items-center justify-between gap-2 py-1.5"
                    >
                      <span className="font-medium text-[#243026]">{r.fullName}</span>
                      <span className="text-xs text-[#5a685d]">{r.email}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 sm:block">
              <label htmlFor="comm-subject" className="text-sm font-medium text-[#243026]">
                Subject
              </label>
              {isDraftDirty && selectedEvent && (
                <button
                  type="button"
                  onClick={() => applyTemplateDraft(templateType, eventTitleLabel, eventDateLabel)}
                  className="mt-1 inline-flex items-center gap-1 text-xs text-[#3f5139] underline"
                >
                  <RotateCcw className="size-3" />
                  Reset template
                </button>
              )}
            </div>
            <div>
              <input
                id="comm-subject"
                type="text"
                maxLength={MAX_SUBJECT_LENGTH}
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setIsDraftDirty(true);
                }}
                placeholder="Auto-filled from template"
                className="h-10 w-full rounded-xl border border-[#c6d1c9] bg-[#e5eae6] px-3 text-sm text-[#243026] placeholder:text-[#7a877d] outline-none focus:border-[#3f5139] focus:ring-2 focus:ring-[#3f5139]/20"
              />
              <p
                className={`mt-1 text-right text-xs ${
                  isSubjectTooLong ? 'font-semibold text-[#b94a48]' : 'text-[#5a685d]'
                }`}
              >
                {subject.length} / {MAX_SUBJECT_LENGTH}
              </p>
            </div>

            <div className="pt-2">
              <label htmlFor="comm-message" className="block text-sm font-medium text-[#243026]">
                Message
              </label>
              <p
                className={`mt-1 text-xs ${
                  isOverLimit ? 'font-semibold text-[#b94a48]' : 'text-[#5a685d]'
                }`}
              >
                {wordCount} / {MAX_MESSAGE_WORDS}
              </p>
            </div>
            <textarea
              id="comm-message"
              rows={6}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setIsDraftDirty(true);
              }}
              placeholder="Auto-filled from template"
              className="w-full resize-y rounded-xl border border-[#c6d1c9] bg-[#e5eae6] p-3 text-sm text-[#243026] placeholder:text-[#7a877d] outline-none focus:border-[#3f5139] focus:ring-2 focus:ring-[#3f5139]/20"
            />
          </div>

          {formError && (
            <p className="mt-4 rounded-xl border border-[#b94a48]/30 bg-[#f5e3dd] px-3 py-2 text-sm text-[#b94a48]">
              {formError}
            </p>
          )}

          {successNotice && (
            <p className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#365b35]/30 bg-[#dce8d9] px-3 py-2 text-sm text-[#365b35]">
              <CheckCircle2 className="size-4 shrink-0" />
              {successNotice}
            </p>
          )}
          {logsRefreshError && (
            <div className="mx-auto mt-3 max-w-6xl px-4 sm:px-6">
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                {logsRefreshError}
              </div>
            </div>
          )}

          <div className="mt-6 flex justify-center">
            <button
              type="submit"
              disabled={!canSend}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#3f5139] px-8 text-sm font-semibold text-white hover:bg-[#33422e] disabled:opacity-60"
            >
              <Send className="size-4" />
              {isSending ? 'Sending...' : 'Send message'}
            </button>
          </div>
        </form>

        {logs.length > 0 && (
          <section className="mt-8 rounded-2xl border border-[#c6d1c9] bg-white/90 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-[#243026]">Sent history ({logs.length})</h3>
            <div className="mt-3 divide-y divide-[#c6d1c9]/60">
              {logs.map((item) => (
                <div key={item.id} className="py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#243026]">{item.subject}</span>
                    <span className="text-xs text-[#5a685d]">
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#5a685d]">
                    {item.type} • {item.sentCount}/{item.totalRecipients} sent
                    {item.failedCount > 0 ? ` • ${item.failedCount} failed` : ''}
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-[#243026]/85">{item.message}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
