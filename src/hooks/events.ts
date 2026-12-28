import type { CollectionBeforeValidateHook } from 'payload'

import { slugify } from '@/lib/events'

/**
 * Если редактор не задал адрес страницы, собираем его из названия.
 * Занятый slug получает суффикс -2, -3…, чтобы два события с одним названием не конфликтовали.
 */
export const fillEventSlug: CollectionBeforeValidateHook = async ({ data, originalDoc, req }) => {
  if (!data) return data
  if (data.slug) return data
  if (originalDoc?.slug && !('slug' in data)) return data

  const title = typeof data.title === 'string' ? data.title : originalDoc?.title
  const base = slugify(typeof title === 'string' ? title : '') || 'meropriyatie'

  for (let n = 1; n < 50; n++) {
    const candidate = n === 1 ? base : `${base}-${n}`
    const { totalDocs } = await req.payload.count({
      collection: 'events',
      overrideAccess: true,
      req,
      where: {
        and: [
          { slug: { equals: candidate } },
          ...(originalDoc?.id !== undefined ? [{ id: { not_equals: originalDoc.id } }] : []),
        ],
      },
    })
    if (totalDocs === 0) return { ...data, slug: candidate }
  }
  return { ...data, slug: `${base}-${Date.now()}` }
}
