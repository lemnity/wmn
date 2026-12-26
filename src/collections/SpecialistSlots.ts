import type { CollectionConfig } from 'payload'

import { anyone } from '@/access/common'
import { isEditorOrAdmin } from '@/access/isEditorOrAdmin'
import { hiddenUnlessEditor } from '@/access/roles'
import { prepareSpecialistSlot } from '@/hooks/specialistBookings'
import { FORMATS } from '@/lib/specialists/specializations'

import { GROUPS } from './shared/options'

/**
 * Окна для онлайн-записи к специалисту (screens.md 3.27, «Записаться»).
 * Слот — одно время приёма на одну пользовательницу; занятость считается по specialist-bookings.
 * Читают все (это только время), заводит и правит редакция.
 */
export const SpecialistSlots: CollectionConfig = {
  slug: 'specialist-slots',
  labels: { singular: 'Окно записи к специалисту', plural: 'Окна записи к специалистам' },
  admin: {
    group: GROUPS.community,
    defaultColumns: ['specialist', 'startsAt', 'format', 'blocked'],
    hidden: hiddenUnlessEditor,
    description:
      'Время, на которое пользовательница может записаться к специалисту. Одно окно — одна запись. ' +
      '«Закрыто» — окно видно как занятое (например, специалист заболел).',
    pagination: { defaultLimit: 50 },
  },
  defaultSort: 'startsAt',
  access: {
    read: anyone,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  hooks: {
    beforeChange: [prepareSpecialistSlot],
  },
  fields: [
    {
      name: 'specialist',
      type: 'relationship',
      relationTo: 'specialists',
      label: 'Специалист',
      required: true,
      index: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'startsAt',
          type: 'date',
          label: 'Дата и время',
          required: true,
          index: true,
          admin: { date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy HH:mm' } },
        },
        {
          name: 'durationMinutes',
          type: 'number',
          label: 'Длительность, мин',
          required: true,
          defaultValue: 60,
          min: 15,
          max: 480,
          admin: { step: 15 },
        },
      ],
    },
    {
      name: 'format',
      type: 'select',
      label: 'Формат приёма',
      required: true,
      options: FORMATS.map((f) => ({ label: f.label, value: f.value })),
      admin: { description: 'Из форматов, указанных в карточке специалиста.' },
    },
    {
      name: 'blocked',
      type: 'checkbox',
      label: 'Закрыто для записи',
      defaultValue: false,
      admin: { position: 'sidebar' },
    },
  ],
}
