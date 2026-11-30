// Visas medan en adminsida hämtar data.
export function AdminSkeleton() {
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[248px_minmax(0,1fr)]" aria-busy="true" aria-label="Hämtar">
      <div className="h-28 border-b border-line bg-canvas lg:h-dvh lg:border-r lg:border-b-0" />
      <div className="px-4 pt-8 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-[1120px]">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-line" />
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-canvas" />
            ))}
          </div>
          <div className="mt-6 h-64 animate-pulse rounded-2xl bg-canvas" />
        </div>
      </div>
    </div>
  );
}
