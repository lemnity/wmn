import {
  BellRing,
  Building2,
  ChevronRight,
  FlaskConical,
  HeartHandshake,
  Luggage,
  MessageCircleQuestion,
  Moon,
  NotebookPen,
  SunMoon,
  Ticket,
  Trash2,
  UserRound,
  Wallet,
} from 'lucide-react'
import Link from 'next/link'

import { formatDayLong, formatDayRange } from '@/data/dates'
import { plural } from '@/data/labels'
import type { ProfileView } from '@/data/profile'
import { getEggProgress } from '@/lib/eggProgress'
import { QUIET_MODE_SUMMARY } from '@/lib/quiet'

import { mockMaternities, type Session } from '../mock'
import { EggFigure } from '../egg/EggFigure'
import { EmailForm } from '../profile/EmailForm'
import { LogoutButton } from '../profile/LogoutButton'
import { MaternitySync } from '../profile/MaternitySync'
import { ShareRow } from '../profile/ShareRow'
import { ThemeSwitch } from '../profile/ThemeSwitch'
import { Button } from '../ui/Button'
import { cn } from '../ui/cn'
import { Curtain, HeroHeader } from '../ui/HeroHeader'
import { ListGroup, ListRow } from '../ui/ListGroup'
import { Notice } from '../ui/Notice'

export type ProfileNotice = 'saved' | 'stage' | 'quiet-off' | null

type Props =
  | {
      view: ProfileView
      disableQuietAction?: () => Promise<void>
      updateEmailAction?: (prev: { error?: string }, formData: FormData) => Promise<{ error?: string }>
      notice?: ProfileNotice
      today?: string
    }
  /** Превью в /kit на моках. */
  | { session: Session }

function mockView(session: Session): ProfileView {
  const m = mockMaternities[0]
  return {
    name: session.name ?? 'Без имени',
    email: 'anna@example.local',
    city: 'Челябинск',
    stage: session.stage === 'postpartum' ? 'postpartum' : 'pregnant',
    dueDate: session.dueDate ?? null,
    birthDate: session.birthDate ?? null,
    week: session.week ?? null,
    progress: session.week
      ? {
          phase: session.stage === 'postpartum' ? 'postpartum' : 'pregnancy',
          week: session.week,
          day: 3,
          isPastDue: false,
          isOver: false,
        }
      : null,
    quietMode: session.status === 'quiet',
    maternity: { id: m.id, name: m.shortName, slug: m.slug },
    counts: { diary: 12, tasksDone: 18, records: 1, doctorQuestions: 3 },
  }
}

/** Справа в строке «Уведомления»: «В 09:00», «Вкл», «Выкл». В тихом режиме — всегда «Выкл». */
function notificationsValue(view: ProfileView): string {
  const n = view.notifications
  if (view.quietMode || !n) return 'Выкл'
  if (n.reminderAt) return `В ${n.reminderAt}`
  return n.push || n.email ? 'Вкл' : 'Выкл'
}

function stageLine(view: ProfileView, today?: string): string {
  if (view.stage === 'postpartum') {
    return view.birthDate ? `Уже родила, ${formatDayLong(view.birthDate, today)}` : 'Уже родила'
  }
  return view.dueDate
    ? `Жду малыша, ПДР ${formatDayLong(view.dueDate, today)}`
    : 'Жду малыша, дата не указана'
}

const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

/** «17 апр» или «17 апр 2027», если год не текущий — для короткой подписи «Обо мне». */
function formatDayShort(day: string, today?: string): string {
  const [y, m, d] = day.slice(0, 10).split('-').map(Number)
  const base = `${d} ${MONTHS_SHORT[m - 1]}`
  return today && String(y) === today.slice(0, 4) ? base : `${base} ${y}`
}

/**
 * Подпись строки «Имя, город, этап»: «Анна · Челябинск · ПДР 17 апр».
 * В тихом режиме — без сроков (только имя и город).
 */
function aboutLine(view: ProfileView, quiet: boolean, today?: string): string {
  const parts = [view.name.trim() || 'Имя не указано', view.city || 'Город не указан']
  if (!quiet) {
    if (view.stage === 'postpartum') {
      parts.push(view.birthDate ? `родила ${formatDayShort(view.birthDate, today)}` : 'после родов')
    } else {
      parts.push(view.dueDate ? `ПДР ${formatDayShort(view.dueDate, today)}` : 'ПДР не указан')
    }
  }
  return parts.join(' · ')
}

/**
 * Профиль (v5, аудит): шапка «кто я» (имя, этап, город и роддом, «Моя неделя», цифры активности),
 * служебные плашки, затем группы по смыслу: «Моё» — «Обо мне» — «Настройки» — «Доступ и оплата» —
 * «Помощь», «Выйти» и отдельно внизу «Удалить аккаунт и все данные».
 * Спецификация: docs/design/screens.md, 3.17. В тихом режиме — без недели, счётчиков, ПДР и сумки.
 */
export function ProfileScreen(props: Props) {
  const isMock = 'session' in props
  const view = isMock ? mockView(props.session) : props.view
  const notice = isMock ? null : (props.notice ?? null)
  const today = isMock ? '2026-12-26' : props.today
  const disableQuietAction = isMock ? undefined : props.disableQuietAction
  const updateEmailAction = isMock ? undefined : props.updateEmailAction
  // VK не отдал email — служебный адрес вида vk-<id>@vk.invalid, просим указать настоящий
  const needsEmail = view.email.endsWith('@vk.invalid')

  const postpartum = view.stage === 'postpartum'
  const quiet = view.quietMode
  const name = view.name.trim() || 'Без имени'
  const weekLine = view.week
    ? postpartum
      ? `${view.week}-я неделя после родов`
      : `${view.week} из 40`
    : null

  const egg = view.progress
    ? getEggProgress({
        phase: view.progress.phase,
        week: view.progress.week,
        day: view.progress.day,
        isPastDue: view.progress.isPastDue,
        isOver: view.progress.isOver,
      })
    : null

  // Санитарные дни своего роддома рядом с ПДР — только короткой подписью у «Мой роддом»;
  // полная плашка с альтернативами живёт на главной. Только беременность и не тихий режим.
  const washingHint =
    !quiet && !postpartum && view.washing?.periods.length
      ? `санитарные дни ${view.washing.periods.map((p) => formatDayRange(p.startsAt, p.endsAt)).join(', ')}`
      : undefined

  const stats = [
    { value: view.counts.diary, label: 'Дневник', href: '/kabinet/dnevnik', spoken: plural(view.counts.diary, ['запись', 'записи', 'записей']) + ' в дневнике' },
    { value: view.counts.tasksDone, label: 'Дела', href: '/kabinet/nedelya', spoken: plural(view.counts.tasksDone, ['дело сделано', 'дела сделано', 'дел сделано']) },
    { value: view.counts.records, label: 'Мои записи', href: '/kabinet/zapisi', spoken: plural(view.counts.records, ['запись', 'записи', 'записей']) + ' на экскурсии и события' },
    { value: view.counts.doctorQuestions, label: 'Вопросы врачу', href: '/kabinet/dnevnik?tab=doctor', spoken: plural(view.counts.doctorQuestions, ['вопрос', 'вопроса', 'вопросов']) + ' врачу' },
  ]

  return (
    <div className="flex flex-col">
      <HeroHeader className="pt-6 lg:pt-10">
        {/* Один выразительный блок: имя крупно Unbounded, кто я — простыми строками, без обложки и аватара.
            Изменить имя, город и этап — одна строка «Обо мне» ниже, без отдельного карандаша. */}
        <h1 className="min-w-0 font-display text-display font-semibold tracking-[-0.02em] text-balance break-words lg:text-display-lg">
          {name}
        </h1>
        <div className="mt-2 flex flex-col gap-0.5 text-body-sm text-on-hero-muted lg:text-ink-muted">
          {!quiet ? <p>{stageLine(view, today)}</p> : null}
          {view.city || view.maternity ? (
            <p>
              {view.city}
              {view.city && view.maternity ? ', ' : null}
              {view.maternity ? (
                <Link
                  href={`/roddoma/${view.maternity.slug}`}
                  className="font-medium text-on-hero underline decoration-on-hero/35 underline-offset-4 transition-colors duration-200 ease-calm hover:decoration-on-hero lg:text-accent lg:decoration-accent/35 lg:hover:decoration-accent"
                >
                  {view.maternity.name}
                </Link>
              ) : null}
            </p>
          ) : null}
        </div>

        {!quiet && view.progress && egg ? (
          <Link
            href="/kabinet/nedelya"
            className="group mt-6 flex min-h-tap-lg items-center gap-4 rounded-lg bg-inverse py-3 pr-3 pl-5 text-on-inverse transition-colors duration-200 ease-calm in-[.quiet]:hidden hover:bg-inverse/90 [&:focus-visible]:outline-offset-2"
          >
            <span
              className={cn(
                'font-display text-display leading-none font-semibold tabular-nums',
                view.progress.phase === 'postpartum' ? 'text-on-inverse-secondary' : 'text-path-on-plum',
              )}
            >
              {view.progress.week}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-body-sm font-semibold">
                {view.progress.phase === 'postpartum' ? 'неделя после родов' : `неделя, ${view.progress.day} день`}
              </span>
              <span className="text-caption text-on-inverse-muted">Открыть «Мою неделю»</span>
            </span>
            <EggFigure stage={egg.stage} growth={egg.growth} animate={false} className="h-11 w-auto shrink-0" />
            <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-on-inverse-muted" />
          </Link>
        ) : !quiet && weekLine ? (
          <p className="mt-3 text-body-sm text-on-hero-muted in-[.quiet]:hidden">
            Ваша неделя: <span className="font-semibold text-on-hero tabular-nums">{weekLine}</span>
          </p>
        ) : null}

        {!quiet ? (
          <nav aria-label="Моя активность" className="mt-6 in-[.quiet]:hidden">
            <ul className="-ml-3 grid grid-cols-4">
              {stats.map((s) => (
                <li key={s.label} className="min-w-0 not-first:border-l not-first:border-on-hero/15 lg:not-first:border-line">
                  <Link
                    href={s.href}
                    aria-label={`${s.value} ${s.spoken}`}
                    className="flex min-h-tap-lg flex-col gap-1 rounded-md px-3 py-1 transition-colors duration-200 ease-calm hover:bg-on-hero/10 lg:hover:bg-accent-soft"
                  >
                    <span aria-hidden="true" className="font-display text-title font-semibold tabular-nums">
                      {s.value}
                    </span>
                    <span aria-hidden="true" className="text-caption leading-tight text-on-hero-muted lg:text-ink-muted">
                      {s.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </HeroHeader>

      <Curtain>
        {notice === 'saved' ? (
          <Notice tone="success" live>
            Сохранено.
          </Notice>
        ) : notice === 'stage' ? (
          <Notice tone="success" live>
            Готово. Теперь приложение показывает первые недели после родов.
          </Notice>
        ) : notice === 'quiet-off' ? (
          <Notice tone="info" live>
            Тихий режим выключен.
          </Notice>
        ) : null}

        {needsEmail && updateEmailAction ? <EmailForm action={updateEmailAction} /> : null}

        <ListGroup title="Моё">
          <ListRow href="/kabinet/dnevnik" icon={<NotebookPen strokeWidth={1.75} />} label="Дневник" />
          <ListRow
            href="/kabinet/dnevnik?tab=doctor"
            icon={<MessageCircleQuestion strokeWidth={1.75} />}
            label="Вопросы врачу"
          />
          <ListRow href="/kabinet/zapisi" icon={<Ticket strokeWidth={1.75} />} label="Мои записи" />
          {/* По желанию женщины, доступно и в тихом режиме: мы не просим загружать анализы (rules.md 2.1). */}
          <ListRow href="/kabinet/analizy" icon={<FlaskConical strokeWidth={1.75} />} label="Мои анализы" />
          {!postpartum && !quiet ? (
            <ListRow href="/sumka" icon={<Luggage strokeWidth={1.75} />} label="Сумка в роддом" />
          ) : null}
        </ListGroup>

        <ListGroup
          title="Обо мне"
          footer={
            <>
              {needsEmail ? 'Email не указан.' : `Email для входа: ${view.email}.`}{' '}
              {/* В тихом режиме этапа в подписи нет — и про недели не пишем */}
              {quiet ? 'Эти данные видите только вы.' : 'Этап и даты нужны, чтобы считать вашу неделю. Их видите только вы.'}
            </>
          }
        >
          <ListRow
            href="/kabinet/izmenit"
            icon={<UserRound strokeWidth={1.75} />}
            label={quiet ? 'Имя и город' : 'Имя, город, этап'}
            description={aboutLine(view, quiet, today)}
          />
          <ListRow
            href="/kabinet/roddom"
            icon={<Building2 strokeWidth={1.75} />}
            label="Мой роддом"
            description={[view.maternity?.name ?? 'Не выбран', washingHint].filter(Boolean).join(' · ')}
          />
        </ListGroup>

        <ListGroup title="Настройки" footer={quiet ? QUIET_MODE_SUMMARY : undefined}>
          <ListRow
            href="/kabinet/uvedomleniya"
            icon={<BellRing strokeWidth={1.75} />}
            label="Уведомления"
            value={notificationsValue(view)}
          />
          {/* Тема: светлая по умолчанию, вручную — cookie mr-theme (src/lib/theme.ts), применяется сразу */}
          <li className="relative flex flex-col gap-3 px-4 py-3 before:absolute before:top-0 before:right-0 before:left-14 before:h-px before:bg-line">
            <div className="flex items-center gap-4">
              <SunMoon aria-hidden="true" className="size-[22px] shrink-0 text-accent" strokeWidth={1.75} />
              <span className="flex flex-col">
                <span className="text-body-sm font-medium text-ink">Тема</span>
                <span className="text-caption text-ink-muted">«Системная» — как в телефоне. Тёмная бережёт глаза ночью</span>
              </span>
            </div>
            <ThemeSwitch />
          </li>
          {/* Тихий режим — последней строкой. Включён: выключить можно прямо здесь, одним нажатием. */}
          {quiet ? (
            <li className="relative flex flex-col gap-3 px-4 py-3 before:absolute before:top-0 before:right-0 before:left-14 before:h-px before:bg-line">
              <div className="flex items-center gap-4">
                <Moon aria-hidden="true" className="size-[22px] shrink-0 text-accent" strokeWidth={1.75} />
                <span className="text-body-sm font-medium text-ink">Тихий режим включён</span>
              </div>
              <form action={disableQuietAction}>
                <Button type="submit" variant="secondary" fullWidth>
                  Выключить тихий режим
                </Button>
              </form>
            </li>
          ) : (
            <ListRow
              href="/kabinet/tihiy-rezhim"
              icon={<Moon strokeWidth={1.75} />}
              label="Тихий режим"
              description="Скроем сроки, задания и уведомления"
              value="Выкл"
            />
          )}
        </ListGroup>

        <ListGroup aria-label="Доступ и оплата">
          <ListRow href="/kabinet/podpiska" icon={<Wallet strokeWidth={1.75} />} label="Доступ и оплата" />
        </ListGroup>

        <ListGroup title="Помощь">
          <ListRow href="/podderzhka" icon={<HeartHandshake strokeWidth={1.75} />} label="Куда обратиться" />
          <ShareRow />
        </ListGroup>

        <LogoutButton />

        {/* Необратимое действие — отдельной группой с заметным отступом от «Выйти», без красной заливки. */}
        <ListGroup aria-label="Удаление аккаунта" className="mt-6">
          <ListRow
            href="/kabinet/udalit"
            icon={<Trash2 strokeWidth={1.75} />}
            iconTone="muted"
            label="Удалить аккаунт и все данные"
          />
        </ListGroup>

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
