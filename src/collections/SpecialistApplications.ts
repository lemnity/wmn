import type { CollectionConfig } from 'payload'

import { anyone, nobodyField } from '@/access/common'
import { isAdminField } from '@/access/isAdmin'
import { isEditorOrAdmin, isEditorOrAdminField } from '@/access/isEditorOrAdmin'
import { hiddenUnlessEditor } from '@/access/roles'
import {
  notifySpecialistApplication,
  prepareSpecialistApplication,
} from '@/hooks/specialistApplications'
import { SPECIALIZATIONS } from '@/lib/specialists/specializations'

import { GROUPS } from './shared/options'

/**
 * Заявки «Хочу в каталог» (/specialisty/zayavka). Подать может кто угодно, в том числе гость;
 * читает и разбирает только редакция. Документы через форму не принимаем — редакция запрашивает их
 * лично и после проверки сама заводит карточку в «Специалистах».
 */
export const SpecialistApplications: CollectionConfig = {
  slug: 'specialist-applications',
  labels: { singular: 'Заявка специалиста', plural: 'Заявки специалистов' },
  admin: {
    group: GROUPS.community,
    useAsTitle: 'name',
    defaultColumns: ['name', 'specializations', 'status', 'createdAt'],
    hidden: hiddenUnlessEditor,
    description:
      'Свяжитесь со специалистом, попросите показать документы об образовании (лично или по видеосвязи) ' +
      'и только потом создайте карточку в «Специалистах» с датой проверки. Документы в приложение не загружаем.',
  },
  defaultSort: '-createdAt',
  access: {
    read: isEditorOrAdmin,
    create: anyone,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  hooks: {
    beforeChange: [prepareSpecialistApplication],
    afterChange: [notifySpecialistApplication],
  },
  fields: [
    { name: 'name', type: 'text', label: 'Имя', required: true, maxLength: 120 },
    {
      name: 'specializations',
      type: 'select',
      label: 'Направления',
      hasMany: true,
      required: true,
      options: SPECIALIZATIONS.map((s) => ({ label: s.label, value: s.value })),
    },
    {
      type: 'row',
      fields: [
        { name: 'phone', type: 'text', label: 'Телефон', maxLength: 40 },
        { name: 'email', type: 'email', label: 'Email' },
      ],
    },
    { name: 'about', type: 'textarea', label: 'О себе', maxLength: 3000 },
    {
      name: 'status',
      type: 'select',
      label: 'Статус',
      required: true,
      defaultValue: 'new',
      index: true,
      options: [
        { label: 'Новая', value: 'new' },
        { label: 'Связались, ждём документы', value: 'in_review' },
        { label: 'Добавлен в каталог', value: 'accepted' },
        { label: 'Отказ', value: 'rejected' },
      ],
      access: { create: isEditorOrAdminField },
      admin: { position: 'sidebar' },
    },
    {
      name: 'editorNote',
      type: 'textarea',
      label: 'Заметка редакции',
      access: { create: isEditorOrAdminField },
      admin: { position: 'sidebar' },
    },
    {
      name: 'consentAt',
      type: 'date',
      label: 'Согласие на обработку ПДн',
      access: { update: nobodyField },
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Когда заявитель дал согласие (ставит сервер).',
        date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy HH:mm' },
      },
    },
    {
      name: 'ipHash',
      type: 'text',
      label: 'Хэш IP (для ограничения частоты)',
      index: true,
      access: { read: isAdminField, create: nobodyField, update: nobodyField },
      admin: { hidden: true },
    },
  ],
}
