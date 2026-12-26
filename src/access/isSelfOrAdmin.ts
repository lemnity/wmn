import type { Access } from 'payload'

import { isAdminUser, isEditorOrAdminUser } from './roles'

/**
 * Владелица записи (поле `field`, по умолчанию `user`) или admin.
 * Для коллекции users передайте `'id'`.
 */
export const isSelfOrAdmin =
  (field = 'user'): Access =>
  ({ req: { user } }) => {
    if (!user) return false
    if (isAdminUser(user)) return true
    return { [field]: { equals: user.id } }
  }

/** Только владелица записи — без исключений для admin и editor (дневник). */
export const isSelf =
  (field = 'user'): Access =>
  ({ req: { user } }) => {
    if (!user) return false
    return { [field]: { equals: user.id } }
  }

/** Владелица записи, editor или admin. */
export const isSelfOrEditor =
  (field = 'user'): Access =>
  ({ req: { user } }) => {
    if (!user) return false
    if (isEditorOrAdminUser(user)) return true
    return { [field]: { equals: user.id } }
  }
