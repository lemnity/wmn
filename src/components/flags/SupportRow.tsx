import { Globe, Phone } from 'lucide-react'

import { SUPPORT_KIND_LABELS } from '@/data/labels'
import type { SupportContactView } from '@/data/types'

import { telHref } from '../shell/phone'
import { ListItem } from '../ui/ListItem'

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/**
 * Контакт поддержки строками списка кита (оборачивать в <List>).
 * Телефон и сайт — отдельные строки: каждая целиком одна тап-зона, без вложенных ссылок.
 */
export function SupportRow({ contact }: { contact: SupportContactView }) {
  const metaParts = [SUPPORT_KIND_LABELS[contact.kind], contact.hours].filter(Boolean)
  const meta = metaParts.length ? (
    <span className="flex flex-wrap gap-x-3">
      {metaParts.map((m) => (
        <span key={m}>{m}</span>
      ))}
    </span>
  ) : null
  const primaryHref = contact.phone ? telHref(contact.phone) : contact.url
  return (
    <>
      <ListItem
        href={primaryHref}
        leading={contact.phone ? <Phone strokeWidth={1.75} /> : <Globe strokeWidth={1.75} />}
        title={contact.name}
        description={
          <>
            {contact.description ? <span className="block">{contact.description}</span> : null}
            {contact.phone ? (
              <span className="block font-medium text-accent tabular-nums">{contact.phone}</span>
            ) : contact.url ? (
              <span className="block font-medium text-accent">{hostOf(contact.url)}</span>
            ) : null}
          </>
        }
        meta={meta || undefined}
      />
      {contact.phone && contact.url ? (
        <ListItem
          href={contact.url}
          leading={<Globe strokeWidth={1.75} />}
          title={`Сайт: ${hostOf(contact.url)}`}
          description={contact.name}
        />
      ) : null}
    </>
  )
}
