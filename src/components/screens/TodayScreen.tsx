import { CalendarDays, Droplets, HeartHandshake, MessageCircle, NotebookPen, Sparkles } from 'lucide-react'
import Link from 'next/link'

import {
  formatRange,
  mockBreastfeedingChat,
  mockDailyTip,
  mockMaternities,
  mockPostpartumDailyTip,
  type Session,
} from '../mock'
import { UrgentButton } from '../shell/UrgentButton'
import { Button, ButtonLink } from '../ui/Button'
import { Card } from '../ui/Card'
import { Checkbox } from '../ui/Checkbox'
import { Avatar, Curtain, HeroHeader } from '../ui/HeroHeader'
import { ListGroup, ListRow } from '../ui/ListGroup'
import { Notice } from '../ui/Notice'
import { ProgressWeek } from '../ui/ProgressWeek'
import { StatTile, StatTiles } from '../ui/StatTile'

const pregnancyTasks = [
  { id: 't1', text: 'Запишите вопросы к следующему приёму', note: '5 минут' },
  { id: 't2', text: 'Посмотрите видеоэкскурсию по своему роддому', note: '8 минут' },
  { id: 't3', text: 'Положите в сумку документы', note: 'паспорт, полис, обменная карта' },
]

const postpartumTasks = [
  { id: 'p1', text: 'Запишитесь на осмотр к гинекологу', note: 'через 6–8 недель после родов' },
  { id: 'p2', text: 'Проверьте, какие выплаты положены', note: 'ссылка в разделе «Поддержка»' },
]

/**
 * «Сегодня»: цветная шапка с приветствием и неделей, плитки, подсказка дня, задания группой.
 * Спецификация: docs/design/screens.md, 3.2 и 4.2. Серверный компонент с клиентскими островами.
 */
export function TodayScreen({ session }: { session: Session }) {
  const postpartum = session.stage === 'postpartum'
  const pastDue = !postpartum && (session.week ?? 0) >= 40
  const tip = postpartum ? mockPostpartumDailyTip : mockDailyTip
  const tasks = postpartum ? postpartumTasks : pregnancyTasks
  const washing = mockMaternities[0].washingPeriods[0]
  const name = session.name ?? ''

  return (
    <div className="flex flex-col">
      <HeroHeader>
        <div className="flex flex-col items-center gap-2 pt-2 text-center">
          <Avatar initial={name.slice(0, 1) || '·'} size="md" />
          <h1 className="text-title font-bold">Добрый день, {name}</h1>
          {!pastDue ? <p className="text-body-sm text-on-hero-muted">Ваша неделя</p> : null}
        </div>

        {pastDue ? (
          <div className="mt-4 flex flex-col gap-3 rounded-md bg-on-hero/15 p-4">
            <p className="text-body font-semibold">
              Как вы? Если ребёнок уже родился, переключим приложение на первые недели после родов.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <ButtonLink href="/kabinet/etap" variant="inverse">
                Да, родился
              </ButtonLink>
              <Button variant="ghost" className="text-on-hero ring-1 ring-on-hero/60 hover:bg-on-hero/15">
                Пока нет
              </Button>
            </div>
            <Link
              href="/kabinet/tihiy-rezhim"
              className="inline-flex min-h-tap items-center self-start text-caption text-on-hero-muted underline underline-offset-4"
            >
              Беременность прервалась
            </Link>
          </div>
        ) : (
          <Link href="/kabinet/nedelya" aria-label="Открыть мою неделю" className="mt-3 block">
            <ProgressWeek
              tone="onHero"
              week={session.week ?? 1}
              day={session.day}
              stage={postpartum ? 'postpartum' : 'pregnancy'}
            />
          </Link>
        )}

        <StatTiles label="Разделы">
          <StatTile emoji="📓" value={12} label="дневник" href="/kabinet/dnevnik" />
          <StatTile emoji="✅" value={`0/${tasks.length}`} label="задания" href="#tasks" />
          {postpartum ? (
            <>
              <StatTile emoji="💬" value="чат" label="кормящих" href={mockBreastfeedingChat.url} />
              <StatTile emoji="🤍" value={4} label="поддержка" href="/podderzhka" />
            </>
          ) : (
            <>
              <StatTile emoji="🎫" value={1} label="записи" href="/kabinet/zapisi" />
              <StatTile emoji="🏢" value="мой" label="роддом" href={`/roddoma/${mockMaternities[0].slug}`} />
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
        {postpartum ? (
          <ListGroup title="Рядом">
            <ListRow
              href={mockBreastfeedingChat.url}
              external
              icon={<MessageCircle strokeWidth={1.75} />}
              label={mockBreastfeedingChat.title}
              description={mockBreastfeedingChat.description}
            />
            <ListRow href="/podderzhka" icon={<HeartHandshake strokeWidth={1.75} />} label="Психолог, сон, выплаты" />
          </ListGroup>
        ) : null}

        {!postpartum && !pastDue && washing ? (
          <Notice
            tone="warning"
            icon={<Droplets strokeWidth={1.75} />}
            title={`${formatRange(washing.startsAt, washing.endsAt)} — мойка в вашем роддоме`}
            action={
              <Link href="/roddoma?free=1" className="inline-flex min-h-tap items-center font-semibold underline underline-offset-4">
                Какие роддома принимают
              </Link>
            }
          >
            Это близко к вашей дате.
          </Notice>
        ) : null}

        <Card as="section" aria-labelledby="tip-title" className="flex flex-col gap-2">
          <h2 id="tip-title" className="flex items-center gap-2 text-body-sm font-semibold text-accent">
            <Sparkles aria-hidden="true" className="size-5" strokeWidth={1.75} />
            Подсказка дня
          </h2>
          <p className="text-body text-ink">{tip.text}</p>
          <p className="text-caption text-ink-muted">{tip.source}</p>
        </Card>

        <section id="tasks" aria-labelledby="tasks-title" className="flex flex-col gap-2 scroll-mt-20">
          <div className="flex items-baseline justify-between px-4">
            <h2 id="tasks-title" className="text-body-sm font-semibold">
              Задания на сегодня
            </h2>
            <span className="text-caption text-ink-muted tabular-nums">0 из {tasks.length}</span>
          </div>
          <ul className="overflow-hidden rounded-md bg-surface">
            {tasks.map((task) => (
              <li
                key={task.id}
                className="relative px-4 not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-14 not-first:before:h-px not-first:before:bg-line"
              >
                <Checkbox label={task.text} description={task.note} className="gap-4 py-3" />
              </li>
            ))}
          </ul>
        </section>

        <ListGroup title="Дневник">
          <ListRow href="/kabinet/dnevnik/new" icon={<NotebookPen strokeWidth={1.75} />} label="Как вы сегодня?" />
          <ListRow href="/kabinet/dnevnik?tab=doctor" label="Вопросы врачу" value="3" />
        </ListGroup>

        <UrgentButton size="block" />
      </Curtain>
    </div>
  )
}
