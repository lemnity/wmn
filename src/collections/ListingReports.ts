import type { CollectionConfig } from 'payload'

import { isLoggedIn } from '@/access/common'
import { isAdmin, isAdminField } from '@/access/isAdmin'
import { isEditorOrAdmin, isEditorOrAdminField } from '@/access/isEditorOrAdmin'
import { hiddenUnlessEditor } from '@/access/roles'
import { preventDuplicate } from '@/hooks/preventDuplicate'
import { setOwner } from '@/hooks/setOwner'

import { GROUPS } from './shared/options'

export const ListingReports: CollectionConfig = {
  slug: 'listing-reports',
  labels: { singular: 'Жалоба на объявление', plural: 'Жалобы на объявления' },
  admin: {
    group: GROUPS.community,
    defaultColumns: ['listing', 'reason', 'resolved', 'createdAt'],
    hidden: hiddenUnlessEditor,
  },
  defaultSort: '-createdAt',
  access: {
    read: isEditorOrAdmin,
    create: isLoggedIn,
    update: isEditorOrAdmin,
    delete: isAdmin,
  },
  hooks: {
    beforeChange: [
      setOwner('reporter'),
      preventDuplicate('listing-reports', ['reporter', 'listing'], 'Вы уже пожаловались на это объявление.'),
    ],
  },
  fields: [
    { name: 'listing', type: 'relationship', relationTo: 'listings', label: 'Объявление', required: true, index: true },
    {
      name: 'reporter',
      type: 'relationship',
      relationTo: 'users',
      label: 'Кто пожаловался',
      access: { update: isAdminField },
      admin: { readOnly: true },
    },
    {
      name: 'reason',
      type: 'select',
      label: 'Причина',
      required: true,
      options: [
        { label: 'Запрещённый товар', value: 'forbidden_item' },
        { label: 'Мошенничество', value: 'fraud' },
        { label: 'Спам или реклама', value: 'spam' },
        { label: 'Оскорбления', value: 'offensive' },
        { label: 'Другое', value: 'other' },
      ],
    },
    { name: 'comment', type: 'textarea', label: 'Комментарий', maxLength: 1000 },
    {
      name: 'resolved',
      type: 'checkbox',
      label: 'Рассмотрена',
      defaultValue: false,
      index: true,
      access: { create: isEditorOrAdminField, update: isEditorOrAdminField },
      admin: { position: 'sidebar' },
    },
  ],
}
