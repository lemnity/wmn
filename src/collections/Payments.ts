import type { CollectionConfig } from 'payload'

import { nobody } from '@/access/common'
import { isSelfOrAdmin } from '@/access/isSelfOrAdmin'
import { hiddenUnlessAdmin } from '@/access/roles'

import { GROUPS } from './shared/options'

/** Платежи ЮKassa. Пишет только сервер (webhook, Local API с overrideAccess). */
export const Payments: CollectionConfig = {
  slug: 'payments',
  labels: { singular: 'Платёж', plural: 'Платежи' },
  admin: {
    group: GROUPS.payments,
    defaultColumns: ['user', 'kind', 'amount', 'status', 'createdAt'],
    hidden: hiddenUnlessAdmin,
  },
  defaultSort: '-createdAt',
  access: {
    read: isSelfOrAdmin(),
    create: nobody,
    update: nobody,
    delete: nobody,
  },
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', label: 'Пользователь', required: true, index: true },
    { name: 'amount', type: 'number', label: 'Сумма, ₽', required: true, min: 0 },
    {
      name: 'kind',
      type: 'select',
      label: 'За что',
      required: true,
      options: [
        { label: 'Доступ до родов (разово)', value: 'pregnancy_once' },
        { label: 'Подписка на месяц', value: 'monthly' },
        { label: 'Мероприятие', value: 'event' },
      ],
    },
    { name: 'event', type: 'relationship', relationTo: 'events', label: 'Мероприятие' },
    { name: 'yookassaId', type: 'text', label: 'ID платежа ЮKassa', required: true, unique: true, index: true },
    {
      name: 'status',
      type: 'select',
      label: 'Статус',
      required: true,
      defaultValue: 'pending',
      index: true,
      options: [
        { label: 'Создан', value: 'pending' },
        { label: 'Ожидает подтверждения', value: 'waiting_for_capture' },
        { label: 'Оплачен', value: 'succeeded' },
        { label: 'Отменён', value: 'canceled' },
        { label: 'Возврат', value: 'refunded' },
      ],
    },
    { name: 'paidAt', type: 'date', label: 'Оплачен', admin: { date: { pickerAppearance: 'dayAndTime' } } },
  ],
}
