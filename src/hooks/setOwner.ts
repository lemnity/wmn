import type { CollectionBeforeChangeHook } from 'payload'

import { isAdminUser } from '@/access/roles'

/**
 * При создании проставляет владельца записи (поле `field`) = текущий пользователь.
 * admin может создать запись от имени другого пользователя; запросы без пользователя
 * (серверные, overrideAccess) не трогаются.
 */
export const setOwner =
  (field = 'user'): CollectionBeforeChangeHook =>
  ({ data, operation, req: { user } }) => {
    if (operation !== 'create' || !user) return data
    if (isAdminUser(user) && data[field]) return data
    return { ...data, [field]: user.id }
  }
