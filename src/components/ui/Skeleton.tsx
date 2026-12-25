import { cn } from './cn'

/** Плашка-заглушка. Декоративна: сам факт загрузки объявляет обёртка SkeletonList / role="status". */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('block animate-pulse rounded-sm bg-surface-sunken motion-reduce:animate-none', className)}
    />
  )
}

/** Заглушка карточки: обложка 16:9, заголовок, две строки. */
export function SkeletonCard({ withMedia = true }: { withMedia?: boolean }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg bg-surface p-4 shadow-card">
      {withMedia ? <Skeleton className="aspect-video w-full rounded-md" /> : null}
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  )
}

export function SkeletonList({ count = 3, label = 'Загружаем', withMedia = false }: { count?: number; label?: string; withMedia?: boolean }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      <span className="sr-only">{label}…</span>
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} withMedia={withMedia} />
      ))}
    </div>
  )
}
