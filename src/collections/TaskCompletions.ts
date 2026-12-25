import type { CollectionConfig } from 'payload'

import { isLoggedIn, nobody } from '@/access/common'
import { isAdminField } from '@/access/isAdmin'
import { isSelf } from '@/access/isSelfOrAdmin'
import { preventDuplicate } from '@/hooks/preventDuplicate'
import { setOwner } from '@/hooks/setOwner'

import { GROUPS } from './shared/options'

export const TaskCompletions: CollectionConfig = {
  slug: 'task-completions',
  labels: { singular: 'Выполненное задание', plural: 'Выполненные задания' },
  admin: {
    group: GROUPS.users,
    hidden: true,
  },
  access: {
    read: isSelf(),
    create: isLoggedIn,
    update: nobody,
    delete: isSelf(),
  },
  hooks: {
    beforeChange: [
      setOwner('user'),
      preventDuplicate('task-completions', ['user', 'task', 'date'], 'Задание уже отмечено выполненным.'),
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
    },
    { name: 'task', type: 'relationship', relationTo: 'daily-tasks', label: 'Задание', required: true },
    {
      name: 'date',
      type: 'date',
      label: 'Дата',
      required: true,
      index: true,
      admin: { date: { pickerAppearance: 'dayOnly' } },
    },
  ],
}
