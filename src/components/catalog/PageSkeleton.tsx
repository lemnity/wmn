import { Skeleton, SkeletonList } from '../ui/Skeleton'

/** Загрузка в форме будущего экрана: заголовок и карточки-заглушки из кита (screens.md 2). */
export function PageSkeleton({ rows = 3, cover = false }: { rows?: number; cover?: boolean }) {
  return (
    <div className="flex flex-col gap-6 pt-4">
      <div aria-hidden="true" className="flex flex-col gap-3">
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-4 w-full" />
      </div>
      <SkeletonList count={rows} withMedia={cover} />
    </div>
  )
}
