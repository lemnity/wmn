import Link from 'next/link'

import { ButtonLink } from '../ui/Button'
import { cn } from '../ui/cn'

/**
 * Бережный вопрос после ПДР (screens.md 3.2): вместо недели — врезка на шапке.
 * «Пока нет» скрывает вопрос на 3 дня (cookie), «Беременность прервалась» — тихая отдельная ссылка.
 */
export function PastDuePrompt({
  snoozeAction,
  tone = 'hero',
}: {
  snoozeAction?: () => Promise<void>
  /** inverse — на тёмной бенто-карточке «Сегодня» (ПК). */
  tone?: 'hero' | 'inverse'
}) {
  const inverse = tone === 'inverse'
  return (
    <div className={cn('mt-4 flex flex-col gap-3 rounded-md p-4', inverse ? 'bg-on-inverse/10' : 'bg-on-hero/15')}>
      <p className="text-body font-semibold">
        Как вы? Если ребёнок уже родился, переключим приложение на первые недели после родов.
      </p>
      <div className="grid grid-cols-2 gap-2">
        {inverse ? (
          <Link
            href="/kabinet/etap"
            className="inline-flex min-h-tap items-center justify-center rounded-pill bg-on-inverse-accent px-4 text-body-sm font-semibold text-inverse transition-colors duration-200 ease-calm hover:bg-on-inverse-accent/90"
          >
            Да, родился
          </Link>
        ) : (
          <ButtonLink href="/kabinet/etap" variant="inverse">
            Да, родился
          </ButtonLink>
        )}
        <form action={snoozeAction} className="contents">
          <button
            type="submit"
            className={cn(
              'inline-flex min-h-tap items-center justify-center rounded-pill px-4 text-body-sm font-semibold ring-1 transition-colors duration-200 ease-calm',
              inverse
                ? 'text-on-inverse ring-on-inverse/60 hover:bg-on-inverse/10'
                : 'text-on-hero ring-on-hero/60 hover:bg-on-hero/15',
            )}
          >
            Пока нет
          </button>
        </form>
      </div>
      <Link
        href="/kabinet/tihiy-rezhim"
        className={cn(
          'inline-flex min-h-tap items-center self-start text-caption underline underline-offset-4',
          inverse ? 'text-on-inverse-muted' : 'text-on-hero-muted',
        )}
      >
        Беременность прервалась
      </Link>
    </div>
  )
}
