import type { Access } from 'payload'

import { isEditorOrAdminUser, staffMaternityId } from './roles'

/**
 * editor и admin — всё; персонал роддома — только записи своего роддома
 * (поле `field`, по умолчанию `maternity`; для самой коллекции maternities — `'id'`).
 */
export const isOwnMaternityOrEditor =
  (field = 'maternity'): Access =>
  ({ req: { user } }) => {
    if (!user) return false
    if (isEditorOrAdminUser(user)) return true
    const maternity = staffMaternityId(user)
    if (maternity === null) return false
    return { [field]: { equals: maternity } }
  }

/**
 * Создание записи, привязанной к роддому: editor/admin или персонал с назначенным роддомом.
 * Роддом в данных принудительно подставляет хук enforceStaffMaternity.
 */
export const canCreateForOwnMaternity: Access = ({ req: { user }, data }) => {
  if (!user) return false
  if (isEditorOrAdminUser(user)) return true
  const maternity = staffMaternityId(user)
  if (maternity === null) return false
  const requested = data?.maternity
  if (requested === undefined || requested === null) return true
  const requestedId = typeof requested === 'object' ? requested.id : requested
  return String(requestedId) === String(maternity)
}
