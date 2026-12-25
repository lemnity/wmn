import {
  BellRing,
  Building2,
  CalendarDays,
  CalendarHeart,
  FlaskConical,
  HeartHandshake,
  Luggage,
  Mail,
  MapPin,
  Moon,
  Pencil,
  Trash2,
  UserRound,
} from 'lucide-react'
import Link from 'next/link'

import { formatDayLong } from '@/data/dates'
import type { ProfileView } from '@/data/profile'

import { mockMaternities, type Session } from '../mock'
import { EmailForm } from '../profile/EmailForm'
import { LogoutButton } from '../profile/LogoutButton'
import { MaternitySync } from '../profile/MaternitySync'
import { ShareRow } from '../profile/ShareRow'
import { Button, ButtonLink } from '../ui/Button'
import { Avatar, Curtain, HeroHeader } from '../ui/HeroHeader'
import { ListGroup, ListRow } from '../ui/ListGroup'
import { Notice } from '../ui/Notice'
import { StatTile, StatTiles } from '../ui/StatTile'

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
    quietMode: session.status === 'quiet',
    maternity: { id: m.id, name: m.shortName, slug: m.slug },
    counts: { diary: 12, tasksDone: 18, records: 1, doctorQuestions: 3 },
  }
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
 * Профиль по референсу заказчика: цветная шапка с аватаром, имя с карандашом, «Ваша неделя»,
 * 4 плитки с эмодзи, белая pill «Моя неделя», группы настроек, «Выйти», «Удалить аккаунт».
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
        <div className="flex flex-col items-center gap-2 pt-2 text-center">
          <Avatar initial={name.slice(0, 1).toLocaleUpperCase('ru')} />
          <div className="flex items-center gap-1 pl-11">
            <h1 className="text-title font-bold">{name}</h1>
            <Link
              href="/kabinet/izmenit"
              aria-label="Изменить имя и этап"
              title="Изменить имя и этап"
              className="inline-flex size-tap shrink-0 items-center justify-center rounded-pill text-on-hero transition-colors duration-200 ease-calm hover:bg-on-hero/15"
            >
              <Pencil aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </Link>
          </div>
          {!quiet && weekLine ? (
            <p className="text-body-sm text-on-hero-muted in-[.quiet]:hidden">
              Ваша неделя:{' '}
              <span className="font-semibold text-on-hero tabular-nums">{weekLine}</span>
            </p>
          ) : null}
        </div>

        {!quiet ? (
          <>
            <StatTiles label="Моя активность">
              <StatTile
                emoji="📓"
                value={view.counts.diary}
                label="записей"
                href="/kabinet/dnevnik"
              />
              <StatTile emoji="✅" value={view.counts.tasksDone} label="заданий" href="/" />
              <StatTile
                emoji="🎫"
                value={view.counts.records}
                label="записи"
                href="/kabinet/zapisi"
              />
              <StatTile
                emoji="💜"
                value={view.counts.doctorQuestions}
                label="вопросов"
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
          <ListRow icon={<BellRing strokeWidth={1.75} />} label="Уведомления" value="Скоро" />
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
