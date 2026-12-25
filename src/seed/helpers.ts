import type { CollectionSlug, Payload, RequiredDataFromCollectionSlug, Where } from 'payload'

import { DAY_MS, localToday } from '@/lib/pregnancy'

/**
 * Пометка для всех медицинских текстов сида (rules.md, п. 1.4): такие тексты
 * нельзя публиковать без проверки акушером-гинекологом, поэтому reviewedBy/reviewedAt пустые.
 */
export const DRAFT = '[ЧЕРНОВИК — требует проверки акушером-гинекологом]'

export const draft = (text: string): string => `${DRAFT} ${text}`

export type SeedData<S extends CollectionSlug> = RequiredDataFromCollectionSlug<S>

/** Сводка по одной коллекции: сколько создано, обновлено, удалено лишних. */
export type SeedStats = Record<string, { created: number; updated: number; deleted: number }>

export class Seeder {
  readonly stats: SeedStats = {}

  constructor(readonly payload: Payload) {}

  private bump(collection: string, key: 'created' | 'updated' | 'deleted', by = 1): void {
    this.stats[collection] ??= { created: 0, updated: 0, deleted: 0 }
    this.stats[collection][key] += by
  }

  /**
   * Создаёт документ или обновляет найденный по `where` (естественный ключ: slug, email, phase+week…).
   * Повторный запуск сида не плодит дубли.
   */
  async upsert<S extends CollectionSlug>(
    collection: S,
    where: Where,
    data: SeedData<S>,
  ): Promise<number | string> {
    const found = await this.payload.find({
      collection,
      where,
      limit: 2,
      depth: 0,
      pagination: false,
    })
    if (found.docs.length > 1) {
      throw new Error(
        `Сид: в «${collection}» больше одного документа по ключу ${JSON.stringify(where)}`,
      )
    }
    const existing = found.docs[0]
    if (existing) {
      // Тип data у update — DeepPartial от того же документа; RequiredData с ним совместим по смыслу.
      await this.payload.update({ collection, id: existing.id, data: data as never, depth: 0 })
      this.bump(collection, 'updated')
      return existing.id
    }
    const created = await this.payload.create({ collection, data, depth: 0 })
    this.bump(collection, 'created')
    return created.id
  }

  /**
   * Синхронизирует группу документов без собственного ключа (например, 2 задания на один день):
   * существующие обновляются по порядку создания, недостающие создаются, лишние удаляются.
   */
  async syncGroup<S extends CollectionSlug>(
    collection: S,
    where: Where,
    items: SeedData<S>[],
  ): Promise<void> {
    const found = await this.payload.find({
      collection,
      where,
      depth: 0,
      pagination: false,
      sort: 'id',
    })
    for (const [index, data] of items.entries()) {
      const existing = found.docs[index]
      if (existing) {
        await this.payload.update({ collection, id: existing.id, data: data as never, depth: 0 })
        this.bump(collection, 'updated')
      } else {
        await this.payload.create({ collection, data, depth: 0 })
        this.bump(collection, 'created')
      }
    }
    for (const extra of found.docs.slice(items.length)) {
      await this.payload.delete({ collection, id: extra.id, depth: 0 })
      this.bump(collection, 'deleted')
    }
  }
}

/** «Сегодня» по Челябинску (UTC-полночь), сдвинутое на `days` дней. */
export const dayFromToday = (days: number, today: Date = localToday()): Date =>
  new Date(today.getTime() + days * DAY_MS)

/** Дата + локальное время Челябинска (UTC+5) → ISO в UTC. */
export const atLocalTime = (day: Date, hours: number, minutes = 0): string =>
  new Date(day.getTime() + ((hours - 5) * 60 + minutes) * 60 * 1000).toISOString()

/** Тело richText (Lexical) из абзацев простого текста. */
export const richText = (paragraphs: string[]): SeedData<'pregnancy-weeks'>['body'] => ({
  root: {
    type: 'root',
    format: '',
    indent: 0,
    version: 1,
    direction: 'ltr',
    children: paragraphs.map((text) => ({
      type: 'paragraph',
      format: '',
      indent: 0,
      version: 1,
      direction: 'ltr',
      textFormat: 0,
      textStyle: '',
      children: [
        { type: 'text', text, format: 0, style: '', mode: 'normal', detail: 0, version: 1 },
      ],
    })),
  },
})

/** Хост из DATABASE_URL указывает на эту машину. */
export const isLocalDatabaseUrl = (url: string | undefined): boolean => {
  if (!url) return false
  try {
    const host = new URL(url).hostname
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1'
  } catch {
    return false
  }
}
