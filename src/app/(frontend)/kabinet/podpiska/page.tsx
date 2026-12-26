import { ChevronLeft, Clock, ShieldCheck } from 'lucide-react'
import type { Metadata } from 'next'

import { ACCESS_PERKS, ACCESS_PRICE } from '@/components/specialists/accessPerks'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Curtain, HeroHeader } from '@/components/ui/HeroHeader'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { Notice } from '@/components/ui/Notice'
import { formatDayLong } from '@/data/dates'
import { getActiveAccessUntil } from '@/data/specialists'

import { requireUser } from '../guard'

export const metadata: Metadata = {
  title: 'Доступ и оплата — Мама рядом',
}

export const dynamic = 'force-dynamic'

/**
 * «Доступ и оплата» (/kabinet/podpiska; старый /kabinet/dostup редиректит сюда). Доступ до родов — заглушка до этапа 3 (оплата через ЮKassa). Платёжные данные здесь не собираем:
 * кнопка оплаты неактивна. Если доступ уже выдан (вручную или из теста), показываем срок.
 */
export default async function AccessPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await props.searchParams
  const { session, user } = await requireUser('/kabinet/podpiska')
  /** Пришли из пейволла карточки специалиста — назад к специалистам, иначе (меню) — в профиль. */
  const fromSpecialists = sp.from === 'specialisty'
  const back = fromSpecialists
    ? { href: '/specialisty', label: 'Специалисты' }
    : { href: '/kabinet', label: 'Профиль' }
  const until = await getActiveAccessUntil(user)
  const postpartum = session.stage === 'postpartum'
  const title = postpartum ? 'Доступ на 40 недель после родов' : 'Доступ до родов'

  return (
    <div className="flex flex-col">
      <HeroHeader>
        <nav aria-label="Назад" className="-ml-3 mb-2">
          <ButtonLink
            href={back.href}
            variant="ghost"
            className="text-on-hero hover:bg-on-hero/10"
            icon={<ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />}
          >
            {back.label}
          </ButtonLink>
        </nav>
        <div className="flex flex-col gap-1">
          <h1 className="text-title font-bold">{title}</h1>
          <p className="text-display font-semibold tabular-nums">{ACCESS_PRICE}</p>
          <p className="text-body-sm text-on-hero-muted">Один раз, без автосписаний.</p>
        </div>
      </HeroHeader>

      <Curtain>
        {until ? (
          <Notice tone="success" icon={<ShieldCheck strokeWidth={1.75} />} title="Доступ открыт">
            До {formatDayLong(until)}. Контакты специалистов уже видны в каталоге.
          </Notice>
        ) : session.quietMode ? (
          <Notice tone="info">
            Списания остановлены. Если доступ был оплачен, напишите нам — вернём деньги за оставшийся срок.
          </Notice>
        ) : (
          <Notice tone="info" icon={<Clock strokeWidth={1.75} />} title="Оплата появится скоро">
            Мы подключаем оплату через ЮKassa. Как только она заработает, здесь появится кнопка — данные карты
            вводятся на стороне ЮKassa, приложение их не видит.
          </Notice>
        )}

        <ListGroup title="Что входит">
          {ACCESS_PERKS.map((p) => (
            <ListRow key={p.label} icon={p.icon} label={p.label} description={p.description} />
          ))}
        </ListGroup>

        {!until ? (
          <Button type="button" size="lg" fullWidth disabled>
            Оплатить {ACCESS_PRICE} — скоро
          </Button>
        ) : (
          <ButtonLink href="/specialisty" size="lg" fullWidth>
            Перейти к специалистам
          </ButtonLink>
        )}
        <p className="px-1 text-center text-caption text-ink-muted">
          Всё, что помогает выбрать роддом и не пропустить опасность, остаётся бесплатным.
        </p>
      </Curtain>
    </div>
  )
}
