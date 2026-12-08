import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <h1 className="text-4xl font-semibold text-emerald-950">We couldn’t find that page.</h1>
      <Link className="mt-6 inline-block text-emerald-800 underline" to="/">
        Back home
      </Link>
    </section>
  );
}
