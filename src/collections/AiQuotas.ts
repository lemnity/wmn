import type { CollectionConfig } from 'payload'

import { nobody } from '@/access/common'
import { isAdmin } from '@/access/isAdmin'

import { GROUPS } from './shared/options'

/** Дневной счётчик вопросов к ИИ-чату. Только сервер. */
export const AiQuotas: CollectionConfig = {
  slug: 'ai-quotas',
  labels: { singular: 'Лимит ИИ-чата', plural: 'Лимиты ИИ-чата' },
  admin: {
    group: GROUPS.service,
    hidden: true,
  },
  indexes: [{ fields: ['user', 'date'], unique: true }],
  access: {
    read: isAdmin,
    create: nobody,
    update: nobody,
    delete: nobody,
  },
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', label: 'Пользователь', required: true, index: true },
    { name: 'date', type: 'date', label: 'Дата', required: true, admin: { date: { pickerAppearance: 'dayOnly' } } },
    { name: 'used', type: 'number', label: 'Использовано', required: true, defaultValue: 0, min: 0 },
  ],
}
