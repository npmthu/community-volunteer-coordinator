import { ATTENDANCE_HERO_BANNER_IMAGE } from '@/constants/attendance';
import './HeroBanner.css';

export interface HeroBannerProps {
  title: string;
  subtitle?: string;
}

export function HeroBanner({ title, subtitle }: HeroBannerProps) {
  return (
    <section
      className="hero-banner"
      style={{ backgroundImage: `url(${ATTENDANCE_HERO_BANNER_IMAGE})` }}
    >
      <div className="hero-banner__overlay" aria-hidden="true" />
      <div className="hero-banner__content">
        <h1 className="hero-banner__title">{title}</h1>
        {subtitle ? <h2 className="hero-banner__subtitle">{subtitle}</h2> : null}
      </div>
    </section>
  );
}

export default HeroBanner;
