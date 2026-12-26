import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { Card } from '@/components/ui'
import { getLegalDoc, LEGAL_DOCS } from '@/data/legalDocs'

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return LEGAL_DOCS.map((d) => ({ slug: d.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const doc = getLegalDoc((await params).slug)
  return { title: doc ? `${doc.title} — Мама рядом` : 'Документ — Мама рядом' }
}

/** Один документ. Текст — заглушка до утверждения юристом (src/data/legalDocs.ts). */
export default async function LegalDocPage({ params }: Props) {
  const doc = getLegalDoc((await params).slug)
  if (!doc) notFound()

  return (
    <div className="flex flex-col gap-6 lg:max-w-[40rem]">
      <ScreenTitle title={doc.title} lead={doc.summary} />
      <Card as="article" padding="lg" className="flex flex-col gap-3">
        {doc.body.map((p) => (
          <p key={p} className="text-body text-ink-muted">
            {p}
          </p>
        ))}
      </Card>
      <Link
        href="/dokumenty"
        className="self-start text-body-sm font-semibold text-accent underline-offset-4 hover:underline"
      >
        Все документы
      </Link>
    </div>
  )
}
