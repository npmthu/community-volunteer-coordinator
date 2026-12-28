import {
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  ContactRound,
  FileText,
  MessageSquare,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import './HomePage.css';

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
      <div className="home-container">
        <section className="home-hero">
          <div className="home-hero-content">
            <p className="home-hero-eyebrow">Coordinator workspace</p>

            <h1 className="home-hero-title">Welcome to CoordiNet</h1>

            <p className="home-hero-subtitle">
              Manage events, volunteers, schedules, attendance, and communication in one place.
            </p>
          </div>

          <div className="home-hero-blob-top" />
          <div className="home-hero-blob-bottom" />
        </section>

        <section className="home-grid home-grid--coordinator">
          {coordinatorFeatures.map(({ title, description, href, icon: Icon }) => (
            <article key={title} className="home-card">
              <div className="home-card-icon">
                <Icon className="h-6 w-6" />
              </div>

              <h2 className="home-card-title">{title}</h2>

              <p className="home-card-desc home-card-desc--min">{description}</p>

              <Link to={href} className="home-card-link">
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
