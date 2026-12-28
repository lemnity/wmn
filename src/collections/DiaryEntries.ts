import type { CollectionConfig } from 'payload'

import { isLoggedIn, nobodyField } from '@/access/common'
import { isSelf } from '@/access/isSelfOrAdmin'
import { localToday } from '@/lib/pregnancy'
import { decryptDiaryBody, encryptDiaryBody, setDiaryPhaseAndWeek } from '@/hooks/diary'
import { setOwner } from '@/hooks/setOwner'

import { GROUPS, phaseField, validateWeekForPhase } from './shared/options'

/**
 * Дневник. Доступ только владелице — ни editor, ни admin текст не читают.
 * Текст хранится только в зашифрованном виде (AES-256-GCM, src/lib/crypto).
 */
export const DiaryEntries: CollectionConfig = {
  slug: 'diary-entries',
  labels: { singular: 'Запись дневника', plural: 'Дневник' },
  admin: {
    group: GROUPS.users,
    hidden: true,
  },
  defaultSort: '-date',
  access: {
    read: isSelf(),
    create: isLoggedIn,
    update: isSelf(),
    delete: isSelf(),
  },
  hooks: {
    // Порядок важен: владелица → этап и неделя → шифрование.
    beforeChange: [setOwner('user'), setDiaryPhaseAndWeek, encryptDiaryBody],
    afterRead: [decryptDiaryBody],
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      label: 'Владелица',
      required: true,
      index: true,
      access: { update: nobodyField },
    },
    {
      name: 'date',
      type: 'date',
      label: 'Дата',
      required: true,
      index: true,
      defaultValue: () => localToday().toISOString(),
      admin: { date: { pickerAppearance: 'dayOnly' } },
    },
    phaseField({
      access: { create: nobodyField, update: nobodyField },
      admin: { readOnly: true, description: 'Проставляется автоматически по профилю.' },
    }),
    {
      name: 'week',
      type: 'number',
      label: 'Неделя',
      min: 1,
      max: 42,
      validate: validateWeekForPhase,
      access: { create: nobodyField, update: nobodyField },
      admin: { readOnly: true, description: 'Считается автоматически по ПДР или дате родов.' },
    },
    {
      name: 'body',
      type: 'textarea',
      label: 'Текст',
      virtual: true,
      admin: { description: 'Не хранится в открытом виде: шифруется перед сохранением.' },
    },
    {
      name: 'bodyEncrypted',
      type: 'text',
      label: 'Текст (зашифрован)',
      access: { create: nobodyField, update: nobodyField },
      admin: { hidden: true, disableListColumn: true, disableListFilter: true },
    },
    {
      name: 'mood',
      type: 'select',
      label: 'Настроение',
      options: [
        { label: 'Отлично', value: 'great' },
        { label: 'Хорошо', value: 'good' },
        { label: 'Нормально', value: 'ok' },
        { label: 'Тревожно', value: 'anxious' },
        { label: 'Плохо', value: 'bad' },
      ],
    },
    {
      name: 'askDoctor',
      type: 'checkbox',
      label: 'Спросить врача',
      defaultValue: false,
      index: true,
    },
  ],
}
