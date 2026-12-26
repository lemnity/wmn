import {
  BellRing,
  Building2,
  CalendarCheck,
  CalendarDays,
  CalendarHeart,
  FlaskConical,
  HeartHandshake,
  ListChecks,
  Luggage,
  Mail,
  MapPin,
  MessageCircleQuestionMark,
  Moon,
  NotebookPen,
  Pencil,
  Trash2,
  UserRound,
} from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { formatDayLong } from '@/data/dates'
import type { ProfileView } from '@/data/profile'

import { mockMaternities, type Session } from '../mock'
import { EmailForm } from '../profile/EmailForm'
import { LogoutButton } from '../profile/LogoutButton'
import { EggProgress } from '../egg/EggProgress'
import { MaternitySync } from '../profile/MaternitySync'
import { ShareRow } from '../profile/ShareRow'
import { ThemeSwitch } from '../profile/ThemeSwitch'
import { Button, ButtonLink } from '../ui/Button'
import { Avatar, Curtain, HeroHeader } from '../ui/HeroHeader'
import { ListGroup, ListRow } from '../ui/ListGroup'
import { Notice } from '../ui/Notice'
import { StatTile, StatTiles } from '../ui/StatTile'
import { plural } from '@/data/labels'
import { WashingNotice } from '../today/WashingNotice'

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

/**
 * Профиль: шапка с аватаром (на ПК — белая карточка с лавандовой «обложкой»), имя с карандашом,
 * пометки «этап · город · роддом», «Яичко» срока, 4 плитки, белая pill «Моя неделя», группы настроек, «Выйти», «Удалить аккаунт».
 * Спецификация: docs/design/screens.md, 3.17. В тихом режиме — без недели, счётчиков и эмодзи.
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

  return (
    <div className="flex flex-col">
      <HeroHeader>
        {/* ПК: мягкая лавандовая «обложка» с кругами, аватар заходит на неё. На мобиле — бежевая шапка. */}
        <div
          aria-hidden="true"
          className="relative -mx-10 -mt-10 mb-[-3.25rem] hidden h-28 overflow-hidden rounded-t-xl bg-accent-soft lg:block"
        >
          <span className="absolute -top-10 -left-6 size-40 rounded-pill bg-accent-tint/70" />
          <span className="absolute top-6 left-1/3 size-10 rounded-pill bg-surface/60" />
          <span className="absolute -right-10 -bottom-16 size-48 rounded-pill bg-surface/55" />
          <span className="absolute top-4 right-1/4 size-6 rounded-pill bg-accent-tint" />
        </div>
        <div className="relative flex flex-col items-center gap-2 pt-2 text-center lg:pt-0">
          <Avatar initial={name.slice(0, 1).toLocaleUpperCase('ru')} />
          <div className="flex items-center gap-1 pl-11">
            <h1 className="text-title font-bold">{name}</h1>
            <Link
              href="/kabinet/izmenit"
              aria-label="Изменить имя и этап"
              title="Изменить имя и этап"
              className="inline-flex size-tap shrink-0 items-center justify-center rounded-pill text-on-hero transition-colors duration-200 ease-calm hover:bg-on-hero/15 lg:text-ink-muted lg:hover:bg-accent-soft lg:hover:text-accent"
            >
              <Pencil aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </Link>
          </div>
          {/* Кто я: этап, город, роддом — мягкие пометки */}
          <ul aria-label="Обо мне коротко" className="flex flex-wrap justify-center gap-1.5">
            {!quiet ? (
              <ProfileChip icon={<CalendarHeart strokeWidth={1.75} />}>
                {stageLine(view, today)}
              </ProfileChip>
            ) : null}
            {view.city ? (
              <ProfileChip icon={<MapPin strokeWidth={1.75} />}>{view.city}</ProfileChip>
            ) : null}
            {view.maternity ? (
              <ProfileChip icon={<Building2 strokeWidth={1.75} />} href={`/roddoma/${view.maternity.slug}`}>
                {view.maternity.name}
              </ProfileChip>
            ) : null}
          </ul>
        </div>

        {!quiet && view.progress ? (
          <Link
            href="/kabinet/nedelya"
            aria-label="Открыть мою неделю"
            className="mt-5 block rounded-md in-[.quiet]:hidden lg:rounded-lg lg:bg-canvas lg:px-5 lg:pt-4 lg:pb-3 lg:transition-colors lg:duration-200 lg:hover:bg-accent-soft"
          >
            <EggProgress
              size="compact"
              phase={view.progress.phase}
              week={view.progress.week}
              day={view.progress.day}
              isPastDue={view.progress.isPastDue}
              isOver={view.progress.isOver}
            />
          </Link>
        ) : !quiet && weekLine ? (
          <p className="mt-2 text-center text-body-sm text-on-hero-muted in-[.quiet]:hidden">
            Ваша неделя: <span className="font-semibold text-on-hero tabular-nums">{weekLine}</span>
          </p>
        ) : null}

        {!quiet ? (
          <>
            <StatTiles label="Моя активность">
              <StatTile
                icon={NotebookPen}
                value={view.counts.diary}
                label="дневник"
                title="Дневник"
                unit={plural(view.counts.diary, ['запись', 'записи', 'записей'])}
                href="/kabinet/dnevnik"
              />
              <StatTile
                icon={ListChecks}
                iconTone="secondary"
                value={view.counts.tasksDone}
                label="задания"
                title="Задания"
                unit="сделано"
                href="/"
              />
              <StatTile
                icon={CalendarCheck}
                iconTone="secondary"
                value={view.counts.records}
                label="записи"
                title="Мои записи"
                unit={plural(view.counts.records, ['запись', 'записи', 'записей'])}
                href="/kabinet/zapisi"
              />
              <StatTile
                icon={MessageCircleQuestionMark}
                value={view.counts.doctorQuestions}
                label="врачу"
                title="Вопросы врачу"
                unit={plural(view.counts.doctorQuestions, ['вопрос', 'вопроса', 'вопросов'])}
                href="/kabinet/dnevnik?tab=doctor"
              />
            </StatTiles>

            <ButtonLink
              href="/kabinet/nedelya"
              variant="inverse"
              size="lg"
              fullWidth
              className="mt-6 in-[.quiet]:hidden"
              icon={<CalendarDays aria-hidden="true" className="size-5" strokeWidth={2} />}
            >
              Моя неделя
            </ButtonLink>
          </>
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

        {/* «Мой роддом закроется на мойку»: только беременность и не тихий режим (data/profile). */}
        {!quiet && !postpartum && view.washing ? <WashingNotice washing={view.washing} /> : null}

        {quiet ? (
          <ListGroup
            title="Тихий режим"
            footer="Календарь, задания и уведомления остановлены. Дневник и поддержка остаются."
          >
            <li className="p-4">
              <form action={disableQuietAction}>
                <Button type="submit" variant="secondary" fullWidth>
                  Выключить тихий режим
                </Button>
              </form>
            </li>
          </ListGroup>
        ) : null}

        <ListGroup aria-label="Настройки">
          <ListRow
            href="/kabinet/uvedomleniya"
            icon={<BellRing strokeWidth={1.75} />}
            label="Уведомления"
            value={notificationsValue(view)}
          />
          {!quiet ? (
            <ListRow
              href="/kabinet/tihiy-rezhim"
              icon={<Moon strokeWidth={1.75} />}
              label="Тихий режим"
              value="Выкл"
            />
          ) : null}
          <ListRow
            href="/kabinet/roddom"
            icon={<Building2 strokeWidth={1.75} />}
            label="Выбранный роддом"
            value={view.maternity?.name ?? 'Не выбран'}
          />
        </ListGroup>

        {/* Оформление: по системе или вручную (cookie mr-theme, src/lib/theme.ts) */}
        <section aria-labelledby="theme-title" className="flex flex-col gap-2">
          <h2 id="theme-title" className="px-4 text-body-sm font-semibold text-ink">
            Оформление
          </h2>
          <div className="flex flex-col gap-2 rounded-lg bg-surface p-3 shadow-card">
            <ThemeSwitch />
            <p className="px-1 text-caption text-ink-muted">
              Тёмная тема бережёт глаза ночью. «Системная» — как настроено в телефоне.
            </p>
          </div>
        </section>

        <ListGroup
          title="Обо мне"
          footer="Этап и даты нужны, чтобы считать вашу неделю. Их видите только вы."
        >
          <ListRow
            href="/kabinet/izmenit"
            icon={<UserRound strokeWidth={1.75} />}
            label="Имя"
            value={view.name || 'Не указано'}
          />
          <ListRow icon={<Mail strokeWidth={1.75} />} label="Email" value={needsEmail ? 'Не указан' : view.email} />
          <ListRow
            href="/kabinet/izmenit"
            icon={<MapPin strokeWidth={1.75} />}
            label="Город"
            value={view.city || 'Не указан'}
          />
          {!quiet ? (
            <ListRow
              href="/kabinet/izmenit"
              icon={<CalendarHeart strokeWidth={1.75} />}
              label="Этап"
              description={stageLine(view, today)}
              value="Изменить"
            />
          ) : null}
        </ListGroup>

        <ListGroup aria-label="Полезное">
          {!postpartum && !quiet ? (
            <ListRow href="/sumka" icon={<Luggage strokeWidth={1.75} />} label="Сумка в роддом" />
          ) : null}
          {/* По желанию женщины, доступно и в тихом режиме: мы не просим загружать анализы (rules.md 2.1). */}
          <ListRow
            href="/kabinet/analizy"
            icon={<FlaskConical strokeWidth={1.75} />}
            label="Мои анализы"
          />
          <ListRow
            href="/podderzhka"
            icon={<HeartHandshake strokeWidth={1.75} />}
            label="Куда обратиться"
          />
          <ShareRow />
        </ListGroup>

        <LogoutButton />

        <ButtonLink
          href="/kabinet/udalit"
          variant="ghost"
          fullWidth
          icon={<Trash2 aria-hidden="true" className="size-5" strokeWidth={1.75} />}
        >
          Удалить аккаунт и все данные
        </ButtonLink>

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

/** Мягкая пометка под именем: на бежевой шапке — полупрозрачная белая, на ПК — бежевая. */
function ProfileChip({
  icon,
  href,
  children,
}: {
  icon: ReactNode
  href?: string
  children: ReactNode
}) {
  const cls =
    'inline-flex max-w-full items-center gap-1.5 rounded-pill bg-surface/70 px-3 py-1 text-caption font-medium text-ink lg:bg-canvas [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-accent'
  return (
    <li className="max-w-full">
      {href ? (
        <Link
          href={href}
          className={`${cls} transition-colors duration-200 ease-calm hover:bg-accent-soft hover:text-accent-ink`}
        >
          {icon}
          <span className="truncate">{children}</span>
        </Link>
      ) : (
        <span className={cls}>
          {icon}
          <span className="truncate">{children}</span>
        </span>
      )}
    </li>
  )
}
