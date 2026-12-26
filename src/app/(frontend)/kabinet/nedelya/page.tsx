import { ChevronLeft, ChevronRight, FlaskConical, NotebookPen } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { EggProgress } from '@/components/egg/EggProgress'
import { WeekChecklist } from '@/components/today/WeekChecklist'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Curtain, HeroHeader } from '@/components/ui/HeroHeader'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { formatDayNumeric } from '@/data/dates'
import { getWeekContent, WEEK_LIMITS } from '@/data/today'

import { requireHealthConsent } from '../guard'

export const metadata = { title: 'Моя неделя — Мама рядом' }

const arrowClasses =
  'inline-flex min-h-tap items-center gap-1 rounded-pill px-3 text-body-sm font-semibold text-on-hero hover:bg-on-hero/15'

/**
 * «Моя неделя» (screens.md 3.11): неделя текущего этапа, текст, чек-лист, листание к соседним.
 * Тихий режим: экрана нет (rules.md 1.6) — уводим на главную.
 */
export default async function WeekPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await props.searchParams
  const requested = typeof sp.w === 'string' ? sp.w : undefined
  const { session } = await requireHealthConsent(
    `/kabinet/nedelya${requested ? `?w=${encodeURIComponent(requested)}` : ''}`,
  )
  if (session.quietMode) redirect('/')

  const progress = session.progress
  if (!progress) {
    return (
      <EmptyState
        title="Ваша неделя"
        description="Укажите дату родов или рождения ребёнка — покажем, что важно на вашей неделе."
        action={
<ButtonLink href="/kabinet/izmenit">Указать дату</ButtonLink>
        }
      />
    )
  }

  const { phase } = progress
  const limits = WEEK_LIMITS[phase]
  const current = Math.min(limits.max, Math.max(limits.min, progress.week))
  const parsed = requested ? Number(requested) : current
  const week =
    Number.isInteger(parsed) && parsed >= limits.min && parsed <= limits.max ? parsed : current
  const content = await getWeekContent(phase, week)
  const postpartum = phase === 'postpartum'

  return (
    <div className="flex flex-col">
      <HeroHeader>
        <h1 className="sr-only">Моя неделя</h1>
        <div className="pt-4">
          <EggProgress
            tone="onHero"
            phase={phase}
            week={week}
            day={week === current ? progress.day : undefined}
            isPastDue={week === current && progress.isPastDue}
          />
        </div>
        <nav aria-label="Соседние недели" className="mt-4 flex items-center justify-between">
          {week > limits.min ? (
            <Link
              href={`/kabinet/nedelya?w=${week - 1}`}
              className={arrowClasses}
              aria-label={`Неделя ${week - 1}`}
            >
              <ChevronLeft aria-hidden="true" className="size-5" />
              {week - 1}
            </Link>
          ) : (
            <span />
          )}
          {week !== current ? (
            <Link href="/kabinet/nedelya" className={arrowClasses}>
              Сейчас: {current}
            </Link>
          ) : (
            <span className="text-caption text-on-hero-muted">
              {postpartum ? 'неделя после родов' : 'текущая неделя'}
            </span>
          )}
          {week < limits.max ? (
            <Link
              href={`/kabinet/nedelya?w=${week + 1}`}
              className={arrowClasses}
              aria-label={`Неделя ${week + 1}`}
            >
              {week + 1}
              <ChevronRight aria-hidden="true" className="size-5" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </HeroHeader>

      <Curtain>
        {content ? (
          <>
            <Card as="article" padding="lg" className="flex flex-col gap-3">
              <h2 className="text-title-sm font-bold">{content.title}</h2>
              <div className="flex max-w-[40ch] flex-col gap-3">
                {content.paragraphs.map((p, i) => (
                  <p key={i} className="text-body">
                    {p}
                  </p>
                ))}
              </div>
              <p className="text-caption text-ink-muted">
                {content.reviewedAt
                  ? `Проверено врачом ${formatDayNumeric(content.reviewedAt)}${content.reviewedBy ? ` · ${content.reviewedBy}` : ''}`
                  : 'Текст ждёт проверки врачом.'}
              </p>
            </Card>
            {content.checklist.length ? (
              <WeekChecklist
                key={`${phase}-${week}`}
                phase={phase}
                week={week}
                items={content.checklist}
              />
            ) : null}
          </>
        ) : (
          <EmptyState
            title="Текст этой недели готовится"
            description="Загляните позже — мы добавим его после проверки врачом."
          />
        )}

        <ListGroup title="Вопросы к следующему приёму">
          <ListRow
            href="/kabinet/dnevnik?tab=doctor"
            icon={<NotebookPen strokeWidth={1.75} />}
            label="Вопросы врачу"
            description="Из дневника, с отметкой «Спросить врача»"
          />
          <ListRow
            href="/kabinet/analizy"
            icon={<FlaskConical strokeWidth={1.75} />}
            label="Мои анализы"
            description="Личный архив — по желанию"
          />
        </ListGroup>
      </Curtain>
    </div>
  )
}
