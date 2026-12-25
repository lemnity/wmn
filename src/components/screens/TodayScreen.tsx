import { CalendarDays, HeartHandshake, NotebookPen, Sparkles } from 'lucide-react'
import Link from 'next/link'

import { formatDayNumeric } from '@/data/dates'
import type { TodayView } from '@/data/today'

import {
  mockBreastfeedingChat,
  mockDailyTip,
  mockMaternities,
  mockPostpartumDailyTip,
  type Session,
} from '../mock'
import { MaternitySync } from '../profile/MaternitySync'
import { UrgentButton } from '../shell/UrgentButton'
import { BreastfeedingChat } from '../today/BreastfeedingChat'
import { PastDuePrompt } from '../today/PastDuePrompt'
import { TaskList, type TaskItem } from '../today/TaskList'
import { WashingNotice } from '../today/WashingNotice'
import { ButtonLink } from '../ui/Button'
import { Card } from '../ui/Card'
import { Avatar, Curtain, HeroHeader } from '../ui/HeroHeader'
import { ListGroup, ListRow } from '../ui/ListGroup'
import { Notice } from '../ui/Notice'
import { ProgressWeek } from '../ui/ProgressWeek'
import { StatTile, StatTiles } from '../ui/StatTile'

export type TodayActions = {
  toggleTask: (taskId: number, done: boolean) => Promise<{ ok: boolean }>
  snoozePastDue: () => Promise<void>
}

type Props =
  | {
      view: TodayView
      actions?: TodayActions
      /** «Пока нет» нажато меньше 3 дней назад — вопрос о родах не показываем. */
      pastDueSnoozed?: boolean
      /** Только что перешла на этап после родов. */
      justSwitched?: boolean
      now?: Date
    }
  /** Превью в /kit на моках. */
  | { session: Session }

const KIND_NOTES: Partial<Record<TodayView['tasks'][number]['kind'], string>> = {
  read: 'Прочитать',
  diary: 'Записать в дневник',
  prepare: 'Подготовка',
  selfcare: 'Забота о себе',
}

function greeting(now: Date): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      hourCycle: 'h23',
      timeZone: 'Asia/Yekaterinburg',
    }).format(now),
  )
  if (hour >= 5 && hour < 12) return 'Доброе утро'
  if (hour >= 12 && hour < 18) return 'Добрый день'
  return 'Добрый вечер'
}

/** Моковый TodayView для превью экрана в /kit — чтобы витрина не зависела от БД. */
function mockView(session: Session): TodayView {
  const postpartum = session.stage === 'postpartum'
  const tip = postpartum ? mockPostpartumDailyTip : mockDailyTip
  const m = mockMaternities[0]
  return {
    name: session.name ?? '',
    phase: postpartum ? 'postpartum' : 'pregnancy',
    week: session.week ?? 1,
    day: session.day ?? 1,
    isPastDue: !postpartum && (session.week ?? 0) >= 40,
    needsHealthConsent: false,
    hasDate: true,
    tip: { id: 'tip', text: tip.text, source: tip.source },
    tasks: postpartum
      ? [
          { id: '1', text: 'Запишитесь на осмотр к гинекологу', kind: 'action', done: false },
          { id: '2', text: 'Проверьте, какие выплаты положены', kind: 'read', done: false },
        ]
      : [
          { id: '1', text: 'Запишите вопросы к следующему приёму', kind: 'diary', done: false },
          {
            id: '2',
            text: 'Посмотрите видеоэкскурсию по своему роддому',
            kind: 'read',
            done: false,
          },
          { id: '3', text: 'Положите в сумку документы', kind: 'prepare', done: false },
        ],
    washing: postpartum
      ? null
      : {
          maternity: { id: m.id, name: m.name, slug: m.slug },
          periods: m.washingPeriods.slice(0, 1),
          alternatives: mockMaternities
            .slice(1)
            .map((x) => ({ id: x.id, name: x.name, slug: x.slug })),
        },
    maternity: { id: m.id, name: m.name, slug: m.slug },
    counts: { diary: 12, doctorQuestions: 3, records: 1 },
    breastfeedingChatUrl: postpartum ? mockBreastfeedingChat.url : null,
  }
}

/**
 * «Сегодня»: цветная шапка с приветствием и неделей, плитки, подсказка дня, задания группой.
 * Спецификация: docs/design/screens.md, 3.2 и 4.2. Серверный компонент с клиентскими островами.
 * Тихий режим сюда не попадает: для него QuietHome (rules.md 1.6).
 */
export function TodayScreen(props: Props) {
  const isMock = 'session' in props
  const view = isMock ? mockView(props.session) : props.view
  const actions = isMock ? undefined : props.actions
  const snoozed = isMock ? false : Boolean(props.pastDueSnoozed)
  const justSwitched = isMock ? false : Boolean(props.justSwitched)
  const now = isMock ? new Date('2026-12-26T09:00:00Z') : (props.now ?? new Date())

  const postpartum = view.phase === 'postpartum'
  const showWeek = view.hasDate && !view.needsHealthConsent
  const askBirth = showWeek && !postpartum && view.isPastDue && !snoozed
  const tasks: TaskItem[] = view.tasks.map((t) => ({
    id: t.id,
    text: t.text,
    note: KIND_NOTES[t.kind],
    link: t.link,
    done: t.done,
  }))
  const doneCount = tasks.filter((t) => t.done).length
  const name = view.name.trim()

  return (
    <div className="flex flex-col">
      <HeroHeader>
        <div className="flex flex-col items-center gap-2 pt-2 text-center">
          <Avatar initial={name.slice(0, 1).toLocaleUpperCase('ru') || '·'} size="md" />
          <h1 className="text-title font-bold">
            {greeting(now)}
            {name ? `, ${name}` : ''}
          </h1>
          {showWeek && !askBirth ? (
            <p className="text-body-sm text-on-hero-muted">Ваша неделя</p>
          ) : null}
        </div>

        {!view.hasDate ? (
          <div className="mt-4 flex flex-col gap-3 rounded-md bg-on-hero/15 p-4 text-center">
            <p className="text-body">
              Укажите дату родов или дату рождения ребёнка — покажем вашу неделю и дела на сегодня.
            </p>
            <ButtonLink href="/kabinet/izmenit" variant="inverse">
              Указать дату
            </ButtonLink>
          </div>
        ) : view.needsHealthConsent ? (
          <div className="mt-4 flex flex-col gap-3 rounded-md bg-on-hero/15 p-4 text-center">
            <p className="text-body">Разрешите учитывать дату, чтобы показать вашу неделю.</p>
            <ButtonLink href="/soglasiya?next=/" variant="inverse">
              Разрешить
            </ButtonLink>
          </div>
        ) : askBirth ? (
          <PastDuePrompt snoozeAction={actions?.snoozePastDue} />
        ) : (
          <Link href="/kabinet/nedelya" aria-label="Открыть мою неделю" className="mt-3 block">
            <ProgressWeek tone="onHero" week={view.week} day={view.day} stage={view.phase} />
          </Link>
        )}

        <StatTiles label="Разделы">
          <StatTile emoji="📓" value={view.counts.diary} label="дневник" href="/kabinet/dnevnik" />
          <StatTile
            emoji="✅"
            value={tasks.length ? `${doneCount}/${tasks.length}` : '—'}
            label="задания"
            href={tasks.length ? '#tasks' : '/kabinet/nedelya'}
          />
          {postpartum ? (
            <>
              {view.breastfeedingChatUrl ? (
                <StatTile
                  emoji="💬"
                  value="чат"
                  label="кормящих"
                  href={view.breastfeedingChatUrl}
                />
              ) : (
                <StatTile
                  emoji="🎫"
                  value={view.counts.records}
                  label="записи"
                  href="/kabinet/zapisi"
                />
              )}
              <StatTile emoji="🤍" value="рядом" label="поддержка" href="/podderzhka" />
            </>
          ) : (
            <>
              <StatTile
                emoji="🎫"
                value={view.counts.records}
                label="записи"
                href="/kabinet/zapisi"
              />
              {view.maternity ? (
                <StatTile
                  emoji="🏢"
                  value="мой"
                  label="роддом"
                  href={`/roddoma/${view.maternity.slug}`}
                />
              ) : (
                <StatTile emoji="🏢" value="—" label="роддом" href="/kabinet/roddom" />
              )}
            </>
          )}
        </StatTiles>

        <ButtonLink
          href="/kabinet/nedelya"
          variant="inverse"
          size="lg"
          fullWidth
          className="mt-6"
          icon={<CalendarDays aria-hidden="true" className="size-5" strokeWidth={2} />}
        >
          Моя неделя
        </ButtonLink>
      </HeroHeader>

      <Curtain>
        {justSwitched ? (
          <Notice tone="success" live>
            Готово. Теперь приложение показывает первые недели после родов.
          </Notice>
        ) : null}

        {postpartum ? (
          <>
            {view.breastfeedingChatUrl ? (
              <BreastfeedingChat url={view.breastfeedingChatUrl} />
            ) : null}
            <ListGroup title="Рядом">
              <ListRow
                href="/podderzhka"
                icon={<HeartHandshake strokeWidth={1.75} />}
                label="Психолог, сон, выплаты"
                description="Куда обратиться, если тяжело или есть вопросы"
              />
            </ListGroup>
          </>
        ) : null}

        {!postpartum && view.washing ? <WashingNotice washing={view.washing} /> : null}

        {view.tip ? (
          <Card as="section" aria-labelledby="tip-title" className="flex flex-col gap-2">
            <h2
              id="tip-title"
              className="flex items-center gap-2 text-body-sm font-semibold text-accent"
            >
              <Sparkles aria-hidden="true" className="size-5" strokeWidth={1.75} />
              Подсказка дня
            </h2>
            <p className="text-body text-ink">{view.tip.text}</p>
            <p className="text-caption text-ink-muted">
              {view.tip.reviewedAt
                ? `Проверено врачом ${formatDayNumeric(view.tip.reviewedAt)}${view.tip.reviewedBy ? ` · ${view.tip.reviewedBy}` : ''}`
                : view.tip.source}
            </p>
          </Card>
        ) : null}

        {tasks.length ? <TaskList tasks={tasks} onToggle={actions?.toggleTask} /> : null}

        <ListGroup title="Дневник">
          <ListRow
            href="/kabinet/dnevnik/novaya"
            icon={<NotebookPen strokeWidth={1.75} />}
            label="Как вы сегодня?"
          />
          <ListRow
            href="/kabinet/dnevnik?tab=doctor"
            label="Вопросы врачу"
            value={view.counts.doctorQuestions ? String(view.counts.doctorQuestions) : undefined}
          />
        </ListGroup>

        <UrgentButton size="block" />
        {!isMock && view.maternity?.phone ? (
          <MaternitySync
            phone={view.maternity.phone}
            name={view.maternity.name}
            slug={view.maternity.slug}
          />
        ) : null}
      </Curtain>
    </div>
  )
}
