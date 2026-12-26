import type { CollectionConfig } from 'payload'

import { nobody } from '@/access/common'
import { isSelfOrAdmin } from '@/access/isSelfOrAdmin'
import { hiddenUnlessAdmin } from '@/access/roles'

import { GROUPS } from './shared/options'

/** Платные доступы. Создаёт только сервер после успешной оплаты. */
export const Accesses: CollectionConfig = {
  slug: 'accesses',
  labels: { singular: 'Доступ', plural: 'Доступы' },
  admin: {
    group: GROUPS.payments,
    defaultColumns: ['user', 'kind', 'validUntil'],
    hidden: hiddenUnlessAdmin,
  },
  access: {
    read: isSelfOrAdmin(),
    create: nobody,
    update: nobody,
    delete: nobody,
  },
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', label: 'Пользователь', required: true, index: true },
    {
      name: 'kind',
      type: 'select',
      label: 'Тариф',
      required: true,
      options: [
        { label: 'Доступ до родов (разово)', value: 'pregnancy_once' },
        { label: 'Помесячно', value: 'monthly' },
      ],
    },
    {
      name: 'validUntil',
      type: 'date',
      label: 'Действует до',
      required: true,
      index: true,
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    { name: 'payment', type: 'relationship', relationTo: 'payments', label: 'Платёж' },
    { name: 'autoRenew', type: 'checkbox', label: 'Автопродление', defaultValue: false },
  ],
}
