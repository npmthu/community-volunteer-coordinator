import { useState } from 'react';
import { Bell, ChevronDown, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

import logo from '@/assets/logo.svg';
import { Button } from '@/shared/components/Button';
import { UserAvatar } from '@/shared/components/UserAvatar';

interface DashboardHeaderProps {
  fullName?: string | null;
  avatarUrl?: string | null;
}

export function DashboardHeader({ fullName, avatarUrl }: DashboardHeaderProps) {
  const [featuresOpen, setFeaturesOpen] = useState(false);

  const displayName = fullName || 'Coordinator';

  return (
    <section className="bg-banner bg-[image:var(--banner-gradient)] px-4 pt-5 text-banner-foreground sm:px-6">
      <div className="mx-auto max-w-7xl">
        <header className="relative z-20 rounded-full border border-border bg-card px-5 py-3 text-card-foreground shadow-card">
          <nav
            aria-label="Dashboard navigation"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <Link to="/" className="flex shrink-0 items-center gap-2">
              <img src={logo} alt="CoordiNet logo" className="size-9 object-contain" />

              <span className="text-lg font-bold text-primary">CoordiNet</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2 sm:gap-4">
              <Button asChild variant="ghost" className="rounded-full">
                <Link to="/">Home</Link>
              </Button>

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
                <Button
                  type="button"
                  aria-expanded={featuresOpen}
                  onClick={() => setFeaturesOpen((open) => !open)}
                  className="rounded-full"
                >
                  Features
                  <ChevronDown />
                </Button>

                {featuresOpen && (
                  <div className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-elevated">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setFeaturesOpen(false)}
                      className="w-full justify-start bg-primary-soft text-primary"
                    >
                      Dashboard
                    </Button>

                    <Button asChild variant="ghost" className="w-full justify-start">
                      <Link to="/coordinator/events">Manage Events</Link>
                    </Button>

                    <Button asChild variant="ghost" className="w-full justify-start">
                      <Link to="/events">Explore Events</Link>
                    </Button>
                  </div>
                )}
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled
                aria-label="Messages unavailable"
                title="Messages unavailable"
                className="rounded-full"
              >
                <MessageCircle />
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled
                aria-label="Notifications unavailable"
                title="Notifications unavailable"
                className="rounded-full"
              >
                <Bell />
              </Button>

              <div className="flex items-center gap-2 border-l border-border pl-3">
                <span className="hidden max-w-40 truncate text-sm font-medium lg:block">
                  Hello, {displayName}
                </span>

                <UserAvatar
                  name={displayName}
                  avatarUrl={avatarUrl}
                  size="md"
                  className="bg-primary-soft text-primary"
                />
              </div>
            </div>
          </nav>
        </header>

        <div className="py-12 text-center sm:py-16">
          <h1 className="text-4xl font-bold tracking-wider sm:text-5xl">DASHBOARD</h1>

          <p className="mt-3 text-sm text-primary-foreground/80 sm:text-base">
            Monitor events, volunteers and operations
          </p>
        </div>
      </div>
    </section>
  );
}
