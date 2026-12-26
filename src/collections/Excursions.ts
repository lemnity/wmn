import type { CollectionConfig } from 'payload'

import { anyone } from '@/access/common'
import { canCreateForOwnMaternity, isOwnMaternityOrEditor } from '@/access/isOwnMaternityOrEditor'
import { enforceStaffMaternity } from '@/hooks/enforceStaffMaternity'
import { touchMaternityAfterChange, touchMaternityAfterDelete } from '@/hooks/maternityContent'

import { GROUPS } from './shared/options'

export const Excursions: CollectionConfig = {
  slug: 'excursions',
  labels: { singular: 'Экскурсия', plural: 'Экскурсии' },
  admin: {
    group: GROUPS.maternities,
    defaultColumns: ['maternity', 'startsAt', 'capacity'],
  },
  defaultSort: 'startsAt',
  access: {
    read: anyone,
    create: canCreateForOwnMaternity,
    update: isOwnMaternityOrEditor(),
    delete: isOwnMaternityOrEditor(),
  },
  hooks: {
    beforeChange: [enforceStaffMaternity],
    afterChange: [touchMaternityAfterChange],
    afterDelete: [touchMaternityAfterDelete],
  },
  fields: [
    { name: 'maternity', type: 'relationship', relationTo: 'maternities', label: 'Роддом', required: true, index: true },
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
        { name: 'capacity', type: 'number', label: 'Мест', required: true, min: 1, admin: { step: 1 } },
      ],
    },
    { name: 'note', type: 'textarea', label: 'Комментарий (где встречаемся, что взять)' },
  ],
}
