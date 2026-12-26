import { Headphones, Lock, Video } from 'lucide-react'
import type { Metadata } from 'next'

import { VideoEmbed } from '@/components/catalog/VideoEmbed'
import { EmptyState } from '@/components/ui/EmptyState'
import { Curtain, HeroHeader } from '@/components/ui/HeroHeader'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { plural } from '@/data/labels'
import { listMediaContent, type MediaItemView } from '@/data/mediaContent'
import { getSession, getSessionDoc } from '@/data/session'

export const metadata: Metadata = {
  title: 'Видеокурс и подкасты — Мама рядом',
  description: 'Видео и подкасты с заведующими роддомов Челябинска: подготовка, первые дни, ответы на частые вопросы.',
}

export const dynamic = 'force-dynamic'

const LOCKED_TEXT = 'Скоро в доступе «Мама рядом»'

function duration(m?: number): string | undefined {
  return m ? `${m} ${plural(m, ['минута', 'минуты', 'минут'])}` : undefined
}

/**
 * Видеокурс и подкасты — PRD 5.4. Часть открыта всем, премиум — с замком: ссылку сервер не отдаёт
 * без доступа. Покупки пока нет (оплата — в конце проекта), поэтому замок без ссылки на оплату.
 * Тихий режим: только открытые материалы, без предложений.
 */
export default async function CoursePage() {
  const [session, user] = await Promise.all([getSession(), getSessionDoc()])
  const quiet = Boolean(session?.quietMode)
  const all = await listMediaContent(user)
  const items = quiet ? all.filter((i) => !i.locked) : all
  const videos = items.filter((i) => i.kind === 'video')
  const podcasts = items.filter((i) => i.kind === 'podcast')

  return (
    <div className="flex flex-col">
      <HeroHeader>
        <div className="flex flex-col gap-2 pt-2">
          <h1 className="text-display font-semibold text-balance">Видеокурс и подкасты</h1>
          <p className="text-body-sm text-on-hero-muted">
            Короткие видео и разговоры с заведующими роддомов. Видео не скачиваются — смотрите в плеере.
          </p>
        </div>
      </HeroHeader>

      <Curtain>
        {items.length === 0 ? (
          <EmptyState
            icon={<Video strokeWidth={1.75} />}
            title="Материалы скоро появятся"
            description="Редакция записывает видео и подкасты вместе с роддомами."
          />
        ) : null}

        {videos.length ? (
          <section aria-labelledby="kurs-video" className="flex flex-col gap-4">
            <h2 id="kurs-video" className="px-4 text-body-sm font-semibold text-ink">
              Видео
            </h2>
            {videos.map((v) => (v.locked || !v.video ? <LockedOrLinkRow key={v.id} item={v} /> : <VideoCard key={v.id} item={v} />))}
          </section>
        ) : null}

        {podcasts.length ? (
          <ListGroup title="Подкасты">
            {podcasts.map((p) =>
              p.locked ? (
                <ListRow
                  key={p.id}
                  icon={<Lock strokeWidth={1.75} />}
                  iconTone="muted"
                  label={p.title}
                  description={[LOCKED_TEXT, duration(p.durationMinutes)].filter(Boolean).join(' · ')}
                />
              ) : (
                <ListRow
                  key={p.id}
                  icon={<Headphones strokeWidth={1.75} />}
                  label={p.title}
                  description={[p.description, duration(p.durationMinutes)].filter(Boolean).join(' · ')}
                  href={p.url}
                  external
                />
              ),
            )}
          </ListGroup>
        ) : null}

        <p className="px-4 text-center text-caption text-ink-muted">
          Информация справочная и не заменяет консультацию врача.
        </p>
      </Curtain>
    </div>
  )
}

function VideoCard({ item }: { item: MediaItemView }) {
  return (
    <article className="flex flex-col gap-2">
      <VideoEmbed
        video={item.video!}
        title={item.title}
        kindLabel="Видео"
        playLabel="Включить видео"
        caption={duration(item.durationMinutes) ?? ''}
      />
      <div className="px-4">
        <h3 className="text-body-sm font-semibold text-ink">{item.title}</h3>
        {item.description ? <p className="text-caption text-ink-muted">{item.description}</p> : null}
      </div>
    </article>
  )
}

/** Премиум без доступа — с замком и без ссылки; открытое видео без распознанного плеера — внешней ссылкой. */
function LockedOrLinkRow({ item }: { item: MediaItemView }) {
  return (
    <ListGroup aria-label={item.title}>
      {item.locked ? (
        <ListRow
          icon={<Lock strokeWidth={1.75} />}
          iconTone="muted"
          label={item.title}
          description={[LOCKED_TEXT, duration(item.durationMinutes)].filter(Boolean).join(' · ')}
        />
      ) : (
        <ListRow
          icon={<Video strokeWidth={1.75} />}
          label={item.title}
          description={[item.description, duration(item.durationMinutes)].filter(Boolean).join(' · ')}
          href={item.url}
          external
        />
      )}
    </ListGroup>
  )
}
