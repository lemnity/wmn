import { ArrowRight, Droplets, MessageCircle, NotebookPen } from 'lucide-react'
import Link from 'next/link'

import { Kicker, Rule, SectionMark } from '../editorial/Kicker'
import { PullQuote } from '../editorial/PullQuote'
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
import { Checkbox } from '../ui/Checkbox'
import { ProgressWeek } from '../ui/ProgressWeek'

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
 * «Сегодня» — разворот журнала дня. Спецификация: docs/design/screens.md, 2.2 и 3.2.
 * Серверный компонент: чекбоксы и «Срочно» — клиентские острова.
 */
export function TodayScreen({ session, dateLabel = 'Суббота, 26 декабря' }: { session: Session; dateLabel?: string }) {
  const postpartum = session.stage === 'postpartum'
  const pastDue = !postpartum && (session.week ?? 0) >= 40
  const tip = postpartum ? mockPostpartumDailyTip : mockDailyTip
  const tasks = postpartum ? postpartumTasks : pregnancyTasks
  const myMaternity = mockMaternities[0]
  const washing = myMaternity.washingPeriods[0]

  return (
    <article className="flex flex-col">
      {/* Шапка разворота */}
      <header className="flex flex-col pt-2">
        <div className="flex items-center justify-between">
          <Kicker>{dateLabel.split(',')[0]}</Kicker>
          <Kicker>{dateLabel.split(', ')[1]}</Kicker>
        </div>
        <Rule strong className="mt-2" />
        <h1 className="mt-6 font-display text-[2rem] leading-[1.1] font-semibold tracking-[-0.015em]">
          Добрый день, <span className="italic font-medium">{session.name}</span>
        </h1>
      </header>

      {/* Бережный вопрос после ПДР */}
      {pastDue ? (
        <section aria-labelledby="born-q" className="mt-8 flex flex-col gap-4 border-y border-ink/15 py-6">
          <h2 id="born-q" className="font-display text-[1.5rem] leading-[1.25] italic">
            Как вы? Если ребёнок уже родился, переключим приложение на первые недели после родов.
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <ButtonLink href="/kabinet/etap" size="lg">
              Да, родился
            </ButtonLink>
            <Button variant="secondary" size="lg">
              Пока нет
            </Button>
          </div>
          <Link href="/kabinet/tihiy-rezhim" className="inline-flex min-h-tap items-center self-start text-caption text-ink-muted underline decoration-1 underline-offset-4">
            Беременность прервалась
          </Link>
        </section>
      ) : (
        <Link href="/kabinet/nedelya" className="mt-8 block" aria-label="Открыть мою неделю">
          <ProgressWeek week={session.week ?? 1} day={session.day} stage={postpartum ? 'postpartum' : 'pregnancy'} />
        </Link>
      )}

      {/* После родов: чат кормящих — на первом плане */}
      {postpartum ? (
        <section aria-labelledby="bf-chat" className="-mx-gutter mt-10 bg-secondary-soft px-gutter py-6">
          <Kicker className="text-secondary">Рядом</Kicker>
          <h2 id="bf-chat" className="mt-2 font-display text-[1.5rem] leading-[1.2] font-semibold">
            {mockBreastfeedingChat.title}
          </h2>
          <p className="mt-1 text-body-sm text-ink-muted">{mockBreastfeedingChat.description}</p>
          <ButtonLink
            href={mockBreastfeedingChat.url}
            target="_blank"
            rel="noopener noreferrer"
            variant="secondary"
            className="mt-4"
            icon={<MessageCircle aria-hidden="true" className="size-5" strokeWidth={1.75} />}
          >
            Открыть чат
          </ButtonLink>
        </section>
      ) : null}

      {/* Мойка рядом с ПДР — без красного */}
      {!postpartum && !pastDue && washing ? (
        <aside aria-label="Мой роддом" className="mt-10 flex gap-4 border-l-2 border-wash-warning py-1 pl-4">
          <Droplets aria-hidden="true" className="mt-1 size-5 shrink-0 text-wash-warning" strokeWidth={1.75} />
          <div className="flex flex-col gap-1">
            <p className="font-display text-title-sm font-semibold">
              {formatRange(washing.startsAt, washing.endsAt)} — мойка в вашем роддоме
            </p>
            <p className="text-body-sm text-ink-muted">Это близко к вашей дате. Посмотрите, какие роддома в эти дни принимают.</p>
            <Link href="/roddoma?free=1" className="inline-flex min-h-tap items-center gap-1.5 self-start text-body-sm font-medium text-accent underline decoration-accent/40 underline-offset-4">
              Показать роддома
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </aside>
      ) : null}

      {/* Подсказка дня — цитата */}
      <section aria-label="Подсказка дня" className="mt-12">
        <PullQuote source={tip.source}>{tip.text}</PullQuote>
      </section>

      {/* Дела — нумерованный список */}
      <section aria-labelledby="tasks" className="mt-12">
        <SectionMark number="01" id="tasks" title="Дела на сегодня" aside={<span className="text-caption text-ink-muted tabular-nums">0 из {tasks.length}</span>} />
        <ol className="mt-2 divide-y divide-ink/15">
          {tasks.map((task, i) => (
            <li key={task.id} className="grid grid-cols-[2rem_1fr] items-start gap-2 py-3">
              <span aria-hidden="true" className="pt-3 font-display text-body-sm italic text-ink-muted tabular-nums">
                {String(i + 1).padStart(2, '0')}
              </span>
              <Checkbox label={task.text} description={task.note} />
            </li>
          ))}
        </ol>
      </section>

      {/* Дневник */}
      <section aria-labelledby="diary" className="mt-12">
        <SectionMark number="02" id="diary" title="Дневник" />
        <Link
          href="/kabinet/dnevnik/new"
          className="group mt-4 flex min-h-tap-lg items-center gap-3 border-b border-ink/40 pb-3"
        >
          <NotebookPen aria-hidden="true" className="size-6 shrink-0 text-accent" strokeWidth={1.5} />
          <span className="flex-1 font-display text-title-sm text-ink-muted italic group-hover:text-ink">Как вы сегодня?</span>
          <ArrowRight aria-hidden="true" className="size-5 text-ink-muted transition-transform duration-200 ease-calm group-hover:translate-x-0.5" />
        </Link>
        <Link href="/kabinet/dnevnik?tab=doctor" className="mt-2 inline-flex min-h-tap items-center text-body-sm text-accent underline decoration-accent/40 underline-offset-4">
          Вопросы врачу: 3
        </Link>
      </section>

      <div className="mt-12">
        <UrgentButton size="block" />
      </div>
    </article>
  )
}
