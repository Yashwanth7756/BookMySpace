export function Spinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const s = { sm: 'h-4 w-4', md: 'h-7 w-7', lg: 'h-10 w-10' }[size];
  return (
    <div
      role="status"
      aria-label="Loading"
      className={`${s} animate-spin rounded-full border-2 border-crest-600 border-t-transparent`}
    />
  );
}

export function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-paper-50">
      <div className="flex flex-col items-center gap-3">
        <Spinner size="lg" />
        <p className="text-ink-500 text-sm font-medium">Opening campus ledger...</p>
      </div>
    </div>
  );
}

export function SkeletonBox({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-xl bg-paper-200/70 animate-pulse ${className}`}
    />
  );
}

export function CardSkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card p-5 space-y-3">
          <div className="flex justify-between items-start">
            <SkeletonBox className="h-6 w-44" />
            <SkeletonBox className="h-5 w-16 rounded-full" />
          </div>
          <SkeletonBox className="h-4 w-32" />
          <div className="grid grid-cols-2 gap-3 pt-2">
            <SkeletonBox className="h-14" />
            <SkeletonBox className="h-14" />
          </div>
          <SkeletonBox className="h-9 w-full" />
        </div>
      ))}
    </div>
  );
}
