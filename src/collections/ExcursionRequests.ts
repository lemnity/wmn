import type { Access, CollectionConfig, Where } from 'payload'

import { isLoggedIn } from '@/access/common'
import { isEditorOrAdmin, isEditorOrAdminField } from '@/access/isEditorOrAdmin'
import { isAdminField } from '@/access/isAdmin'
import { isEditorOrAdminUser, staffMaternityId } from '@/access/roles'
import { prepareExcursionRequest } from '@/hooks/excursionRequests'
import { setOwner } from '@/hooks/setOwner'

import { GROUPS } from './shared/options'

/** Читают: сама заявительница, персонал роддома экскурсии, editor и admin. */
const readRequests: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isEditorOrAdminUser(user)) return true
  const maternity = staffMaternityId(user)
  const where: Where =
    maternity !== null ? { maternity: { equals: maternity } } : { user: { equals: user.id } }
  return where
}

/** Меняют (статус): только персонал роддома экскурсии и editor/admin. */
const updateRequests: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isEditorOrAdminUser(user)) return true
  const maternity = staffMaternityId(user)
  return maternity !== null ? { maternity: { equals: maternity } } : false
}

export const ExcursionRequests: CollectionConfig = {
  slug: 'excursion-requests',
  labels: { singular: 'Заявка на экскурсию', plural: 'Заявки на экскурсии' },
  admin: {
    group: GROUPS.maternities,
    useAsTitle: 'name',
    defaultColumns: ['name', 'phone', 'excursion', 'status', 'createdAt'],
  },
  defaultSort: '-createdAt',
  access: {
    read: readRequests,
    create: isLoggedIn,
    update: updateRequests,
    delete: isEditorOrAdmin,
  },
  hooks: {
    beforeChange: [setOwner('user'), prepareExcursionRequest],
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
    {
      name: 'excursion',
      type: 'relationship',
      relationTo: 'excursions',
      label: 'Экскурсия',
      required: true,
      index: true,
      access: { update: isEditorOrAdminField },
    },
    {
      name: 'maternity',
      type: 'relationship',
      relationTo: 'maternities',
      label: 'Роддом',
      index: true,
      access: { create: () => false, update: () => false },
      admin: { readOnly: true, position: 'sidebar', description: 'Подставляется из экскурсии автоматически.' },
    },
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', label: 'Имя', required: true, access: { update: isEditorOrAdminField } },
        { name: 'phone', type: 'text', label: 'Телефон', required: true, access: { update: isEditorOrAdminField } },
      ],
    },
    {
      name: 'status',
      type: 'select',
      label: 'Статус',
      required: true,
      defaultValue: 'new',
      index: true,
      options: [
        { label: 'Новая', value: 'new' },
        { label: 'Подтверждена', value: 'confirmed' },
        { label: 'Отклонена', value: 'rejected' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'staffComment',
      type: 'textarea',
      label: 'Комментарий роддома',
      admin: { position: 'sidebar' },
    },
  ],
}
