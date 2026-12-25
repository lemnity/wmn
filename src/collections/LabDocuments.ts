import type { CollectionConfig } from 'payload'

import { isLoggedIn, nobodyField } from '@/access/common'
import { isSelf } from '@/access/isSelfOrAdmin'
import {
  decryptLabDocument,
  deleteLabDocumentValues,
  encryptLabDocument,
  setLabPhaseAndWeek,
} from '@/hooks/lab'
import { setOwner } from '@/hooks/setOwner'
import { LAB_KINDS } from '@/lib/lab/indicators'

import { GROUPS, phaseField } from './shared/options'

/**
 * Бланки анализов («Мои анализы», PRD 5.3.1). Только владелица: ни editor, ни admin не читают,
 * в админке коллекция скрыта. Файл хранится зашифрованным (AES-256-GCM, LAB_ENCRYPTION_KEY)
 * в поле fileCipher — его не отдаёт ни REST, ни GraphQL; файл выдаёт только GET /api/lab/<id>/file.
 * Почему в БД, а не в upload-коллекции — docs/lab.md.
 */
export const LabDocuments: CollectionConfig = {
  slug: 'lab-documents',
  labels: { singular: 'Бланк анализа', plural: 'Бланки анализов' },
  admin: { group: GROUPS.users, hidden: true },
  defaultSort: '-takenAt',
  access: {
    read: isSelf(),
    create: isLoggedIn,
    update: isSelf(),
    delete: isSelf(),
  },
  hooks: {
    beforeChange: [setOwner('user'), setLabPhaseAndWeek, encryptLabDocument],
    afterRead: [decryptLabDocument],
    afterDelete: [deleteLabDocumentValues],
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
      name: 'takenAt',
      type: 'date',
      label: 'Дата сдачи',
      required: true,
      index: true,
      admin: { date: { pickerAppearance: 'dayOnly' } },
    },
    phaseField({ access: { create: nobodyField, update: nobodyField }, admin: { readOnly: true } }),
    {
      name: 'week',
      type: 'number',
      label: 'Неделя',
      min: 1,
      max: 42,
      access: { create: nobodyField, update: nobodyField },
      admin: { readOnly: true },
    },
    {
      name: 'kind',
      type: 'select',
      label: 'Тип',
      required: true,
      defaultValue: 'other',
      options: LAB_KINDS,
    },
    { name: 'lab', type: 'text', label: 'Лаборатория', maxLength: 120 },
    { name: 'note', type: 'textarea', label: 'Заметка', virtual: true, maxLength: 2000 },
    {
      name: 'noteEncrypted',
      type: 'text',
      label: 'Заметка (зашифрована)',
      // Чтение не закрываем на уровне поля: шифротекст снимает хук decryptLabDocument и наружу не отдаёт.
      access: { create: nobodyField, update: nobodyField },
      admin: { hidden: true },
    },
    {
      name: 'fileCipher',
      type: 'text',
      label: 'Файл (зашифрован)',
      // Без явного лимита Payload режет текст по defaultMaxTextLength (40 000 знаков).
      // 10 МБ в base64url ≈ 14 МБ + заголовок формата.
      maxLength: 15 * 1024 * 1024,
      access: { read: nobodyField, create: nobodyField, update: nobodyField },
      admin: { hidden: true, disableListColumn: true, disableListFilter: true },
    },
    {
      name: 'fileMime',
      type: 'select',
      label: 'Тип файла',
      options: [
        { label: 'Изображение JPEG', value: 'image/jpeg' },
        { label: 'PDF', value: 'application/pdf' },
      ],
      access: { create: nobodyField, update: nobodyField },
      admin: { readOnly: true },
    },
    {
      name: 'fileSize',
      type: 'number',
      label: 'Размер файла, байт',
      access: { create: nobodyField, update: nobodyField },
      admin: { readOnly: true },
    },
  ],
}
