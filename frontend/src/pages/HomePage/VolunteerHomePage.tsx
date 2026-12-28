import { CalendarDays, ClipboardList, FileText, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import './HomePage.css';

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
    <main className="home-page">
      <section className="home-container">
        <div className="home-hero">
          <div className="home-hero-content home-hero-content--narrow">
            <p className="home-hero-eyebrow">Volunteer space</p>

            <h1 className="home-hero-title">Welcome to CoordiNet</h1>

            <p className="home-hero-subtitle">
              Discover meaningful events and make a difference in your community.
            </p>
          </div>

          <div className="home-hero-blob-top" />
          <div className="home-hero-blob-bottom" />
        </div>

        <section className="home-grid">
          {cards.map(({ title, description, icon: Icon, to }) => (
            <article key={title} className="home-card">
              <div className="home-card-icon">
                <Icon className="h-6 w-6" />
              </div>

              <h2 className="home-card-title home-card-title--lg">{title}</h2>

              <p className="home-card-desc">{description}</p>

              <Link to={to} className="home-card-link">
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
