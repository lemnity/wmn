import type { User } from '@/payload-types'

import { getPayloadClient } from './payload'
import type { VideoView } from './types'
import { parseVideoUrl } from './video'

/**
 * Видеокурс и подкасты (коллекция media-content). Модуль только для сервера.
 * Читаем от имени пользовательницы: ссылку на премиум-материал сервер отдаёт только при
 * действующем доступе (field access `url`), иначе поля нет — материал показываем с замком.
 */

export type MediaItemView = {
  id: string
  title: string
  kind: 'video' | 'podcast'
  description?: string
  durationMinutes?: number
  premium: boolean
  /** Премиум без доступа: ссылки нет. */
  locked: boolean
  /** Для видео — плеер (Kinescope / VK Video), для подкаста — внешняя ссылка. */
  video?: VideoView
  url?: string
}

export async function listMediaContent(user: User | null): Promise<MediaItemView[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'media-content',
    sort: 'createdAt',
    depth: 0,
    limit: 200,
    pagination: false,
    overrideAccess: false,
    ...(user ? { user } : {}),
  })
  return docs.map((d) => {
    const url = d.url || undefined
    return {
      id: String(d.id),
      title: d.title,
      kind: d.kind,
      description: d.description?.trim() || undefined,
      durationMinutes: d.durationMinutes ?? undefined,
      premium: Boolean(d.premium),
      locked: Boolean(d.premium) && !url,
      video: d.kind === 'video' ? parseVideoUrl(url) : undefined,
      url,
    }
  })
}
