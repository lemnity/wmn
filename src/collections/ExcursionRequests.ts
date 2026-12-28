import type { Access, CollectionConfig, Where } from 'payload'

import { isLoggedIn } from '@/access/common'
import { isEditorOrAdminField } from '@/access/isEditorOrAdmin'
import { isAdminField } from '@/access/isAdmin'
import { isEditorOrAdminUser, staffMaternityId } from '@/access/roles'
import { notifyExcursionRequest, prepareExcursionRequest } from '@/hooks/excursionRequests'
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

/**
 * Удаляют: editor/admin — любые; пользовательница — только свою заявку в статусе «Новая»
 * (отмена записи из «Моих записей»). Подтверждённую отменяют звонком в роддом,
 * чтобы персонал точно узнал об освободившемся месте.
 */
const deleteRequests: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isEditorOrAdminUser(user)) return true
  if (staffMaternityId(user) !== null) return false
  const own: Where = { and: [{ user: { equals: user.id } }, { status: { equals: 'new' } }] }
  return own
}

export const ExcursionRequests: CollectionConfig = {
  slug: 'excursion-requests',
  labels: { singular: 'Заявка на экскурсию', plural: 'Заявки на экскурсии' },
  admin: {
    group: GROUPS.maternities,
    useAsTitle: 'name',
    defaultColumns: ['slotAt', 'name', 'phone', 'status'],
    listSearchableFields: ['name', 'phone'],
    description:
      'Заявки на экскурсии в ваш роддом. Позвоните по телефону, договоритесь и смените статус: ' +
      'пользовательница получит письмо. Новые заявки — со статусом «Новая».',
    pagination: { defaultLimit: 50 },
  },
  // Ближайшие слоты сверху: персонал работает по датам экскурсий, а не по времени подачи.
  defaultSort: 'slotAt',
  access: {
    read: readRequests,
    create: isLoggedIn,
    update: updateRequests,
    delete: deleteRequests,
  },
  hooks: {
    beforeChange: [setOwner('user'), prepareExcursionRequest],
    afterChange: [notifyExcursionRequest],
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
      name: 'slotAt',
      type: 'date',
      label: 'Дата экскурсии',
      index: true,
      access: { create: () => false, update: () => false },
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Подставляется из экскурсии автоматически.',
        date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy HH:mm' },
      },
    },
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', label: 'Имя', required: true, access: { update: isEditorOrAdminField } },
        {
          name: 'phone',
          type: 'text',
          label: 'Телефон',
          required: true,
          access: { update: isEditorOrAdminField },
          admin: { description: 'Позвоните, чтобы подтвердить запись.' },
        },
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
      admin: {
        position: 'sidebar',
        description: 'При смене на «Подтверждена» или «Отклонена» пользовательнице уходит письмо.',
      },
    },
    {
      name: 'staffComment',
      type: 'textarea',
      label: 'Комментарий роддома',
      admin: {
        position: 'sidebar',
        description: 'Видит пользовательница: что взять с собой или почему отклонили. Без медицинских подробностей.',
      },
    },
    {
      name: 'sharingConsentAt',
      type: 'date',
      label: 'Согласие на передачу имени и телефона роддому',
      access: { update: () => false },
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Когда пользовательница дала согласие (ставит сервер).',
        date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy HH:mm' },
      },
    },
  ],
}
