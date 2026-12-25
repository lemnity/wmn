import type { CollectionConfig } from 'payload'

import { anyone } from '@/access/common'
import { isEditorOrAdmin } from '@/access/isEditorOrAdmin'
import { hiddenUnlessEditor } from '@/access/roles'

import { GROUPS, isValidUrl } from './shared/options'

export const Events: CollectionConfig = {
  slug: 'events',
  labels: { singular: 'Мероприятие', plural: 'Мероприятия' },
  admin: {
    group: GROUPS.content,
    useAsTitle: 'title',
    defaultColumns: ['title', 'type', 'startsAt', 'price'],
    hidden: hiddenUnlessEditor,
  },
  defaultSort: 'startsAt',
  access: {
    read: anyone,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  fields: [
    { name: 'title', type: 'text', label: 'Название', required: true },
    {
      name: 'type',
      type: 'select',
      label: 'Тип',
      required: true,
      index: true,
      options: [
        { label: 'Лекция', value: 'lecture' },
        { label: 'Курс', value: 'course' },
        { label: 'Мастер-класс', value: 'masterclass' },
        { label: 'Вебинар', value: 'webinar' },
        { label: 'Форум', value: 'forum' },
        { label: 'Беременный тур', value: 'tour' },
      ],
    },
    { name: 'description', type: 'textarea', label: 'Описание' },
    {
      type: 'row',
      fields: [
        {
          name: 'startsAt',
          type: 'date',
          label: 'Начало',
          required: true,
          index: true,
          admin: { date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy HH:mm' } },
        },
        { name: 'place', type: 'text', label: 'Место', required: true },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'price',
          type: 'number',
          label: 'Цена, ₽',
          min: 0,
          defaultValue: 0,
          admin: { description: '0 — бесплатно' },
        },
        { name: 'capacity', type: 'number', label: 'Мест', min: 1, admin: { description: 'Пусто — без ограничений' } },
      ],
    },
    {
      name: 'accessDiscountPercent',
      type: 'number',
      label: 'Скидка с «Доступом до родов», %',
      min: 0,
      max: 100,
    },
    {
      name: 'maternity',
      type: 'relationship',
      relationTo: 'maternities',
      label: 'Роддом (если проходит в роддоме)',
      index: true,
    },
    { name: 'externalUrl', type: 'text', label: 'Ссылка на страницу мероприятия', validate: isValidUrl },
  ],
}
