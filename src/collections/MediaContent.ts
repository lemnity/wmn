import type { CollectionConfig, FieldAccess } from 'payload'

import { anyone } from '@/access/common'
import { hasActiveAccess } from '@/access/hasActiveAccess'
import { isEditorOrAdmin } from '@/access/isEditorOrAdmin'
import { hiddenUnlessEditor } from '@/access/roles'

import { GROUPS, isValidUrl } from './shared/options'

/** Ссылку на премиум-материал видят только пользователи с действующим доступом. */
const canReadContentUrl: FieldAccess = async ({ doc, req }) => {
  if (!doc?.premium) return true
  return hasActiveAccess(req)
}

export const MediaContent: CollectionConfig = {
  slug: 'media-content',
  labels: { singular: 'Видео / подкаст', plural: 'Видео и подкасты' },
  admin: {
    group: GROUPS.content,
    useAsTitle: 'title',
    defaultColumns: ['title', 'kind', 'premium'],
    hidden: hiddenUnlessEditor,
  },
  access: {
    // Список и описания видны всем (замок в интерфейсе), ссылка — только с доступом.
    read: anyone,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  fields: [
    { name: 'title', type: 'text', label: 'Название', required: true },
    {
      name: 'kind',
      type: 'select',
      label: 'Формат',
      required: true,
      options: [
        { label: 'Видео', value: 'video' },
        { label: 'Подкаст', value: 'podcast' },
      ],
    },
    { name: 'description', type: 'textarea', label: 'Описание' },
    {
      name: 'url',
      type: 'text',
      label: 'Ссылка (Kinescope / VK Video / подкаст)',
      required: true,
      validate: isValidUrl,
      access: { read: canReadContentUrl },
    },
    { name: 'cover', type: 'upload', relationTo: 'media', label: 'Обложка' },
    { name: 'durationMinutes', type: 'number', label: 'Длительность, мин', min: 0 },
    {
      name: 'premium',
      type: 'checkbox',
      label: 'Платный (по «Доступу до родов»)',
      defaultValue: false,
      index: true,
      admin: { position: 'sidebar' },
    },
  ],
}
