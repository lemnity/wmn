import type { Access, CollectionConfig } from 'payload'

import { anyone, isLoggedIn } from '@/access/common'
import { isAdminField } from '@/access/isAdmin'
import { hiddenUnlessEditor, isEditorOrAdminUser } from '@/access/roles'
import { setOwner } from '@/hooks/setOwner'

import { GROUPS } from './shared/options'

/** Загрузивший или editor/admin. */
const manageMedia: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isEditorOrAdminUser(user)) return true
  return { uploadedBy: { equals: user.id } }
}

/**
 * Фото роддомов и объявлений.
 * EXIF и прочие метаданные удаляются: при заданных resizeOptions/formatOptions Payload
 * прогоняет оригинал через sharp с `.rotate()` (поворот по EXIF-ориентации), а при
 * `withMetadata: false` метаданные не переносятся в итоговый файл. Оригинал без обработки не хранится.
 */
export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Файл', plural: 'Медиафайлы' },
  admin: {
    group: GROUPS.content,
    hidden: hiddenUnlessEditor,
  },
  access: {
    read: anyone,
    // Загружают вошедшие: фото объявлений — пользователи, галерея — персонал и редакторы.
    create: isLoggedIn,
    update: manageMedia,
    delete: manageMedia,
  },
  hooks: {
    beforeChange: [setOwner('uploadedBy')],
  },
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    withMetadata: false,
    resizeOptions: { width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true },
    formatOptions: { format: 'webp', options: { quality: 82 } },
    imageSizes: [
      { name: 'thumbnail', width: 400, height: 400, fit: 'cover', formatOptions: { format: 'webp', options: { quality: 75 } } },
      { name: 'card', width: 1024, withoutEnlargement: true, formatOptions: { format: 'webp', options: { quality: 80 } } },
    ],
    adminThumbnail: 'thumbnail',
    focalPoint: true,
  },
  fields: [
    { name: 'alt', type: 'text', label: 'Описание изображения (alt)' },
    {
      name: 'uploadedBy',
      type: 'relationship',
      relationTo: 'users',
      label: 'Загрузил',
      index: true,
      access: { update: isAdminField },
      admin: { readOnly: true, position: 'sidebar' },
    },
  ],
}

