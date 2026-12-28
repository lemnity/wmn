import { Globe, LockKeyhole, MessageCircle, Phone } from 'lucide-react'

import type { SpecialistContactsView } from '@/data/specialists'
import type { ContactsGate } from '@/lib/specialists/access'
import { normalizeVk, normalizeWebsite, telHref } from '@/lib/specialists/contacts'

import { ButtonLink } from '../ui/Button'
import { Card } from '../ui/Card'
import { ListGroup, ListRow } from '../ui/ListGroup'
import { ACCESS_PERKS, ACCESS_PRICE } from './accessPerks'

type Props = {
  gate: ContactsGate
  contacts: SpecialistContactsView | null
  contactsPaid: boolean
  slug: string
}

function OpenContacts({ contacts }: { contacts: SpecialistContactsView | null }) {
  const tel = contacts?.phone ? telHref(contacts.phone) : null
  const vk = contacts?.vk ? normalizeVk(contacts.vk) : null
  const site = contacts?.website ? normalizeWebsite(contacts.website) : null
  const main = tel ?? vk ?? site

  if (!tel && !vk && !site) {
    return (
      <ListGroup title="Контакты">
        <ListRow
          label="Контакты уточняются"
          description="Редакция добавит их после звонка специалисту."
        />
      </ListGroup>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <ListGroup
        title="Контакты"
        footer="Договаривайтесь напрямую. Мы не берём комиссию и не участвуем в расчётах."
      >
        {tel && contacts?.phone ? (
          <ListRow
            href={tel}
            icon={<Phone strokeWidth={1.75} />}
            label="Позвонить"
            value={contacts.phone}
          />
        ) : null}
        {vk ? (
          <ListRow
            href={vk}
            external
            icon={<MessageCircle strokeWidth={1.75} />}
            label="Написать во ВКонтакте"
          />
        ) : null}
        {site ? (
          <ListRow
            href={site}
            external
            icon={<Globe strokeWidth={1.75} />}
            label="Сайт"
            value={new URL(site).hostname}
          />
        ) : null}
      </ListGroup>
      {main ? (
        <ButtonLink
          href={main}
          size="lg"
          fullWidth
          icon={<Phone aria-hidden="true" className="size-5" strokeWidth={2} />}
          {...(main === tel ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
        >
          Связаться
        </ButtonLink>
      ) : null}
    </div>
  )
}

/**
 * Контакты специалиста или пейволл. Что показывать, решил сервер (field access коллекции):
 * сюда приходят либо контакты, либо null и причина (не вошла / нет доступа).
 */
export function ContactsSection({ gate, contacts, contactsPaid, slug }: Props) {
  if (gate === 'open') return <OpenContacts contacts={contacts} />

  const loginHref = `/login?next=${encodeURIComponent(`/specialisty/${slug}`)}`

  if (!contactsPaid) {
    return (
      <Card className="flex flex-col gap-3" aria-labelledby="contacts-login">
        <p id="contacts-login" className="flex items-center gap-2 text-body font-semibold text-ink">
          <LockKeyhole aria-hidden="true" className="size-5 text-accent" strokeWidth={1.75} />
          Контакты видны после входа
        </p>
        <p className="text-body-sm text-ink-muted">Войдите по коду на email, это минута.</p>
        <ButtonLink href={loginHref} size="lg" fullWidth>
          Войти
        </ButtonLink>
      </Card>
    )
  }

  return (
    <section aria-labelledby="paywall-title" className="flex flex-col gap-4">
      <Card padding="lg" className="flex flex-col gap-2">
        <LockKeyhole aria-hidden="true" className="size-6 text-accent" strokeWidth={1.75} />
        <h2
          id="paywall-title"
          className="font-display text-title-sm font-semibold tracking-[-0.01em] text-balance text-ink"
        >
          Телефон и ссылки открываются с доступом до родов
        </h2>
        <p className="text-body-sm text-ink-muted">
          {ACCESS_PRICE} один раз и до конца беременности. Без автосписаний.
        </p>
      </Card>
      <ListGroup title="Что входит">
        {ACCESS_PERKS.map((p) => (
          <ListRow key={p.label} icon={p.icon} label={p.label} description={p.description} />
        ))}
      </ListGroup>
      {gate === 'login' ? (
        <div className="flex flex-col gap-2">
          <ButtonLink href={loginHref} size="lg" fullWidth>
            Войти и открыть доступ
          </ButtonLink>
          <p className="px-1 text-center text-caption text-ink-muted">
            Если доступ уже оплачен, просто войдите: контакты появятся здесь.
          </p>
        </div>
      ) : (
        <ButtonLink href="/kabinet/podpiska?from=specialisty" size="lg" fullWidth>
          Открыть доступ за {ACCESS_PRICE}
        </ButtonLink>
      )}
    </section>
  )
}
