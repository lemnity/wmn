import type { Access, CollectionConfig, Where } from 'payload'

import { isLoggedIn, isLoggedInField, nobodyField } from '@/access/common'
import { isAdminField } from '@/access/isAdmin'
import { isEditorOrAdminField } from '@/access/isEditorOrAdmin'
import { hiddenUnlessEditor, isEditorOrAdminUser } from '@/access/roles'
import { limitActiveSellListings, listingStatusWorkflow } from '@/hooks/listings'
import { setOwner } from '@/hooks/setOwner'

import { DISTRICT_OPTIONS, GROUPS } from './shared/options'

/** Все видят опубликованные; автор — ещё и свои; editor/admin — всё. */
const readListings: Access = ({ req: { user } }) => {
  if (isEditorOrAdminUser(user)) return true
  const published: Where = { status: { equals: 'published' } }
  if (user) return { or: [published, { author: { equals: user.id } }] }
  return published
}

/** Автор правит свои, editor/admin — любые (модерация). */
const manageListings: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isEditorOrAdminUser(user)) return true
  return { author: { equals: user.id } }
}

export const Listings: CollectionConfig = {
  slug: 'listings',
  labels: { singular: 'Объявление', plural: 'Объявления' },
  admin: {
    group: GROUPS.community,
    useAsTitle: 'title',
    defaultColumns: ['title', 'type', 'category', 'status', 'expiresAt', 'createdAt'],
    hidden: hiddenUnlessEditor,
    description:
      'Запрещено: лекарства, грудное молоко, вскрытые смеси, медицинские изделия, тесты. Такие объявления отклоняйте.',
  },
  defaultSort: '-createdAt',
  access: {
    read: readListings,
    create: isLoggedIn,
    update: manageListings,
    delete: manageListings,
  },
  hooks: {
    beforeChange: [setOwner('author'), listingStatusWorkflow, limitActiveSellListings],
  },
  fields: [
    {
      name: 'author',
      type: 'relationship',
      relationTo: 'users',
      label: 'Автор',
      index: true,
      access: { update: isAdminField },
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'type',
          type: 'select',
          label: 'Тип',
          required: true,
          index: true,
          options: [
            { label: 'Отдам', value: 'give' },
            { label: 'Нужно', value: 'need' },
            { label: 'Обмен', value: 'swap' },
            { label: 'Продам', value: 'sell' },
          ],
        },
        {
          name: 'price',
          type: 'number',
          label: 'Цена, ₽',
          min: 0,
          validate: (value: unknown, { siblingData }: { siblingData: Record<string, unknown> }) => {
            if (siblingData?.type !== 'sell') return true
            if (value === null || value === undefined || value === '') return 'Укажите цену для объявления «Продам»'
            return Number(value) >= 0 ? true : 'Цена не может быть отрицательной'
          },
          admin: { condition: (_, siblingData) => siblingData?.type === 'sell' },
        },
      ],
    },
    {
      name: 'category',
      type: 'select',
      label: 'Категория',
      required: true,
      index: true,
      options: [
        { label: 'Одежда для малыша', value: 'baby_clothes' },
        { label: 'Одежда для беременных', value: 'maternity_clothes' },
        { label: 'Коляски и автокресла', value: 'strollers' },
        { label: 'Мебель и кроватки', value: 'furniture' },
        { label: 'Игрушки и развитие', value: 'toys' },
        { label: 'Кормление (кроме молока и вскрытых смесей)', value: 'feeding' },
        { label: 'Гигиена и уход (закрытые упаковки)', value: 'hygiene' },
        { label: 'Книги', value: 'books' },
        { label: 'Другое', value: 'other' },
      ],
    },
    { name: 'title', type: 'text', label: 'Заголовок', required: true, maxLength: 120 },
    { name: 'body', type: 'textarea', label: 'Описание', required: true, maxLength: 3000 },
    {
      name: 'photos',
      type: 'upload',
      relationTo: 'media',
      label: 'Фото (до 5)',
      hasMany: true,
      maxRows: 5,
    },
    { name: 'district', type: 'select', label: 'Район', required: true, options: DISTRICT_OPTIONS, index: true },
    {
      type: 'row',
      fields: [
        {
          name: 'contactKind',
          type: 'select',
          label: 'Способ связи',
          required: true,
          options: [
            { label: 'Телефон', value: 'phone' },
            { label: 'ВКонтакте', value: 'vk' },
          ],
        },
        {
          name: 'contactValue',
          type: 'text',
          label: 'Контакт',
          required: true,
          // Контакт видят только вошедшие пользователи.
          access: { read: isLoggedInField },
        },
      ],
    },
    {
      name: 'status',
      type: 'select',
      label: 'Статус',
      required: true,
      defaultValue: 'pending',
      index: true,
      options: [
        { label: 'На модерации', value: 'pending' },
        { label: 'Опубликовано', value: 'published' },
        { label: 'Отклонено', value: 'rejected' },
        { label: 'Снято по сроку', value: 'expired' },
        { label: 'Закрыто автором', value: 'closed' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'rejectionReason',
      type: 'textarea',
      label: 'Причина отклонения',
      access: { create: isEditorOrAdminField, update: isEditorOrAdminField },
      admin: { position: 'sidebar', condition: (data) => data?.status === 'rejected' },
    },
    {
      name: 'expiresAt',
      type: 'date',
      label: 'Снимется',
      index: true,
      access: { create: nobodyField, update: nobodyField },
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Проставляется при публикации: +30 дней.',
        date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy HH:mm' },
      },
    },
    {
      name: 'expiryReminderSentAt',
      type: 'date',
      label: 'Напоминание о снятии отправлено',
      access: { read: isEditorOrAdminField, create: nobodyField, update: nobodyField },
      admin: { position: 'sidebar', readOnly: true, hidden: true },
    },
  ],
}
