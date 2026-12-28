import { FileText, ShieldCheck } from 'lucide-react'
import type { Metadata } from 'next'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { ListGroup, ListRow } from '@/components/ui'
import { LEGAL_DOCS } from '@/data/legalDocs'

export const metadata: Metadata = {
  title: 'Документы — Мама рядом',
}

/** Список юридических документов (ссылка «Документы» в подвале). */
export default function DokumentyPage() {
  return (
    <div className="flex flex-col gap-6 lg:max-w-[40rem]">
      <ScreenTitle
        title="Документы"
        lead="Правила сервиса и то, как мы обращаемся с вашими данными."
      />
      <ListGroup aria-label="Документы">
        {LEGAL_DOCS.map((d) => (
          <ListRow
            key={d.slug}
            icon={<FileText strokeWidth={1.75} />}
            label={d.title}
            description={d.summary}
            href={`/dokumenty/${d.slug}`}
          />
        ))}
        <ListRow
          icon={<ShieldCheck strokeWidth={1.75} />}
          label="Согласия на обработку данных"
          description="Персональные данные и данные о здоровье"
          href="/soglasiya"
        />
      </ListGroup>
    </div>
  )
}
