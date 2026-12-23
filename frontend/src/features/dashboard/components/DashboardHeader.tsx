export function DashboardHeader() {
  return (
    <section className="bg-banner bg-[image:var(--banner-gradient)] px-4 pt-5 text-banner-foreground sm:px-6">
      <div className="mx-auto max-w-7xl">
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
