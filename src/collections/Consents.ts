import type { CollectionConfig } from 'payload'

import { isLoggedIn, nobody, nobodyField } from '@/access/common'
import { isAdmin } from '@/access/isAdmin'
import { isSelfOrAdmin } from '@/access/isSelfOrAdmin'
import { hiddenUnlessAdmin } from '@/access/roles'
import { setOwner } from '@/hooks/setOwner'

import { GROUPS } from './shared/options'

/** Согласия по 152-ФЗ: на обработку ПД и отдельно — на данные о здоровье. */
export const Consents: CollectionConfig = {
  slug: 'consents',
  labels: { singular: 'Согласие', plural: 'Согласия' },
  admin: {
    group: GROUPS.users,
    defaultColumns: ['user', 'type', 'version', 'acceptedAt'],
    hidden: hiddenUnlessAdmin,
  },
  access: {
    read: isSelfOrAdmin(),
    create: isLoggedIn,
    update: nobody,
    delete: isAdmin,
  },
  hooks: {
    beforeChange: [
      setOwner('user'),
      ({ data, operation }) => (operation === 'create' ? { ...data, acceptedAt: new Date().toISOString() } : data),
    ],
  },
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', label: 'Пользователь', required: true, index: true },
    {
      name: 'type',
      type: 'select',
      label: 'Вид согласия',
      required: true,
      options: [
        { label: 'Обработка персональных данных', value: 'pd' },
        { label: 'Данные о здоровье (срок беременности)', value: 'health' },
        { label: 'Распознавание бланка анализа в GigaChat', value: 'lab_ocr' },
      ],
    },
    { name: 'version', type: 'text', label: 'Версия документа', required: true },
    {
      name: 'acceptedAt',
      type: 'date',
      label: 'Дата согласия',
      access: { create: nobodyField, update: nobodyField },
      admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
    },
  ],
}
