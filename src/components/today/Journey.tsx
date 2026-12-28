import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { useId, type ReactNode } from 'react'

import { formatDayLong } from '@/data/dates'
import type { HomeExtras } from '@/data/homeStats'
import { plural } from '@/data/labels'
import type { TodayView } from '@/data/today'
import { eggCaption, getEggProgress } from '@/lib/eggProgress'
import { postpartumPathMarks, pregnancyPathMarks } from '@/lib/homeCharts'

import { EggFigure } from '../egg/EggFigure'
import type { TodayActions } from '../screens/TodayScreen'
import { BentoPanel } from '../ui/Bento'
import { Card } from '../ui/Card'
import { CountUp } from '../ui/CountUp'
import { cn } from '../ui/cn'
import { Path } from '../ui/Path'
import { SectionTitle } from '../ui/SectionTitle'
import { PastDuePrompt } from './PastDuePrompt'
import { PlumWaves } from './PlumWaves'

/** Главная кнопка на сливе: светлая лаванда, текст сливой (8.4:1). Одна на блок. */
export const plumAction =
  'inline-flex min-h-tap-lg items-center justify-center gap-2 rounded-pill bg-on-inverse-accent px-6 text-body font-semibold text-inverse transition-colors duration-200 ease-calm hover:bg-on-inverse-accent/90 [&_svg]:size-5'

/** Вторичная кнопка на сливе: контур без заливки — когда главное действие экрана в другом блоке. */
const plumActionSecondary =
  'inline-flex min-h-tap-lg items-center justify-center gap-2 rounded-pill border border-on-inverse/25 bg-transparent px-6 text-body font-semibold text-on-inverse transition-colors duration-200 ease-calm hover:bg-on-inverse/10 [&_svg]:size-5'

/** Пример пути для гостя и для вошедшей без даты: яичко на 20-й неделе (иллюстрация, не её срок). */
const SAMPLE_PROGRESS = 20 / 40

/** Сливовый блок: на мобильной — Card inverse, на ПК — feature-блок бенто. */
function PlumFrame({
  frame,
  labelledBy,
  children,
  className,
}: {
  frame: 'card' | 'bento'
  labelledBy?: string
  children: ReactNode
  className?: string
}) {
  if (frame === 'bento') {
    return (
      <BentoPanel
        size="feature"
        tone="dark"
        labelledBy={labelledBy}
        className={cn('isolate gap-5 overflow-hidden', className)}
      >
        <PlumWaves />
        {children}
      </BentoPanel>
    )
  }
  return (
    <Card
      as="section"
      tone="inverse"
      padding="lg"
      aria-labelledby={labelledBy}
      className={cn('relative isolate flex flex-col gap-5 overflow-hidden rounded-xl', className)}
    >
      <PlumWaves />
      {children}
    </Card>
  )
}

function SampleEgg() {
  return <EggFigure stage="whole" className="h-11 w-auto" />
}

/**
 * Гостю: «тропинка» как иллюстрация пути и приглашение указать дату (art-direction-v4, «Главный элемент»).
 * Яичко стоит в примерной точке; подпись для диктора говорит, что это пример.
 */
export function GuestJourney({
  frame,
  className,
  action = 'primary',
}: {
  frame: 'card' | 'bento'
  /** Место в сетке бенто: на гостевой ПК-главной блок занимает колонку рядом с подбором и разделами. */
  className?: string
  /**
   * Вид кнопки «Указать дату»: primary — залитая (ПК), secondary — контурная, чтобы не спорить
   * с «Подобрать роддом» на мобильной гостевой главной.
   */
  action?: 'primary' | 'secondary'
}) {
  const titleId = useId()
  return (
    <PlumFrame frame={frame} labelledBy={titleId} className={className}>
      <SectionTitle id={titleId} tone="onInverse" size={frame === 'bento' ? 'lg' : 'md'}>
        Ваш путь по неделям
      </SectionTitle>
      <p className="max-w-[44ch] text-body text-on-inverse-muted">
        Укажите дату, и яичко встанет на вашу неделю. Покажем дела на сегодня и предупредим, если
        ваш роддом закроется на санитарные дни.
      </p>
      <Path
        tone="plum"
        progress={SAMPLE_PROGRESS}
        label="Пример пути: 40 недель до ПДР, отметки на 13 и 27 неделе. Яичко показывает, где вы сейчас."
        milestones={pregnancyPathMarks({ progress: SAMPLE_PROGRESS })}
        marker={<SampleEgg />}
        aspect={frame === 'bento' ? 2.6 : 3.2}
        // На lg блок во всю ширину — тропинку не растягиваем: линия и яичко остаются в масштабе
        className={frame === 'bento' ? 'mt-auto w-full max-w-[36rem]' : undefined}
      />
      <div className="flex flex-col gap-2">
        <Link
          href="/login?next=/"
          className={cn(action === 'primary' ? plumAction : plumActionSecondary, 'self-start')}
        >
          Указать дату
        </Link>
        <p className="text-caption text-on-inverse-muted">Вход по email или через VK ID</p>
      </div>
    </PlumFrame>
  )
}

/** «Путь до ПДР: 25 неделя из 40, 3-й день. Впереди: санитарные дни, ПДР.» */
function pathLabel(view: TodayView, ahead: string[]): string {
  const postpartum = view.phase === 'postpartum'
  const base = postpartum
    ? `Первые 40 недель после родов: ${view.week} неделя, ${view.day}-й день.`
    : `Путь до ПДР: ${view.week} неделя из 40, ${view.day}-й день.`
  return ahead.length ? `${base} Впереди: ${ahead.join(', ')}.` : base
}

/**
 * Главный блок «Сегодня» (art-direction-v4): номер недели (досчитывает), «тропинка» с яичком или
 * птенчиком в текущей точке и вехами — триместры, санитарные дни своего роддома, экскурсия, ПДР; под ней
 * ПДР, сколько осталось и триместр словами. Без даты или согласия — пример пути и одна кнопка.
 * Тихий режим сюда не попадает (у него свой экран).
 */
export function TodayJourney({
  view,
  extras,
  frame,
  snoozed,
  actions,
  greeting,
}: {
  view: TodayView
  extras: HomeExtras
  frame: 'card' | 'bento'
  snoozed: boolean
  actions?: TodayActions
  /** Приветствие внутри блока (ПК: это h1 страницы). На мобильной оно в шапке над блоком. */
  greeting?: ReactNode
}) {
  const titleId = useId()
  const postpartum = view.phase === 'postpartum'
  const showWeek = view.hasDate && !view.needsHealthConsent
  const askBirth = showWeek && !postpartum && view.isPastDue && !snoozed
  const bento = frame === 'bento'

  if (!showWeek || askBirth) {
    const consent = view.hasDate && view.needsHealthConsent
    return (
      <PlumFrame frame={frame} labelledBy={greeting ? undefined : titleId}>
        {greeting}
        {askBirth ? (
          <>
            <h2 id={greeting ? undefined : titleId} className="sr-only">
              Ваш этап
            </h2>
            <PastDuePrompt snoozeAction={actions?.snoozePastDue} tone="inverse" />
          </>
        ) : (
          <>
            <SectionTitle id={greeting ? undefined : titleId} tone="onInverse" size="md">
              {consent ? 'Покажем вашу неделю' : 'Ваш путь по неделям'}
            </SectionTitle>
            <p className="max-w-[44ch] text-body text-on-inverse-muted">
              {consent
                ? 'Разрешите учитывать дату, и яичко встанет на вашу неделю.'
                : 'Укажите дату родов или дату рождения ребёнка: покажем вашу неделю и дела на сегодня.'}
            </p>
            <Path
              tone="plum"
              progress={SAMPLE_PROGRESS}
              label="Пример пути: 40 недель, отметки на 13 и 27 неделе."
              milestones={pregnancyPathMarks({ progress: SAMPLE_PROGRESS })}
              marker={<SampleEgg />}
              aspect={bento ? 2.6 : 3.2}
              className={bento ? 'mt-auto' : undefined}
            />
            <Link
              href={consent ? '/soglasiya?next=/' : '/kabinet/izmenit'}
              className={cn(plumAction, 'self-start')}
            >
              {consent ? 'Разрешить' : 'Указать дату'}
            </Link>
          </>
        )}
      </PlumFrame>
    )
  }

  const egg = getEggProgress({
    phase: view.phase,
    week: view.week,
    day: view.day,
    isPastDue: view.isPastDue,
  })
  const ownLane = extras.timeline?.lanes.find((l) => l.id === extras.ownMaternityId)
  const ownWash = ownLane ? (ownLane.washingToday ?? ownLane.nextWashing) : null
  const excursionDay = extras.nextRecord?.kind === 'excursion' ? extras.nextRecord.day : null
  const marks = postpartum
    ? postpartumPathMarks(egg.position)
    : pregnancyPathMarks({
        progress: egg.position,
        today: extras.today,
        dueDay: extras.due?.day,
        ownWash,
        excursionDay,
      })
  const ahead = marks
    .filter((m) => m.at > egg.position && !m.label.endsWith('нед'))
    .map((m) => m.label)
  const caption = eggCaption(egg.stage)
  const due = extras.due
  const countdown = due?.countdown

  return (
    <PlumFrame frame={frame} labelledBy={greeting ? undefined : titleId}>
      {greeting}
      <div className="flex items-end gap-4">
        <h2 id={greeting ? undefined : titleId} className="sr-only">
          {postpartum ? `${view.week} неделя после родов` : `${view.week} неделя`}
        </h2>
        <p
          aria-hidden="true"
          className={cn(
            'font-display text-[3.5rem] leading-[0.85] font-bold tracking-[-0.03em]',
            postpartum ? 'text-on-inverse-secondary' : 'text-on-inverse',
          )}
        >
          <CountUp value={view.week} />
        </p>
        <p aria-hidden="true" className="flex flex-col pb-0.5">
          <span className="text-body font-semibold text-on-inverse">
            {postpartum ? 'неделя после родов' : 'неделя'}
          </span>
          <span className="text-body-sm text-on-inverse-muted">
            {caption ?? `${view.day}-й день из 7`}
          </span>
        </p>
      </div>

      <Path
        tone="plum"
        stage={postpartum ? 'postpartum' : 'pregnancy'}
        progress={egg.position}
        label={pathLabel(view, ahead)}
        milestones={marks}
        marker={
          <span className="block origin-bottom" style={{ scale: egg.scale.toFixed(3) }}>
            <EggFigure stage={egg.stage} growth={egg.growth} className="h-12 w-auto" />
          </span>
        }
        aspect={bento ? 2.8 : 3.4}
        className={bento ? 'w-full max-w-[36rem]' : undefined}
      />

      {countdown && due ? (
        <dl className="flex flex-wrap gap-x-8 gap-y-3 border-t border-on-inverse/15 pt-4">
          <div className="flex flex-col gap-0.5">
            <dt className="text-caption text-on-inverse-muted">ПДР</dt>
            <dd className="text-body font-semibold text-on-inverse">
              {formatDayLong(due.day, due.day)}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-caption text-on-inverse-muted">
              {countdown.isPast ? 'Дата' : 'Осталось'}
            </dt>
            <dd className="text-body font-semibold text-on-inverse tabular-nums">
              {countdown.isPast ? (
                'прошла'
              ) : (
                <>
                  <CountUp value={countdown.daysLeft} />{' '}
                  {plural(countdown.daysLeft, ['день', 'дня', 'дней'])}
                </>
              )}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-caption text-on-inverse-muted">Триместр</dt>
            <dd className="text-body font-semibold text-on-inverse">{countdown.trimester}-й</dd>
          </div>
        </dl>
      ) : null}

      <Link href="/kabinet/nedelya" className={cn(plumAction, 'self-start', bento && 'mt-auto')}>
        Что важно на этой неделе
        <ChevronRight aria-hidden="true" />
      </Link>
    </PlumFrame>
  )
}
