import {
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  ContactRound,
  FileText,
  MessageSquare,
} from 'lucide-react';
import { HomeFeatureCard } from '@/shared/components/card';
import { HeroBanner } from '@/shared/components/HeroBanner';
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
    <main className="home-page">
      <HeroBanner
        title="Welcome to CoordiNet"

        subtitle="Manage events, schedules, and volunteer teams in one place"
      />

      <div className="home-container">
        <div className="home-hero-blob-top" />
        <div className="home-hero-blob-bottom" />

        <section className="home-grid home-grid--coordinator">
          {coordinatorFeatures.map((feature) => (
            <HomeFeatureCard key={feature.title} {...feature} />
          ))}
        </section>
      </div>
    </main>
  );
}

export default CoordinatorHomePage;
