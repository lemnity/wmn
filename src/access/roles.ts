export const ROLES = ['user', 'maternity_staff', 'editor', 'admin'] as const
export type Role = (typeof ROLES)[number]

/** Подходит и для req.user (сервер), и для ClientUser (admin.hidden). */
type MaybeUser = object | null | undefined

const prop = (user: MaybeUser, key: 'role' | 'maternity'): unknown =>
  user ? (user as Record<string, unknown>)[key] : undefined

/** Идентификатор из связи: в зависимости от depth это id или заполненный объект. */
export const relId = (value: unknown): number | string | null => {
  if (value === null || value === undefined) return null
  if (typeof value === 'number' || typeof value === 'string') return value
  if (typeof value === 'object' && 'id' in value) {
    const id = (value as { id: unknown }).id
    if (typeof id === 'number' || typeof id === 'string') return id
  }
  return null
}

export const hasRole = (user: MaybeUser, ...roles: Role[]): boolean =>
  roles.includes(prop(user, 'role') as Role)

export const isAdminUser = (user: MaybeUser): boolean => hasRole(user, 'admin')

export const isEditorOrAdminUser = (user: MaybeUser): boolean => hasRole(user, 'editor', 'admin')

export const isStaffUser = (user: MaybeUser): boolean => hasRole(user, 'maternity_staff')

/** Роддом сотрудника (null, если пользователь не персонал или роддом не назначен). */
export const staffMaternityId = (user: MaybeUser): number | string | null =>
  isStaffUser(user) ? relId(prop(user, 'maternity')) : null

/** Для admin.hidden: скрыть коллекцию от всех, кроме редактора и администратора. */
export const hiddenUnlessEditor = ({ user }: { user: MaybeUser }): boolean =>
  !isEditorOrAdminUser(user)

/** Для admin.hidden: скрыть коллекцию от всех, кроме администратора. */
export const hiddenUnlessAdmin = ({ user }: { user: MaybeUser }): boolean => !isAdminUser(user)
