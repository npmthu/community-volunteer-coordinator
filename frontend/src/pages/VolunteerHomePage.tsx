import { CalendarDays, ClipboardList, FileText, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';

const cards = [
  {
    title: 'Events',
    description: 'Explore and join volunteer events.',
    icon: CalendarDays,
    to: '/volunteer/events',
  },
  {
    title: 'Schedule',
    description: 'View your upcoming volunteer shifts.',
    icon: ClipboardList,
    to: '/schedules',
  },
  {
    title: 'Report',
    description: 'Track your volunteer activities.',
    icon: FileText,
    to: '/reports',
  },
  {
    title: 'Profile',
    description: 'Manage your personal information.',
    icon: UserRound,
    to: '/profile',
  },
];

export function VolunteerHomePage() {
  return (
    <main className="min-h-screen bg-[#F2F5F1]">
      <section className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#304A35] px-6 py-12 text-white shadow-lg sm:px-10">
          <div className="relative z-10 max-w-xl">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#C9D8C9]">
              Volunteer space
            </p>

            <h1 className="text-4xl font-bold sm:text-5xl">Welcome to CoordiNet</h1>

            <p className="mt-4 text-sm leading-6 text-[#E0E9E0] sm:text-base">
              Discover meaningful events and make a difference in your community.
            </p>
          </div>

          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#6F8F70]/40" />
          <div className="absolute -bottom-32 right-20 h-72 w-72 rounded-full bg-[#B4C9B2]/20" />
        </div>

        <section className="mt-8 grid gap-5 sm:grid-cols-2">
          {cards.map(({ title, description, icon: Icon, to }) => (
            <article
              key={title}
              className="rounded-3xl bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E1EBDD] text-[#3D552C]">
                <Icon className="h-6 w-6" />
              </div>

              <h2 className="mt-5 text-2xl font-bold text-slate-800">{title}</h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>

              <Link
                to={to}
                className="mt-6 inline-block font-semibold text-[#3D552C] hover:underline"
              >
                Explore →
              </Link>
            </article>
          ))}
        </section>
      </section>
    </main>
  );
}

export default VolunteerHomePage;
