import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, ChevronDown, MessageCircle, Send } from 'lucide-react';
import logo from '@/assets/logo.svg';
import { ATTENDANCE_HERO_BANNER_IMAGE } from '@/constants/attendance';
import { useGetEventsQuery, useGetShiftsQuery } from '@/generated/graphql';
import { UserAvatar } from '@/shared/components/UserAvatar';
import {
  countWords,
  MAX_MESSAGE_WORDS,
  MESSAGE_TEMPLATES,
  type MessageTemplateId,
} from './communication.types';
import { useCommunication } from './hooks/useCommunication';

export function CommunicationPage() {
  const { data: eventsData, loading: eventsLoading } = useGetEventsQuery();
  const events = useMemo(() => eventsData?.events ?? [], [eventsData?.events]);

  const { sentMessages, isSending, sendMessage } = useCommunication();

  const [featuresOpen, setFeaturesOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [recipientGroup, setRecipientGroup] = useState('all-volunteers');
  const [sendToAll, setSendToAll] = useState(true);
  const [templateId, setTemplateId] = useState<MessageTemplateId>('reminder-before-event');
  const selectedEvent = useMemo(
    () => events.find((ev) => String(ev.id) === selectedEventId),
    [events, selectedEventId],
  );

  const selectedTemplate = useMemo(
    () => MESSAGE_TEMPLATES.find((t) => t.id === templateId) ?? MESSAGE_TEMPLATES[0],
    [templateId],
  );

  const eventTitleLabel = selectedEvent?.title ?? '[Event Name]';
  const eventDateLabel = selectedDate || '[Event Date]';

  const subject = useMemo(
    () => selectedTemplate.subject.replace(/\{\{eventTitle\}\}/g, eventTitleLabel),
    [selectedTemplate.subject, eventTitleLabel],
  );

  const message = useMemo(
    () =>
      selectedTemplate.body
        .replace(/\{\{eventTitle\}\}/g, eventTitleLabel)
        .replace(/\{\{eventDate\}\}/g, eventDateLabel),
    [selectedTemplate.body, eventTitleLabel, eventDateLabel],
  );

  const [formError, setFormError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const parsedEventId = selectedEventId ? Number(selectedEventId) : null;

  const { data: shiftsData } = useGetShiftsQuery({
    variables: { eventId: parsedEventId ?? 0 },
    skip: !parsedEventId,
  });
  const shifts = shiftsData?.shifts ?? [];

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

  const wordCount = countWords(message);
  const isOverLimit = wordCount > MAX_MESSAGE_WORDS;

  const handleTemplateChange = (nextId: MessageTemplateId) => {
    setTemplateId(nextId);
    setSuccessNotice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessNotice(null);

    if (!subject.trim()) {
      setFormError('Please enter a subject.');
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

    const selectedEvent = events.find((ev) => String(ev.id) === selectedEventId);
    await sendMessage({
      eventId: selectedEvent ? selectedEvent.id : null,
      eventTitle: selectedEvent?.title ?? 'All events',
      eventDate: selectedDate || selectedEvent?.startDate?.slice(0, 10) || '—',
      recipientGroup,
      sendToAll,
      templateId,
      subject: subject.trim(),
      body: message.trim(),
      wordCount,
    });

    setSuccessNotice('Message saved to local history (backend endpoint pending).');
  };

  return (
    <div
      className="min-h-screen bg-[#e9efe8] pb-12 text-slate-900"
      style={{ fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif" }}
    >
      {/* Hero Banner + Floating Navbar */}
      <div
        className="relative h-56 w-full bg-cover bg-center"
        style={{ backgroundImage: `url(${ATTENDANCE_HERO_BANNER_IMAGE})` }}
      >
        <div className="absolute inset-0 bg-black/55" />

        <div className="relative z-10 flex h-full flex-col justify-between pb-8">
          <header className="pointer-events-auto fixed inset-x-0 top-3 z-30 mx-auto w-full max-w-6xl px-4">
            <nav
              aria-label="Top navigation"
              className="grid h-14 grid-cols-[auto_1fr_auto] items-center gap-4 rounded-full border border-[#e5e9e2] bg-white/95 px-6 text-[#263522] shadow-sm backdrop-blur"
            >
              {/* Trái: Logo */}
              <Link
                to="/"
                className="flex shrink-0 items-center gap-2 text-sm font-bold tracking-tight text-[#263522]"
                style={{ fontFamily: "'Lora', Georgia, serif" }}
              >
                <img src={logo} alt="CoordiNet logo" className="h-8 w-8 object-contain" />
                <span>CoordiNet</span>
              </Link>

              {/* Giữa: Home + Features */}
              <div className="hidden items-center justify-center gap-8 text-xs font-medium sm:flex">
                <Link to="/" className="transition-colors hover:text-[#3d5a36]">
                  Home
                </Link>

                <div
                  className="relative"
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) {
                      setFeaturesOpen(false);
                    }
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      setFeaturesOpen(false);
                    }
                  }}
                >
                  <button
                    type="button"
                    aria-expanded={featuresOpen}
                    onClick={() => setFeaturesOpen((open) => !open)}
                    className="inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[#263522] transition-colors hover:bg-[#f3f6f0]"
                  >
                    Features
                    <ChevronDown className="h-3 w-3" />
                  </button>

                  {featuresOpen && (
                    <div className="absolute left-1/2 top-full mt-2 w-48 -translate-x-1/2 rounded-xl border border-[#e5e9e2] bg-white p-1 text-[#263522] shadow-md">
                      <Link
                        to="/coordinator/events"
                        onClick={() => setFeaturesOpen(false)}
                        className="block rounded-lg px-3 py-2 text-xs hover:bg-[#f3f6f0]"
                      >
                        Manage Events
                      </Link>
                      <Link
                        to="/events"
                        onClick={() => setFeaturesOpen(false)}
                        className="block rounded-lg px-3 py-2 text-xs hover:bg-[#f3f6f0]"
                      >
                        Explore Events
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              {/* Phải: Chat + Bell + User */}
              <div className="flex items-center gap-4 text-xs">
                <button
                  type="button"
                  aria-label="Messages"
                  aria-current="page"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#3d5a36] text-white transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  aria-label="Notifications"
                  className="text-[#3d5a36] transition-colors hover:text-[#263522]"
                >
                  <Bell className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-2 border-l border-[#e5e9e2] pl-4">
                  <span className="hidden font-medium md:inline">Hello, Coordinator</span>
                  <div className="flex items-center gap-1">
                    <UserAvatar name="Coordinator" size="xs" />
                    <ChevronDown className="h-3 w-3 text-[#64715e]" />
                  </div>
                </div>
              </div>
            </nav>
          </header>

          <div className="mx-auto max-w-4xl px-4 pt-20 text-center text-white">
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
      </div>

      {/* Main container */}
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

          <div className="grid gap-y-5 sm:grid-cols-[120px_1fr] sm:items-center sm:gap-x-4">
            <label htmlFor="comm-date" className="text-sm font-medium text-[#243026]">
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
                }}
                aria-label="Filter events by date"
                className="h-10 w-full rounded-xl border border-[#c6d1c9] bg-[#e5eae6] px-3 text-sm text-[#243026] outline-none focus:border-[#3f5139] focus:ring-2 focus:ring-[#3f5139]/20"
              />

              <select
                value={selectedEventId}
                onChange={(e) => {
                  setSelectedEventId(e.target.value);
                  setRecipientGroup('all-volunteers');
                }}
                aria-label="Select event"
                className="h-10 w-full rounded-xl border border-[#c6d1c9] bg-[#e5eae6] px-3 text-sm text-[#243026] outline-none focus:border-[#3f5139] focus:ring-2 focus:ring-[#3f5139]/20"
              >
                <option value="">
                  {eventsLoading
                    ? 'Loading events...'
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
            </div>

            <label htmlFor="comm-recipients" className="text-sm font-medium text-[#243026]">
              Send to
            </label>
            <div className="flex flex-wrap items-center gap-4">
              <select
                id="comm-recipients"
                value={recipientGroup}
                disabled={sendToAll}
                onChange={(e) => setRecipientGroup(e.target.value)}
                className="h-10 min-w-[220px] flex-1 rounded-xl border border-[#c6d1c9] bg-[#e5eae6] px-3 text-sm text-[#243026] outline-none focus:border-[#3f5139] focus:ring-2 focus:ring-[#3f5139]/20 disabled:opacity-60"
              >
                <option value="all-volunteers">Volunteers</option>
                {shifts.map((shift) => (
                  <option key={shift.id} value={`shift-${shift.id}`}>
                    Shift: {shift.shiftName} ({shift.signedUpCount ?? 0} signed up)
                  </option>
                ))}
              </select>

              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[#243026]">
                <span>All</span>
                <input
                  type="checkbox"
                  checked={sendToAll}
                  onChange={(e) => setSendToAll(e.target.checked)}
                  className="size-4 rounded border-[#c6d1c9] accent-[#3f5139]"
                />
              </label>
            </div>

            <label htmlFor="comm-template" className="text-sm font-medium text-[#243026]">
              Template
            </label>
            <select
              id="comm-template"
              value={templateId}
              onChange={(e) => handleTemplateChange(e.target.value as MessageTemplateId)}
              className="h-10 w-full rounded-xl border border-[#c6d1c9] bg-[#e5eae6] px-3 text-sm text-[#243026] outline-none focus:border-[#3f5139] focus:ring-2 focus:ring-[#3f5139]/20"
            >
              {MESSAGE_TEMPLATES.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.label}
                </option>
              ))}
            </select>

            <label htmlFor="comm-subject" className="text-sm font-medium text-[#243026]">
              Subject
            </label>
            <input
              id="comm-subject"
              type="text"
              value={subject}
              readOnly
              placeholder="Type here"
              className="h-10 w-full rounded-xl border border-[#c6d1c9] bg-[#e5eae6] px-3 text-sm text-[#243026] placeholder:text-[#7a877d] outline-none focus:border-[#3f5139] focus:ring-2 focus:ring-[#3f5139]/20"
            />

            <div className="sm:self-start sm:pt-2">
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
              readOnly
              placeholder="Type here"
              className="w-full resize-y rounded-xl border border-[#c6d1c9] bg-[#e5eae6] p-3 text-sm text-[#243026] placeholder:text-[#7a877d] outline-none focus:border-[#3f5139] focus:ring-2 focus:ring-[#3f5139]/20"
            />
          </div>

          {isSending && (
            <p className="mt-4 rounded-xl border border-[#3f5139]/30 bg-[#e5eae6] px-3 py-2 text-sm text-[#3f5139]">
              Sending message...
            </p>
          )}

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

          <div className="mt-6 flex justify-center">
            <button
              type="submit"
              disabled={isOverLimit || isSending}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#3f5139] px-8 text-sm font-semibold text-white hover:bg-[#33422e] disabled:opacity-60"
            >
              <Send className="size-4" />
              {isSending ? 'Sending...' : 'Send message'}
            </button>
          </div>
        </form>

        {sentMessages.length > 0 && (
          <section className="mt-8 rounded-2xl border border-[#c6d1c9] bg-white/90 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-[#243026]">
              Recent sent messages ({sentMessages.length})
            </h3>
            <div className="mt-3 divide-y divide-[#c6d1c9]/60">
              {sentMessages.map((item) => (
                <div key={item.id} className="py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#243026]">{item.subject}</span>
                    <span className="text-xs text-[#5a685d]">
                      {new Date(item.sentAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#5a685d]">
                    {item.eventTitle} • {item.sendToAll ? 'All volunteers' : item.recipientGroup} •{' '}
                    {item.wordCount} words
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-[#243026]/85">{item.body}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
