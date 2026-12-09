import { Link } from 'react-router-dom';
import { useHealthQuery } from '../generated/graphql';
import { buttonVariants } from '../lib/button-variants';

export function HomePage() {
  const { data, loading, error } = useHealthQuery();

  return (
    <div>
      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-[1.05fr_0.95fr] md:items-center md:py-28">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-900/10 bg-white px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.13em] text-emerald-800">
            <span className="size-2 rounded-full bg-amber-400" /> Better things happen together
          </p>
          <h1 className="max-w-xl text-5xl font-semibold leading-[1.08] tracking-[-0.045em] text-emerald-950 md:text-7xl">
            Good things start with{' '}
            <span className="font-serif font-normal italic text-emerald-700">showing up.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-stone-600">
            Find a cause close to home, lend a hand, and see what your community can do when
            everyone brings a little something.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/events"
              className={buttonVariants({
                size: 'lg',
                className: 'shadow-sm hover:-translate-y-0.5',
              })}
            >
              Find a volunteer event <span aria-hidden="true">→</span>
            </Link>
            <span className="text-sm text-stone-500">Your hour can make a difference.</span>
          </div>
          <p className="mt-8 text-xs text-stone-500" role="status" aria-live="polite">
            {loading && 'Connecting to the community…'}
            {error && 'Community status is unavailable.'}
            {data && `Community service: ${data.health.status}`}
          </p>
        </div>
        <div className="relative mx-auto w-full max-w-lg">
          <div className="absolute -right-5 -top-5 size-28 rounded-full bg-amber-200/80" />
          <div className="absolute -bottom-7 -left-6 size-36 rounded-full bg-emerald-200/80" />
          <div className="relative overflow-hidden rounded-[2rem] bg-[#dfe9d7] p-5 shadow-xl shadow-emerald-950/10">
            <div className="flex aspect-[4/3] flex-col justify-between rounded-[1.5rem] bg-gradient-to-br from-[#b8d2b7] via-[#d2dfc7] to-[#f0dfb8] p-6">
              <div className="flex justify-between text-sm font-medium text-emerald-950/70">
                <span>COMMUNITY GARDEN</span>
                <span>✳</span>
              </div>
              <div className="grid grid-cols-3 items-end gap-3" aria-hidden="true">
                <div className="h-24 rounded-t-full bg-emerald-800/75" />
                <div className="h-36 rounded-t-full bg-amber-600/65" />
                <div className="h-28 rounded-t-full bg-emerald-900/55" />
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-white/80 px-4 py-3 backdrop-blur">
                <div>
                  <p className="font-semibold text-emerald-950">Saturday garden crew</p>
                  <p className="mt-1 text-xs text-stone-600">A little help goes a long way</p>
                </div>
                <span
                  className="grid size-9 place-items-center rounded-full bg-emerald-800 text-white"
                  aria-hidden="true"
                >
                  ↗
                </span>
              </div>
            </div>
          </div>
          <p className="relative mt-5 text-center text-xs uppercase tracking-[0.18em] text-stone-500">
            Neighbors helping neighbors, one shift at a time
          </p>
        </div>
      </section>
      <section className="border-y border-stone-200/80 bg-white/70">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 sm:grid-cols-3">
          <div>
            <p className="font-semibold text-emerald-950">Choose your cause</p>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              From local cleanups to food events, find a way to pitch in.
            </p>
          </div>
          <div>
            <p className="font-semibold text-emerald-950">Pick a time that works</p>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              Browse open shifts and sign up when you’re free.
            </p>
          </div>
          <div>
            <p className="font-semibold text-emerald-950">Make it count</p>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              Small acts add up to a community everyone can be proud of.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
