import type { CollectionConfig } from 'payload'

import { anyone } from '@/access/common'
import { isEditorOrAdmin, isEditorOrAdminField } from '@/access/isEditorOrAdmin'
import { isOwnMaternityOrEditor } from '@/access/isOwnMaternityOrEditor'
import { updateContentUpdatedAt } from '@/hooks/maternityContent'

import { DISTRICT_OPTIONS, GROUPS, isValidUrl } from './shared/options'

export const Maternities: CollectionConfig = {
  slug: 'maternities',
  labels: { singular: 'Роддом', plural: 'Роддома' },
  admin: {
    group: GROUPS.maternities,
    useAsTitle: 'name',
    defaultColumns: ['name', 'district', 'contentUpdatedAt'],
  },
  access: {
    read: anyone,
    create: isEditorOrAdmin,
    update: isOwnMaternityOrEditor('id'),
    delete: isEditorOrAdmin,
  },
  hooks: {
    beforeChange: [updateContentUpdatedAt],
  },
  fields: [
    { name: 'name', type: 'text', label: 'Название', required: true },
    {
      name: 'slug',
      type: 'text',
      label: 'Адрес страницы (slug)',
      required: true,
      unique: true,
      index: true,
      validate: (value: unknown) =>
        typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
          ? true
          : 'Только латиница в нижнем регистре, цифры и дефисы, например gkb-8',
      access: { update: isEditorOrAdminField },
      admin: { position: 'sidebar' },
    },
    {
      type: 'row',
      fields: [
        { name: 'address', type: 'text', label: 'Адрес', required: true },
        { name: 'district', type: 'select', label: 'Район', options: DISTRICT_OPTIONS, required: true, index: true },
      ],
    },
    {
      name: 'phones',
      type: 'array',
      label: 'Телефоны',
      labels: { singular: 'Телефон', plural: 'Телефоны' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', label: 'Назначение', admin: { placeholder: 'Приёмное отделение' } },
            { name: 'number', type: 'text', label: 'Номер', required: true, admin: { placeholder: '+7 351 000-00-00' } },
          ],
        },
        { name: 'isEmergency', type: 'checkbox', label: 'Для кнопки «Срочно»', defaultValue: false },
      ],
    },
    {
      name: 'services',
      type: 'select',
      label: 'Услуги и условия',
      hasMany: true,
      options: [
        { label: 'Партнёрские роды', value: 'partner_birth' },
        { label: 'Совместное пребывание', value: 'joint_stay' },
        { label: 'Семейная палата', value: 'family_room' },
        { label: 'Платные роды (контракт)', value: 'paid_contract' },
        { label: 'Роды по ОМС без направления', value: 'oms_no_referral' },
        { label: 'Эпидуральная анестезия', value: 'epidural' },
        { label: 'Вертикальные роды', value: 'vertical_birth' },
        { label: 'Реанимация новорождённых', value: 'nicu' },
        { label: 'Перинатальный центр', value: 'perinatal_center' },
      ],
    },
    {
      name: 'staffGallery',
      type: 'array',
      label: 'Галерея сотрудников',
      labels: { singular: 'Сотрудник', plural: 'Сотрудники' },
      fields: [
        { name: 'photo', type: 'upload', relationTo: 'media', label: 'Фото' },
        {
          type: 'row',
          fields: [
            { name: 'name', type: 'text', label: 'ФИО', required: true },
            { name: 'position', type: 'text', label: 'Должность' },
          ],
        },
      ],
    },
    {
      name: 'videoUrl',
      type: 'text',
      label: 'Видеоэкскурсия (ссылка Kinescope / VK Video)',
      validate: isValidUrl,
    },
    {
      name: 'contentUpdatedAt',
      type: 'date',
      label: 'Содержимое обновлено',
      access: { create: () => false, update: () => false },
      admin: {
        position: 'sidebar',
        readOnly: true,
        date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy HH:mm' },
      },
    },
  ],
}
