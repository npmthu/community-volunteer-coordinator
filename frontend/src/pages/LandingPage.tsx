import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useHealthQuery } from '../generated/graphql';
import { buttonVariants } from '../lib/button-variants';

const highlights = [
  'Choose your cause',
  'Pick a time that works',
  'Make it count',
  'Choose your cause',
  'Pick a time that works',
  'Make it count',
];

const waysToHelp = [
  {
    number: '01',
    title: 'Choose your cause',
    description: 'From local cleanups to food events, find a way to pitch in.',
  },
  {
    number: '02',
    title: 'Pick a time that works',
    description: "Browse open shifts and sign up when you're free.",
  },
  {
    number: '03',
    title: 'Make it count',
    description: 'Small acts add up to a community everyone can be proud of.',
  },
];

export function LandingPage() {
  const { data, loading, error } = useHealthQuery();

  return (
    <div className="overflow-x-hidden bg-[#f4f6fb] text-slate-950">
      <section
        id="home"
        className="relative overflow-hidden bg-[linear-gradient(135deg,#f8fbff_0%,#eef5ff_48%,#f7fbff_100%)]"
      >
        <div className="animate-pulse-glow absolute -left-32 top-20 h-80 w-80 rounded-full bg-blue-200/35 blur-3xl" />
        <div className="animate-pulse-glow absolute -right-40 top-8 h-[30rem] w-[30rem] rounded-full bg-cyan-200/25 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_20%,rgba(37,99,235,0.10),transparent_30%),radial-gradient(circle_at_82%_74%,rgba(6,182,212,0.12),transparent_34%)]" />

        <div className="relative mx-auto grid min-h-[min(780px,calc(100vh_-_5rem))] max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-blue-200/60 bg-white/80 px-4 py-2 text-xs font-bold text-slate-700 shadow-sm backdrop-blur-md">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-2.5 py-0.5 text-[11px] font-extrabold text-primary">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
                </span>
                StarWars
              </span>
              <span className="h-3 w-px bg-slate-200" />
              <span className="tracking-wide text-slate-600">Better things happen together</span>
            </div>

            <h1 className="text-5xl font-black leading-[1.08] text-slate-950 sm:text-6xl lg:text-7xl">
              <span className="block">Good things start with</span>
              <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500 bg-clip-text text-transparent animate-shimmer">
                showing up.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              Find a cause close to home, lend a hand, and see what your community can do when
              everyone brings a little something.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {waysToHelp.map(({ title }, index) => (
                <span
                  key={`${title}-${index}`}
                  className="rounded-full border border-blue-100 bg-white px-4 py-2 text-xs font-black text-slate-700 shadow-sm"
                >
                  {title}
                </span>
              ))}
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to="/events"
                className={buttonVariants({
                  size: 'lg',
                  className:
                    'gap-2 shadow-lg shadow-blue-600/20 transition-transform hover:scale-[1.02]',
                })}
              >
                Find a volunteer event <span aria-hidden="true">&rarr;</span>
              </Link>
              <span className="text-sm font-semibold text-slate-500">
                Your hour can make a difference.
              </span>
            </div>

            <p
              className="mt-5 flex items-center gap-2 text-sm font-semibold text-slate-500"
              role="status"
              aria-live="polite"
            >
              <span
                className={`size-2 rounded-full ${loading ? 'animate-pulse bg-blue-500' : error ? 'bg-red-500' : 'bg-emerald-500'}`}
                aria-hidden="true"
              />
              {loading && 'Connecting to the community…'}
              {error && 'Community status is unavailable.'}
              {data && `Community service: ${data.health.status}`}
            </p>
          </div>

          <div className="relative z-[1] mx-auto w-full max-w-xl">
            <div className="landing-corkboard transition-transform duration-500 hover:shadow-2xl">
              <div className="relative grid grid-cols-2 gap-4">
                <article
                  className="landing-polaroid col-span-2"
                  style={{ '--rot': '-1.2deg' } as CSSProperties}
                >
                  <span className="landing-pin animate-pulse" />
                  <div className="relative h-56 overflow-hidden rounded-sm bg-[linear-gradient(145deg,#bfdbfe_0%,#dbeafe_48%,#fef3c7_100%)] sm:h-64">
                    <div className="absolute -right-8 -top-10 size-40 rounded-full bg-amber-200/80" />
                    <div className="absolute -left-12 top-8 size-36 rounded-full bg-white/50 blur-sm" />
                    <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-blue-900/25 to-transparent" />
                    <div
                      className="absolute bottom-8 left-8 flex items-end gap-3"
                      aria-hidden="true"
                    >
                      <span className="h-20 w-12 rounded-t-full bg-blue-700/80" />
                      <span className="h-28 w-14 rounded-t-full bg-amber-500/90" />
                      <span className="h-24 w-12 rounded-t-full bg-emerald-600/80" />
                    </div>
                    <span className="absolute right-5 top-5 rounded-full bg-white/90 px-3 py-1 text-xs font-black text-primary shadow-sm">
                      Neighbors together
                    </span>
                  </div>
                  <span className="landing-polaroid-cap">A little help goes a long way</span>
                </article>

                <article
                  className="landing-polaroid"
                  style={{ '--rot': '2deg', '--ty': '8px' } as CSSProperties}
                >
                  <span className="landing-pin animate-pulse" />
                  <div className="grid h-32 place-items-center rounded-sm bg-gradient-to-br from-blue-100 to-indigo-200 text-4xl font-black text-blue-700">
                    01
                  </div>
                  <span className="landing-polaroid-cap">Choose a cause</span>
                </article>

                <article
                  className="landing-polaroid"
                  style={{ '--rot': '-2.5deg', '--ty': '-4px' } as CSSProperties}
                >
                  <span className="landing-pin animate-pulse" />
                  <div className="grid h-32 place-items-center rounded-sm bg-gradient-to-br from-amber-100 to-orange-200 text-4xl font-black text-orange-700">
                    02
                  </div>
                  <span className="landing-polaroid-cap">Show up together</span>
                </article>
              </div>

              <div className="landing-mini-report animate-hero-float-reverse absolute -bottom-10 -left-8 z-20 hidden w-64 rounded-2xl border border-blue-100/90 bg-white/95 p-4 shadow-xl shadow-blue-950/10 backdrop-blur md:block lg:-left-12">
                <p className="text-xs font-black uppercase tracking-wider text-primary">StarWars</p>
                <p className="mt-1 text-sm font-bold text-slate-700">
                  Neighbors helping neighbors, one shift at a time.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        className="landing-ticker-wrap overflow-hidden border-y border-slate-200 bg-white py-3"
        aria-label="Ways to help"
      >
        <div className="landing-ticker-track">
          {highlights.map((item, index) => (
            <span
              key={`${item}-${index}`}
              className="inline-flex items-center gap-3 text-sm font-black text-slate-600"
            >
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              {item}
            </span>
          ))}
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-primary">
              One community, many ways to help
            </p>
            <h2 className="mt-3 text-4xl font-black leading-tight text-slate-950 sm:text-5xl">
              Small acts make a stronger community.
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {waysToHelp.map((item) => (
              <article key={item.number} className="landing-card group p-6 sm:p-7">
                <span className="mb-6 grid size-11 place-items-center rounded-xl bg-blue-50 text-sm font-black text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                  {item.number}
                </span>
                <h3 className="text-xl font-black text-slate-950 transition-colors group-hover:text-primary">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{item.description}</p>
              </article>
            ))}
          </div>
          <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-3xl bg-[linear-gradient(120deg,#2563eb,#4f46e5_60%,#0ea5e9)] px-6 py-8 text-white shadow-lg shadow-blue-900/15 sm:flex-row sm:items-center sm:px-9">
            <div>
              <h3 className="text-2xl font-black">Ready to lend a hand?</h3>
              <p className="mt-2 text-sm font-semibold text-blue-50">
                Find a cause close to home and choose a shift that works for you.
              </p>
            </div>
            <Link
              to="/events"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-extrabold text-primary shadow-sm transition-transform hover:scale-[1.02]"
            >
              Explore events <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
