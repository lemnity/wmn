import type { CollectionBeforeChangeHook } from 'payload'

import { staffMaternityId } from '@/access/roles'

/** Персонал роддома всегда пишет только в свой роддом — поле maternity подставляется принудительно. */
export const enforceStaffMaternity: CollectionBeforeChangeHook = ({ data, req: { user } }) => {
  const maternity = staffMaternityId(user)
  if (maternity === null) return data
  return { ...data, maternity }
}
