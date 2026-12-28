'use client'

import { ArrowUpRight, Play } from 'lucide-react'
import { useState } from 'react'

import type { VideoView } from '@/data/types'

/**
 * Видеоэкскурсия без автозапуска: сначала обложка с кнопкой Play, плеер грузится только по нажатию
 * (не тянем сторонний iframe, пока его не просят, и не включаем звук сами — art-direction 4, 8).
 */
export function VideoEmbed({
  video,
  title,
  kindLabel = 'Видеоэкскурсия',
  caption = 'Родзал, палата и душ: как всё устроено внутри',
  playLabel = 'Включить видеоэкскурсию',
}: {
  video: VideoView
  title: string
  /** Что это за видео — для подписи iframe и кнопки (по умолчанию видеоэкскурсия роддома). */
  kindLabel?: string
  caption?: string
  playLabel?: string
}) {
  const [playing, setPlaying] = useState(false)

  if (!video.embedUrl) {
    return (
      <a
        href={video.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group relative flex aspect-video items-end overflow-hidden rounded-xl bg-surface-sunken p-4"
      >
        <Hatch />
        {/* Коротко и в одну строку: на 360px длинная подпись ломала пилюлю на две строки */}
        <span className="relative inline-flex min-h-tap items-center gap-2 rounded-pill bg-surface px-4 text-body-sm font-semibold whitespace-nowrap text-accent shadow-raised">
          Смотреть видео
          <span className="sr-only"> на сайте плеера, откроется в новой вкладке</span>
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </span>
      </a>
    )
  }

  if (playing) {
    return (
      <div className="relative aspect-video overflow-hidden rounded-xl bg-ink">
        <iframe
          src={video.embedUrl}
          title={`${kindLabel}: ${title}`}
          className="absolute inset-0 size-full"
          allow="encrypted-media; fullscreen; picture-in-picture; screen-wake-lock"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="group relative block aspect-video w-full overflow-hidden rounded-xl bg-surface-sunken text-left"
    >
      <Hatch />
      <span className="absolute bottom-3 left-4 right-4 text-caption text-ink-muted">
        {caption}
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-0 m-auto flex size-16 items-center justify-center rounded-pill bg-surface text-accent shadow-raised transition-transform duration-200 ease-calm group-hover:scale-105"
      >
        <Play className="ml-1 size-7" strokeWidth={1.75} />
      </span>
      <span className="sr-only">
        {playLabel}: {title}
      </span>
    </button>
  )
}

function Hatch() {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-0 opacity-60"
      style={{
        backgroundImage:
          'repeating-linear-gradient(135deg, transparent 0 11px, color-mix(in srgb, var(--color-ink) 7%, transparent) 11px 12px)',
      }}
    />
  )
}
