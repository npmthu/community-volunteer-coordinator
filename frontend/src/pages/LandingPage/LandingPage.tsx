import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { PublicHeader } from '../../shared/components/PublicHeader';
import landingHandsImg from '../../assets/landing-page/landing-page-7.jpg';
import landingImg1 from '../../assets/landing-page/landing-page-1.jpg';
import landingImg2 from '../../assets/landing-page/landing-page-2.jpg';
import landingImg3 from '../../assets/landing-page/landing-page-3.jpg';
import landingImg4 from '../../assets/landing-page/landing-page-4.jpg';
import landingImg5 from '../../assets/landing-page/landing-page-5.jpg';
import landingImg6 from '../../assets/landing-page/landing-page-6.jpg';
import './LandingPage.css';

type ActivityCard = {
  label: string;
  surfaceClass: string;
  badgeClass: string;
  imageSrc?: string;
  imageAlt?: string;
  showBadge?: boolean;
};

const ACTIVITY_CARDS: ActivityCard[] = [
  {
    label: 'Environment',
    surfaceClass: 'from-[#cfe0c4] to-[#b9cfab]',
    badgeClass: 'text-[#2b4929]',
    imageSrc: landingImg1,
    imageAlt: 'Volunteers gardening and caring for a park',
    showBadge: false,
  },
  {
    label: 'Disaster Relief',
    surfaceClass: 'from-[#ebd9ca] to-[#dcc5b3]',
    badgeClass: 'text-[#543a29]',
    imageSrc: landingImg2,
    imageAlt: 'Volunteers loading relief food crates',
    showBadge: false,
  },
  {
    label: 'Education',
    surfaceClass: 'from-[#f2dfc0] to-[#e4cba1]',
    badgeClass: 'text-[#5b3d17]',
    imageSrc: landingImg3,
    imageAlt: 'Volunteer teaching children in a classroom',
    showBadge: false,
  },
  {
    label: 'Clean-up',
    surfaceClass: 'from-[#d7e5cf] to-[#c3d6b8]',
    badgeClass: 'text-[#2b4929]',
    imageSrc: landingImg4,
    imageAlt: 'Volunteers collecting litter in a forest',
    showBadge: false,
  },
  {
    label: 'Charity',
    surfaceClass: 'from-[#f5dfba] to-[#e9c892]',
    badgeClass: 'text-[#5b3d17]',
    imageSrc: landingImg5,
    imageAlt: 'Volunteers distributing food and water',
    showBadge: false,
  },
  {
    label: 'Healthcare',
    surfaceClass: 'from-[#cde0ea] to-[#b1cddc]',
    badgeClass: 'text-[#214557]',
    imageSrc: landingImg6,
    imageAlt: 'Medical volunteers checking blood pressure',
    showBadge: false,
  },
];

const ORBIT_CYCLE_SECONDS = 24;

export function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#ecefe9] text-[#284229]">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero: ảnh bàn tay hòa mềm sang cột nội dung */}
        <section className="relative overflow-hidden bg-[#ecefe9]">
          <div className="grid min-h-[480px] items-center md:grid-cols-[1.18fr_0.82fr] lg:min-h-[560px]">
            {/* Cột trái: bám trái nhưng kéo vùng nắm tay vào trung tâm hơn */}
            <div className="relative flex h-full items-center self-stretch">
              <div className="lp-hero-hand-wrap">
                <img
                  src={landingHandsImg}
                  alt="Volunteers holding hands in support"
                  className="lp-hero-hand-img"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 shadow-[inset_0_0_48px_24px_#ecefe9]"
                />
              </div>
            </div>

            {/* Cột phải: Tiêu đề + 2 nút CTA + link Sign in */}
            <div className="mx-auto w-full max-w-2xl px-6 py-12 sm:px-10 md:py-16 md:pl-2 lg:pl-2 lg:pr-16">
              <h1 className="font-serif text-4xl font-bold leading-[1.08] tracking-tight text-[#2c4a2d] sm:text-5xl lg:text-[3.4rem]">
                Be a volunteer.
                <span className="block">Love never disappears.</span>
              </h1>

              <p className="mt-5 max-w-md text-sm leading-6 text-[#4f5d50] sm:text-[15px]">
                One shared workspace for coordinators and volunteers — shifts, events, and
                attendance in one place.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/register?role=coordinator"
                  className="rounded-full bg-[#dfa93b] px-6 py-2.5 text-sm font-semibold text-[#23261d] shadow-xs transition-colors hover:bg-[#cf992c]"
                >
                  Join as Coordinator
                </Link>
                <Link
                  to="/register?role=volunteer"
                  className="rounded-full border border-[#2c4a2d]/35 bg-white/60 px-6 py-2.5 text-sm font-semibold text-[#2c4a2d] transition-colors hover:border-[#2c4a2d] hover:bg-white"
                >
                  I&apos;m a volunteer
                </Link>
              </div>

              <p className="mt-5 text-sm text-[#4f5d50]">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="font-semibold text-[#2c4a2d] underline decoration-[#2c4a2d]/50 underline-offset-4 transition-colors hover:text-[#1d321e] hover:decoration-[#1d321e]"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </section>

        {/* Arch-curved Moving Activity Strip + Editorial Caption */}
        <section
          className="relative overflow-hidden bg-[#ecefe9] pt-6 pb-20 sm:pt-8 sm:pb-24"
          aria-label="Volunteer activities showcase"
        >
          <div className="lp-arch-stage">
            {ACTIVITY_CARDS.map((card, index) => {
              const total = ACTIVITY_CARDS.length;
              const orbitDelay = `${-(index * (ORBIT_CYCLE_SECONDS / total))}s`;
              const staticAngle = `${(index - (total - 1) / 2) * 9}deg`;

              return (
                <div
                  key={card.label}
                  className="lp-arch-orbit-item"
                  style={
                    {
                      '--orbit-delay': orbitDelay,
                      '--static-angle': staticAngle,
                    } as CSSProperties
                  }
                >
                  <article className="lp-arch-card relative h-36 w-36 overflow-hidden rounded-2xl shadow-md transition-transform duration-300 hover:-translate-y-2 sm:h-44 sm:w-44">
                    {card.imageSrc ? (
                      <img
                        src={card.imageSrc}
                        alt={card.imageAlt ?? card.label}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-white/60">
                        <span className="font-serif text-2xl font-bold text-[#2c4a2d]/30">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                      </div>
                    )}
                    {card.showBadge !== false && (
                      <span
                        className={`absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold shadow-xs ${card.badgeClass}`}
                      >
                        {card.label}
                      </span>
                    )}
                  </article>
                </div>
              );
            })}
          </div>

          <div className="relative z-10 mx-auto -mt-12 max-w-xl px-4 text-center sm:-mt-16">
            <h2 className="font-serif text-3xl font-bold tracking-tight text-[#2c4a2d] sm:text-4xl">
              Every helping hand,
              <span className="block">in the right place</span>
            </h2>
            <p className="mt-3 text-sm font-medium text-[#5c6a5d]">
              A capstone project by team STARWARS
            </p>
            <p className="mt-1.5 text-xs text-[#7a867b]">
              Community photography across volunteer categories
            </p>
          </div>
        </section>
      </main>

      {/* Dark Editorial Footer */}
      <footer className="bg-[#141713] text-[#a7b0a5]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs sm:flex-row sm:px-6 lg:px-8">
          <p>
            <span className="font-serif font-semibold text-white">CoordiNet</span>
            <span className="mx-1.5 text-[#5c655a]">&middot;</span>
            <span>Workspace for coordinators &amp; volunteers</span>
          </p>
          <p className="text-[#8e978c]">&copy; 2026 &middot; Capstone project by team STARWARS</p>
        </div>
      </footer>
    </div>
  );
}
