import type { CollectionConfig } from 'payload'

import { isLoggedIn, nobodyField } from '@/access/common'
import { isAdminField } from '@/access/isAdmin'
import { isSelf, isSelfOrAdmin } from '@/access/isSelfOrAdmin'
import { setOwner } from '@/hooks/setOwner'

import { GROUPS } from './shared/options'

export const NotificationChannels: CollectionConfig = {
  slug: 'notification-channels',
  labels: { singular: 'Канал уведомлений', plural: 'Каналы уведомлений' },
  admin: {
    group: GROUPS.users,
    defaultColumns: ['user', 'kind', 'enabled', 'dailyReminderAt', 'lastReminderOn'],
    hidden: true,
  },
  access: {
    read: isSelfOrAdmin(),
    create: isLoggedIn,
    update: isSelf(),
    delete: isSelfOrAdmin(),
  },
  hooks: {
    beforeChange: [setOwner('user')],
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      label: 'Пользователь',
      required: true,
      index: true,
      access: { update: isAdminField },
    },
    {
      name: 'kind',
      type: 'select',
      label: 'Канал',
      required: true,
      options: [
        { label: 'Push', value: 'push' },
        { label: 'ВКонтакте', value: 'vk' },
        { label: 'Email', value: 'email' },
      ],
    },
    {
      name: 'payload',
      type: 'json',
      label: 'Данные канала',
      admin: { description: 'Push-подписка (endpoint, keys), VK peer_id или email.' },
    },
    {
      name: 'endpoint',
      type: 'text',
      label: 'Адрес push-подписки',
      index: true,
      admin: {
        readOnly: true,
        description: 'Копия endpoint из payload: по нему находим подписку устройства при отписке и чистке.',
      },
      access: { update: nobodyField },
    },
    { name: 'enabled', type: 'checkbox', label: 'Включён', defaultValue: true },
    {
      name: 'dailyReminderAt',
      type: 'text',
      label: 'Время ежедневного напоминания (ЧЧ:ММ)',
      validate: (value: unknown) =>
        value === null || value === undefined || value === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value))
          ? true
          : 'Время в формате ЧЧ:ММ, например 09:30',
    },
    {
      name: 'lastReminderOn',
      type: 'text',
      label: 'Последнее напоминание (день по Челябинску)',
      admin: { readOnly: true, description: 'YYYY-MM-DD. Ставит рассыльщик, чтобы не отправить дважды за день.' },
      // Пишет только сервер (overrideAccess): иначе можно было бы сбросить и получить второе письмо.
      access: { create: nobodyField, update: nobodyField },
    },
  ],
}
