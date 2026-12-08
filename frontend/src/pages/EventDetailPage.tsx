import { useParams } from 'react-router-dom';

export function EventDetailPage() {
  const { id } = useParams();
  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">
        Volunteer event
      </p>
      <h1 className="mt-3 text-4xl font-semibold text-emerald-950">Event details</h1>
      <p className="mt-4 text-stone-600">Details for event {id} will appear here.</p>
    </section>
  );
}
