import type { Access, FieldAccess } from 'payload'

export const anyone: Access = () => true

export const nobody: Access = () => false

export const isLoggedIn: Access = ({ req: { user } }) => Boolean(user)

export const isLoggedInField: FieldAccess = ({ req: { user } }) => Boolean(user)

export const nobodyField: FieldAccess = () => false
