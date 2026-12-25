'use client'

import {
  BellRing,
  Building2,
  CalendarDays,
  CircleHelp,
  HeartHandshake,
  Luggage,
  MessageSquareText,
  Moon,
  Pencil,
  Share2,
} from 'lucide-react'

import { mockMaternities, type Session } from '../mock'
import { Button, ButtonLink } from '../ui/Button'
import { Avatar, Curtain, HeroHeader } from '../ui/HeroHeader'
import { IconButton } from '../ui/IconButton'
import { ListGroup, ListRow } from '../ui/ListGroup'
import { StatTile, StatTiles } from '../ui/StatTile'
import { Switch } from '../ui/Switch'

/**
 * Профиль по референсу заказчика: цветная шапка с аватаром, имя с карандашом, «Ваша неделя»,
 * 4 плитки с эмодзи, белая pill «Моя неделя», группы настроек и «Выйти».
 * Спецификация: docs/design/screens.md, 3.17.
 */
export function ProfileScreen({ session }: { session: Session }) {
  const postpartum = session.stage === 'postpartum'
  const name = session.name ?? 'Без имени'
  const weekLine = postpartum
    ? `${session.week}-я неделя после родов`
    : `${session.week} из 40`

  return (
    <div className="flex flex-col">
      <HeroHeader>
        <div className="flex flex-col items-center gap-2 pt-2 text-center">
          <Avatar initial={name.slice(0, 1)} />
          <div className="flex items-center gap-1 pl-11">
            <h1 className="text-title font-bold">{name}</h1>
            <IconButton variant="onHero" label="Изменить имя и этап" icon={<Pencil className="size-5" strokeWidth={1.75} />} />
          </div>
          <p className="text-body-sm text-on-hero-muted in-[.quiet]:hidden">
            Ваша неделя: <span className="font-semibold text-on-hero tabular-nums">{weekLine}</span>
          </p>
        </div>

        <StatTiles label="Моя активность">
          <StatTile emoji="📓" value={12} label="записей" href="/kabinet/dnevnik" />
          <StatTile emoji="✅" value={18} label="заданий" />
          <StatTile emoji="🎫" value={1} label="запись" href="/kabinet/zapisi" />
          <StatTile emoji="💜" value={3} label="вопроса врачу" href="/kabinet/dnevnik?tab=doctor" />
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
      </HeroHeader>

      <Curtain>
        <ListGroup aria-label="Настройки">
          <ListRow
            icon={<BellRing strokeWidth={1.75} />}
            label="Уведомления"
            trailing={<Switch label="Уведомления" defaultChecked />}
          />
          <ListRow href="/kabinet/tihiy-rezhim" icon={<Moon strokeWidth={1.75} />} label="Тихий режим" value="Выкл" />
          <ListRow
            href="/roddoma"
            icon={<Building2 strokeWidth={1.75} />}
            label="Выбранный роддом"
            value={mockMaternities[0].shortName}
          />
        </ListGroup>

        <ListGroup aria-label="Полезное">
          {!postpartum ? <ListRow href="/sumka" icon={<Luggage strokeWidth={1.75} />} label="Сумка в роддом" /> : null}
          <ListRow href="/podderzhka" icon={<HeartHandshake strokeWidth={1.75} />} label="Куда обратиться" />
          <ListRow href="/faq" icon={<CircleHelp strokeWidth={1.75} />} label="Вопросы и ответы" />
        </ListGroup>

        <ListGroup aria-label="О приложении">
          <ListRow
            icon={<Share2 strokeWidth={1.75} />}
            label="Поделиться приложением"
            onClick={() => {
              if (typeof navigator !== 'undefined' && navigator.share) {
                void navigator.share({ title: 'Скоро встреча', url: window.location.origin }).catch(() => {})
              }
            }}
          />
          <ListRow href="/feedback" icon={<MessageSquareText strokeWidth={1.75} />} label="Обратная связь" />
        </ListGroup>

        <Button variant="secondary" size="lg" fullWidth className="border-0 bg-surface">
          Выйти
        </Button>
      </Curtain>
    </div>
  )
}
