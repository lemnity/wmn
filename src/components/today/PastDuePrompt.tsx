import Link from 'next/link'

import { ButtonLink } from '../ui/Button'

/**
 * Бережный вопрос после ПДР (screens.md 3.2): вместо недели — врезка на шапке.
 * «Пока нет» скрывает вопрос на 3 дня (cookie), «Беременность прервалась» — тихая отдельная ссылка.
 */
export function PastDuePrompt({ snoozeAction }: { snoozeAction?: () => Promise<void> }) {
  return (
    <div className="mt-4 flex flex-col gap-3 rounded-md bg-on-hero/15 p-4">
      <p className="text-body font-semibold">
        Как вы? Если ребёнок уже родился, переключим приложение на первые недели после родов.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <ButtonLink href="/kabinet/etap" variant="inverse">
          Да, родился
        </ButtonLink>
        <form action={snoozeAction} className="contents">
          <button
            type="submit"
            className="inline-flex min-h-tap items-center justify-center rounded-pill px-4 text-body-sm font-semibold text-on-hero ring-1 ring-on-hero/60 transition-colors duration-200 ease-calm hover:bg-on-hero/15"
          >
            Пока нет
          </button>
        </form>
      </div>
      <Link
        href="/kabinet/tihiy-rezhim"
        className="inline-flex min-h-tap items-center self-start text-caption text-on-hero-muted underline underline-offset-4"
      >
        Беременность прервалась
      </Link>
    </div>
  )
}
