import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { cache } from 'react'

/**
 * Клиент Payload Local API для серверных компонентов и server actions.
 * Модуль только для сервера: в клиентские компоненты из src/data импортируем лишь типы,
 * labels.ts, dates.ts и video.ts.
 *
 * Все публичные чтения идут с `overrideAccess: false` и без пользователя —
 * то есть ровно с теми правами, что у гостя (rules.md 3.3: права — в access коллекций).
 */
export const getPayloadClient = cache(async (): Promise<Payload> => getPayload({ config }))

/** Общие параметры гостевого чтения. */
export const publicRead = { overrideAccess: false } as const
