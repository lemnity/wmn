import type { CollectionConfig } from 'payload'

import { isLoggedIn } from '@/access/common'
import { isAdmin, isAdminField } from '@/access/isAdmin'
import { isSelfOrAdmin, isSelfOrEditor } from '@/access/isSelfOrAdmin'
import { hiddenUnlessEditor } from '@/access/roles'
import { checkEventCapacity } from '@/hooks/eventRegistrations'
import { preventDuplicate } from '@/hooks/preventDuplicate'
import { setOwner } from '@/hooks/setOwner'

import { GROUPS } from './shared/options'

export const EventRegistrations: CollectionConfig = {
  slug: 'event-registrations',
  labels: { singular: 'Запись на мероприятие', plural: 'Записи на мероприятия' },
  admin: {
    group: GROUPS.content,
    defaultColumns: ['event', 'user', 'payment', 'createdAt'],
    hidden: hiddenUnlessEditor,
  },
  access: {
    read: isSelfOrEditor(),
    create: isLoggedIn,
    update: isAdmin,
    delete: isSelfOrAdmin(),
  },
  hooks: {
    beforeChange: [
      setOwner('user'),
      preventDuplicate('event-registrations', ['user', 'event'], 'Вы уже записаны на это мероприятие.'),
      checkEventCapacity,
    ],
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      label: 'Пользователь',
      index: true,
      access: { update: isAdminField },
      admin: { readOnly: true },
    },
    { name: 'event', type: 'relationship', relationTo: 'events', label: 'Мероприятие', required: true, index: true },
    {
      name: 'payment',
      type: 'relationship',
      relationTo: 'payments',
      label: 'Платёж',
      access: { create: isAdminField, update: isAdminField },
      admin: { readOnly: true, description: 'Проставляет сервер после оплаты платного мероприятия.' },
    },
  ],
}
