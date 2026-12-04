// Visas medan en adminsida hämtar data.
export function AdminSkeleton() {
  return (
    <div aria-busy="true" aria-label="Hämtar">
      <div className="h-[72px] border-b border-line bg-canvas" />
      <div className="page-container pt-12">
        <div className="h-9 w-48 animate-pulse rounded-ui bg-fill" />
        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-ui bg-fill" />
          ))}
        </div>
        <div className="mt-6 h-64 animate-pulse rounded-ui bg-fill" />
      </div>
    </div>
  );
}
