import type { CollectionConfig } from 'payload'

import { anyone } from '@/access/common'
import { isEditorOrAdmin } from '@/access/isEditorOrAdmin'
import { hiddenUnlessEditor } from '@/access/roles'
import { fillEventSlug } from '@/hooks/events'
import { SLUG_RE } from '@/lib/events'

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
  hooks: { beforeValidate: [fillEventSlug] },
  access: {
    read: anyone,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  fields: [
    { name: 'title', type: 'text', label: 'Название', required: true },
    {
      // В БД без NOT NULL: старые записи получают slug при первом сохранении, новые — всегда (хук).
      name: 'slug',
      type: 'text',
      label: 'Адрес страницы (slug)',
      unique: true,
      index: true,
      validate: (value: unknown) =>
        value === null || value === undefined || value === '' || (typeof value === 'string' && SLUG_RE.test(value))
          ? true
          : 'Только латиница в нижнем регистре, цифры и дефисы, например lekciya-kak-vybrat-roddom',
      admin: { position: 'sidebar', description: 'Пусто — соберём из названия.' },
    },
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
    {
      name: 'audience',
      type: 'select',
      label: 'Для кого',
      required: true,
      defaultValue: 'all',
      options: [
        { label: 'Для всех', value: 'all' },
        { label: 'Подготовка к родам', value: 'pregnancy' },
        { label: 'После родов', value: 'postpartum' },
      ],
      admin: {
        position: 'sidebar',
        description: 'На этапе «После родов» события «Подготовка к родам» не показываем. В тихом режиме афиши нет.',
      },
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
    { name: 'isOnline', type: 'checkbox', label: 'Онлайн', defaultValue: false },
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
