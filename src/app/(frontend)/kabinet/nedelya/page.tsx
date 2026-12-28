import { ChevronLeft, ChevronRight, FlaskConical, NotebookPen } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { EggFigure } from '@/components/egg/EggFigure'
import { ActivityPanel } from '@/components/home/HomeCards'
import { ButtonLink } from '@/components/ui/Button'
import { cn } from '@/components/ui/cn'
import { CountUp } from '@/components/ui/CountUp'
import { EmptyState } from '@/components/ui/EmptyState'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { Path } from '@/components/ui/Path'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { daysBetween, formatDayNumeric, todayLocalDay } from '@/data/dates'
import { listMyExcursionRequests } from '@/data/excursions'
import { getActivityInput } from '@/data/homeStats'
import { plural } from '@/data/labels'
import { getWashingWarningFor, getWeekContent, WEEK_LIMITS } from '@/data/today'
import { eggCaption, elapsedFromWeekDay, getEggProgress } from '@/lib/eggProgress'
import { buildActivity } from '@/lib/homeCharts'

import { requireHealthConsent } from '../guard'

import { postpartumMilestones, pregnancyMilestones, type WeekPathEvent } from './weekPath'
import { WeekTasks } from './WeekTasks'

export const metadata = { title: 'Моя неделя — Мама рядом' }

const navPill =
  'inline-flex min-h-tap items-center gap-1 rounded-pill px-3 text-body-sm font-semibold text-on-inverse transition-colors duration-200 ease-calm hover:bg-on-inverse/10'

/**
 * «Моя неделя» (screens.md 3.11, art-direction-v4.md): сливовый блок с «Тропинкой» — путь до ПДР
 * (после родов — 40 недель) с яичком/птенчиком в точке недели и вехами (триместры, санитарные дни своего
 * роддома, экскурсия, ПДР). Единственный оркестрованный момент: линия прорисовывается, число досчитывает.
 * Ниже — текст недели, дела недели строками, «Мои 14 дней» (на текущей неделе), вопросы к приёму.
 * Тихий режим: экрана нет (rules.md 1.6) — уводим на главную.
 */
export default async function WeekPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await props.searchParams
  const requested = typeof sp.w === 'string' ? sp.w : undefined
  const { session, user } = await requireHealthConsent(
    `/kabinet/nedelya${requested ? `?w=${encodeURIComponent(requested)}` : ''}`,
  )
  if (session.quietMode) redirect('/')

  const progress = session.progress
  if (!progress) {
    return (
      <div className="pt-4 lg:pt-0">
        <EmptyState
          title="Ваша неделя"
          description="Укажите дату родов или рождения ребёнка — покажем, что важно на вашей неделе."
          action={<ButtonLink href="/kabinet/izmenit">Указать дату</ButtonLink>}
        />
      </div>
    )
  }

  const { phase } = progress
  const postpartum = phase === 'postpartum'
  const limits = WEEK_LIMITS[phase]
  const current = Math.min(limits.max, Math.max(limits.min, progress.week))
  const parsed = requested ? Number(requested) : current
  const week =
    Number.isInteger(parsed) && parsed >= limits.min && parsed <= limits.max ? parsed : current
  const isCurrent = week === current
  const today = todayLocalDay()
  const dueDay = !postpartum && session.dueDate ? session.dueDate.slice(0, 10) : null

  const [content, washing, requests, activityInput] = await Promise.all([
    getWeekContent(phase, week),
    postpartum ? Promise.resolve(null) : getWashingWarningFor(session),
    postpartum ? Promise.resolve([]) : listMyExcursionRequests(user),
    // «Мои 14 дней» — про сегодняшние две недели, на чужой неделе не показываем
    isCurrent ? getActivityInput(user).catch(() => null) : Promise.resolve(null),
  ])
  const activity = activityInput ? buildActivity({ today, ...activityInput }) : null

  // Вехи: свои санитарные дни (рядом с ПДР) и ближайшая будущая экскурсия, если есть
  const events: WeekPathEvent[] = []
  for (const p of washing?.periods ?? []) events.push({ kind: 'washing', day: p.startsAt })
  const excursion = requests
    .filter((r) => r.slotAt && !r.isPast && r.status !== 'rejected')
    .sort((a, b) => a.slotAt!.localeCompare(b.slotAt!))[0]
  if (excursion?.slotAt) events.push({ kind: 'excursion', day: excursion.slotAt.slice(0, 10) })

  const day = isCurrent ? progress.day : undefined
  const egg = getEggProgress({
    phase,
    week,
    day,
    isPastDue: isCurrent && progress.isPastDue,
    isOver: isCurrent && progress.isOver,
  })
  const share =
    isCurrent && (progress.isPastDue || progress.isOver)
      ? 1
      : elapsedFromWeekDay(week, day, limits.max) / 280
  const { milestones, spoken } = postpartum
    ? postpartumMilestones(share)
    : pregnancyMilestones(dueDay, events, share)
  const ahead = spoken
    .filter((m) => m.at > share + 1e-6)
    .map((m) => m.text)
  const pathLabel = `${postpartum ? 'После родов' : 'Путь до ПДР'}: ${week} неделя из 40.${
    ahead.length ? ` Впереди: ${ahead.join(', ')}.` : ''
  }`

  const daysToDue = dueDay && isCurrent && !progress.isPastDue ? daysBetween(today, dueDay) : null
  const caption = eggCaption(egg.stage)
  const subline = postpartum
    ? day
      ? `после родов, ${day} день`
      : 'после родов'
    : day
      ? `${day} день`
      : 'из 40'

  return (
    <div className="flex flex-col gap-8 pt-4 lg:pt-0">
      {/* Главный блок: один сливовый на экран, органический край снизу */}
      <section
        aria-labelledby="week-title"
        className="flex flex-col gap-2 rounded-xl bg-inverse px-5 pt-6 pb-3 text-on-inverse [&_:focus-visible]:outline-on-inverse-accent lg:px-10 lg:pt-9 lg:pb-5"
      >
        <div className="flex flex-col gap-1 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          <h1 id="week-title" className="flex items-end gap-3">
            <span className="sr-only">Моя неделя: </span>
            <span
              className={cn(
                'font-display text-[4.5rem] leading-[0.9] font-semibold tracking-[-0.04em] lg:text-[6rem]',
                postpartum ? 'text-on-inverse-secondary' : 'text-path-on-plum',
              )}
            >
              <CountUp key={`n-${week}`} value={week} />
            </span>
            <span className="flex flex-col pb-1">
              <span className="font-display text-title-sm font-medium">неделя</span>
              <span className="text-body-sm text-on-inverse-muted">{subline}</span>
            </span>
          </h1>
          {daysToDue !== null && daysToDue > 0 ? (
            <p className="text-body-sm text-on-inverse-muted lg:pb-2 lg:text-right">
              До ПДР{' '}
              <span className="font-semibold text-on-inverse tabular-nums">
                {daysToDue} {plural(daysToDue, ['день', 'дня', 'дней'])}
              </span>
            </p>
          ) : caption && isCurrent ? (
            <p className="text-body-sm text-on-inverse-muted lg:pb-2">{caption}</p>
          ) : null}
        </div>

        <Path
          key={`p-${phase}-${week}`}
          tone="plum"
          stage={postpartum ? 'postpartum' : 'pregnancy'}
          shape={postpartum ? 'arc' : 'wave'}
          progress={share}
          label={pathLabel}
          milestones={milestones}
          marker={<EggFigure stage={egg.stage} growth={egg.growth} className="h-12 w-auto" />}
          className="mt-2 lg:mt-0"
        />

        <nav aria-label="Соседние недели" className="-mx-3 flex items-center justify-between">
          {week > limits.min ? (
            <Link
              href={`/kabinet/nedelya?w=${week - 1}`}
              className={navPill}
              aria-label={`Неделя ${week - 1}`}
            >
              <ChevronLeft aria-hidden="true" className="size-5" />
              {week - 1}
            </Link>
          ) : (
            <span />
          )}
          {!isCurrent ? (
            <Link href="/kabinet/nedelya" className={cn(navPill, 'bg-on-inverse/10')}>
              К текущей, {current}
            </Link>
          ) : null}
          {week < limits.max ? (
            <Link
              href={`/kabinet/nedelya?w=${week + 1}`}
              className={navPill}
              aria-label={`Неделя ${week + 1}`}
            >
              {week + 1}
              <ChevronRight aria-hidden="true" className="size-5" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </section>

      <div className="flex flex-col gap-8">
        {content ? (
          <article className="flex flex-col gap-3 px-1">
            <SectionTitle as="h2" size="lg">
              {content.title}
            </SectionTitle>
            <div className="flex max-w-[60ch] flex-col gap-3">
              {content.paragraphs.map((p, i) => (
                <p key={i} className="text-body text-ink">
                  {p}
                </p>
              ))}
            </div>
            <p className="text-caption text-ink-muted">
              {content.reviewedAt
                ? `Проверено врачом ${formatDayNumeric(content.reviewedAt)}${content.reviewedBy ? `, ${content.reviewedBy}` : ''}`
                : 'Текст ждёт проверки врачом.'}
            </p>
          </article>
        ) : (
          <EmptyState
            title="Текст этой недели готовится"
            description="Загляните позже — мы добавим его после проверки врачом."
          />
        )}

        <div className="flex flex-col gap-8">
          {content?.checklist.length ? (
            <WeekTasks
              key={`${phase}-${week}`}
              phase={phase}
              week={week}
              items={content.checklist}
            />
          ) : null}

          {/* Перенесено с главной: отметки дел и записи дневника за две недели, без оценок */}
          {activity ? <ActivityPanel activity={activity} frame="card" /> : null}

          <ListGroup title="К следующему приёму">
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
              description="Личный архив, по желанию"
            />
          </ListGroup>
        </div>
      </div>
    </div>
  )
}
