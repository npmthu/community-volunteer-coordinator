import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LinkButton } from '@/shared/components/button';
import './Card.css';

export interface HomeFeatureCardProps {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  actionLabel?: string;
}

export function HomeFeatureCard({
  title,
  description,
  href,
  icon: Icon,
  actionLabel = 'Explore →',
}: HomeFeatureCardProps) {
  return (
    <article className="home-card">
      <div className="home-card-icon">
        <Icon className="h-6 w-6" />
      </div>

      <h2 className="home-card-title">{title}</h2>

      <p className="home-card-desc home-card-desc--min">{description}</p>

      <LinkButton asChild variant="link" className="home-card-link">
        <Link to={href}>{actionLabel}</Link>
      </LinkButton>
    </article>
  );
}

export default HomeFeatureCard;
