import {
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  ContactRound,
  FileText,
  MessageSquare,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const coordinatorFeatures = [
  {
    title: 'Events',
    description: 'Create and manage volunteer events.',
    href: '/coordinator/events',
    icon: CalendarDays,
  },
  {
    title: 'Schedule',
    description: 'Manage shifts and volunteer assignments.',
    href: '/coordinator/schedules',
    icon: ClipboardCheck,
  },
  {
    title: 'Attendance',
    description: 'Track volunteer check-ins and attendance.',
    href: '/coordinator/attendance',
    icon: FileText,
  },
  {
    title: 'Volunteers',
    description: 'View and manage your volunteers.',
    href: '/coordinator/volunteers',
    icon: ContactRound,
  },
  {
    title: 'Dashboard',
    description: 'View activity and event statistics.',
    href: '/coordinator/dashboard',
    icon: BarChart3,
  },
  {
    title: 'Communication',
    description: 'Send messages to assigned volunteers.',
    href: '/coordinator/communication',
    icon: MessageSquare,
  },
];

export function CoordinatorHomePage() {
  return (
    <main className="min-h-screen bg-[#F2F5F1] px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <section className="relative overflow-hidden rounded-3xl bg-[#304A35] px-6 py-12 text-white shadow-lg sm:px-10">
          <div className="relative z-10 max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#C9D8C9]">
              Coordinator workspace
            </p>

            <h1 className="mt-3 text-4xl font-bold sm:text-5xl">Welcome to CoordiNet</h1>

            <p className="mt-4 text-sm leading-6 text-[#E0E9E0] sm:text-base">
              Manage events, volunteers, schedules, attendance, and communication in one place.
            </p>
          </div>

          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#6F8F70]/40" />
          <div className="absolute -bottom-32 right-20 h-72 w-72 rounded-full bg-[#B4C9B2]/20" />
        </section>

        <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {coordinatorFeatures.map(({ title, description, href, icon: Icon }) => (
            <article
              key={title}
              className="rounded-3xl bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E1EBDD] text-[#3D552C]">
                <Icon className="h-6 w-6" />
              </div>

              <h2 className="mt-5 text-xl font-bold text-slate-800">{title}</h2>

              <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">{description}</p>

              <Link
                to={href}
                className="mt-5 inline-block font-semibold text-[#3D552C] hover:underline"
              >
                Explore →
              </Link>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}

export default CoordinatorHomePage;
