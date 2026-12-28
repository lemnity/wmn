import type { CollectionConfig } from 'payload'

import { nobody } from '@/access/common'
import { isAdmin } from '@/access/isAdmin'

import { GROUPS } from './shared/options'

/** Одноразовые коды входа (хэш HMAC-SHA256). Только сервер. */
export const LoginCodes: CollectionConfig = {
  slug: 'login-codes',
  labels: { singular: 'Код входа', plural: 'Коды входа' },
  admin: {
    group: GROUPS.service,
    hidden: true,
  },
  access: {
    read: isAdmin,
    create: nobody,
    update: nobody,
    delete: nobody,
  },
  fields: [
    { name: 'email', type: 'email', label: 'Email', required: true, index: true },
    { name: 'codeHash', type: 'text', label: 'Хэш кода', required: true },
    { name: 'expiresAt', type: 'date', label: 'Истекает', required: true, index: true },
    { name: 'attempts', type: 'number', label: 'Попыток', defaultValue: 0, min: 0, required: true },
    { name: 'ipHash', type: 'text', label: 'Хэш IP (для rate-limit)', index: true },
    { name: 'usedAt', type: 'date', label: 'Использован' },
  ],
}
