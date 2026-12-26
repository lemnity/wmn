import type { Access, FieldAccess } from 'payload'

import { isEditorOrAdminUser } from './roles'

export const isEditorOrAdmin: Access = ({ req: { user } }) => isEditorOrAdminUser(user)

export const isEditorOrAdminField: FieldAccess = ({ req: { user } }) => isEditorOrAdminUser(user)
