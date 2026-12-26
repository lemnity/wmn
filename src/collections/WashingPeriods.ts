import type { CollectionConfig } from 'payload'

import { anyone } from '@/access/common'
import { canCreateForOwnMaternity, isOwnMaternityOrEditor } from '@/access/isOwnMaternityOrEditor'
import { enforceStaffMaternity } from '@/hooks/enforceStaffMaternity'
import { touchMaternityAfterChange, touchMaternityAfterDelete } from '@/hooks/maternityContent'

import { GROUPS } from './shared/options'

export const WashingPeriods: CollectionConfig = {
  slug: 'washing-periods',
  labels: { singular: 'Санитарные дни', plural: 'Санитарные дни' },
  admin: {
    group: GROUPS.maternities,
    defaultColumns: ['maternity', 'startsAt', 'endsAt'],
  },
  defaultSort: '-startsAt',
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
          label: 'Начало',
          required: true,
          index: true,
          admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' } },
        },
        {
          name: 'endsAt',
          type: 'date',
          label: 'Окончание',
          required: true,
          validate: (value: unknown, { siblingData }: { siblingData: Record<string, unknown> }) => {
            if (!value) return 'Укажите дату окончания'
            const start = siblingData?.startsAt
            if (start && new Date(String(value)) < new Date(String(start))) {
              return 'Окончание не может быть раньше начала'
            }
            return true
          },
          admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' } },
        },
      ],
    },
    { name: 'note', type: 'textarea', label: 'Комментарий' },
  ],
}
