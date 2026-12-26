import type { Access, CollectionConfig, Where } from 'payload'

import { isLoggedIn } from '@/access/common'
import { isEditorOrAdmin, isEditorOrAdminField } from '@/access/isEditorOrAdmin'
import { isAdminField } from '@/access/isAdmin'
import { hiddenUnlessEditor, isEditorOrAdminUser } from '@/access/roles'
import { prepareSpecialistBooking } from '@/hooks/specialistBookings'
import { setOwner } from '@/hooks/setOwner'
import { FORMATS } from '@/lib/specialists/specializations'

import { GROUPS } from './shared/options'

/** Читают: сама пользовательница — только свои; editor и admin — все. */
const ownOrEditor: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isEditorOrAdminUser(user)) return true
  const own: Where = { user: { equals: user.id } }
  return own
}

/**
 * Меняют: editor/admin — статус и комментарий; пользовательница — только свою живую запись
 * (новую или подтверждённую), и только на «Отменена» — это проверяет хук.
 */
const updateBookings: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isEditorOrAdminUser(user)) return true
  const own: Where = {
    and: [{ user: { equals: user.id } }, { status: { in: ['new', 'confirmed'] } }],
  }
  return own
}

export const BOOKING_STATUSES = [
  { label: 'Новая', value: 'new' },
  { label: 'Подтверждена', value: 'confirmed' },
  { label: 'Отклонена', value: 'declined' },
  { label: 'Отменена', value: 'cancelled' },
] as const

/**
 * Записи к специалистам (онлайн-запись с карточки). Специалисту передаём только имя, телефон,
 * время и комментарий (rules.md 2.4): email пользовательницы здесь не хранится.
 * Одна живая (новая/подтверждённая) запись на окно — хук под advisory-lock и частичный уникальный
 * индекс в БД (миграция specialist_booking).
 */
export const SpecialistBookings: CollectionConfig = {
  slug: 'specialist-bookings',
  labels: { singular: 'Запись к специалисту', plural: 'Записи к специалистам' },
  admin: {
    group: GROUPS.community,
    useAsTitle: 'name',
    defaultColumns: ['slotAt', 'specialist', 'name', 'phone', 'status'],
    listSearchableFields: ['name', 'phone'],
    hidden: hiddenUnlessEditor,
    description:
      'Заявки на приём к специалистам. Передайте специалисту имя, телефон, время и комментарий; ' +
      'после его ответа смените статус. Отменённые и отклонённые освобождают окно.',
    pagination: { defaultLimit: 50 },
  },
  defaultSort: 'slotAt',
  access: {
    read: ownOrEditor,
    create: isLoggedIn,
    update: updateBookings,
    delete: isEditorOrAdmin,
  },
  hooks: {
    beforeChange: [setOwner('user'), prepareSpecialistBooking],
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
      name: 'slot',
      type: 'relationship',
      relationTo: 'specialist-slots',
      label: 'Окно записи',
      required: true,
      index: true,
      access: { update: isEditorOrAdminField },
    },
    {
      name: 'specialist',
      type: 'relationship',
      relationTo: 'specialists',
      label: 'Специалист',
      index: true,
      access: { create: () => false, update: () => false },
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Подставляется из окна автоматически.',
      },
    },
    {
      name: 'slotAt',
      type: 'date',
      label: 'Время приёма',
      index: true,
      access: { create: () => false, update: () => false },
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Подставляется из окна автоматически.',
        date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy HH:mm' },
      },
    },
    {
      name: 'format',
      type: 'select',
      label: 'Формат',
      options: FORMATS.map((f) => ({ label: f.label, value: f.value })),
      access: { create: () => false, update: () => false },
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'name',
          type: 'text',
          label: 'Имя',
          required: true,
          maxLength: 80,
          access: { update: isEditorOrAdminField },
        },
        {
          name: 'phone',
          type: 'text',
          label: 'Телефон',
          required: true,
          access: { update: isEditorOrAdminField },
          admin: { description: 'Для связи специалиста с пользовательницей.' },
        },
      ],
    },
    {
      name: 'comment',
      type: 'textarea',
      label: 'Комментарий пользовательницы',
      maxLength: 500,
      access: { update: isEditorOrAdminField },
    },
    {
      name: 'status',
      type: 'select',
      label: 'Статус',
      required: true,
      defaultValue: 'new',
      index: true,
      options: BOOKING_STATUSES.map((s) => ({ ...s })),
      admin: { position: 'sidebar' },
    },
    {
      name: 'sharingConsentAt',
      type: 'date',
      label: 'Согласие на передачу имени и телефона специалисту',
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
