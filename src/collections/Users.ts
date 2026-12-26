import type { CollectionConfig } from 'payload'

import { localToday, utcDayNumber } from '@/lib/pregnancy'

import { isAdmin, isAdminField } from '@/access/isAdmin'
import { isSelfOrAdmin } from '@/access/isSelfOrAdmin'
import { hasRole, isEditorOrAdminUser } from '@/access/roles'
import { firstUserIsAdmin } from '@/hooks/firstUserIsAdmin'

import { GROUPS } from './shared/options'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Пользователь', plural: 'Пользователи' },
  auth: {
    // req.user.maternity — id, а не объект: на это опираются правила доступа персонала.
    depth: 0,
    tokenExpiration: 60 * 60 * 24 * 30,
    cookies: {
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
    },
  },
  admin: {
    group: GROUPS.users,
    useAsTitle: 'email',
    defaultColumns: ['email', 'name', 'role', 'maternity', 'createdAt'],
    hidden: ({ user }) => !isEditorOrAdminUser(user),
  },
  access: {
    // В админку — только персонал роддомов, редакторы и администраторы.
    admin: ({ req: { user } }) => hasRole(user, 'maternity_staff', 'editor', 'admin'),
    read: isSelfOrAdmin('id'),
    // Пользователи создаются сервером (вход по коду / VK ID) через Local API с overrideAccess.
    create: isAdmin,
    update: isSelfOrAdmin('id'),
    // Удаление аккаунта одной кнопкой (152-ФЗ).
    delete: isSelfOrAdmin('id'),
  },
  hooks: {
    beforeChange: [firstUserIsAdmin],
  },
  fields: [
    // email и пароль добавляет auth
    { name: 'name', type: 'text', label: 'Имя' },
    { name: 'city', type: 'text', label: 'Город', defaultValue: 'Челябинск' },
    {
      name: 'stage',
      type: 'select',
      label: 'Этап',
      required: true,
      defaultValue: 'pregnant',
      options: [
        { label: 'Жду малыша', value: 'pregnant' },
        { label: 'Уже родила', value: 'postpartum' },
      ],
    },
    {
      name: 'dueDate',
      type: 'date',
      label: 'ПДР (предполагаемая дата родов)',
      admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' } },
    },
    {
      name: 'birthDate',
      type: 'date',
      label: 'Дата родов',
      validate: (value: unknown, { siblingData }: { siblingData: Record<string, unknown> }) => {
        if (siblingData?.stage !== 'postpartum') return true
        if (!value) return 'Укажите дату родов — без неё не посчитать неделю после родов'
        // Сравниваем календарные дни по местному времени (rules.md 3.4): иначе с 00:00 до 05:00
        // по Челябинску сегодняшняя дата родов считалась бы «будущей»
        return utcDayNumber(new Date(String(value))) > utcDayNumber(localToday())
          ? 'Дата родов не может быть в будущем'
          : true
      },
      admin: {
        date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' },
        condition: (_, siblingData) => siblingData?.stage === 'postpartum',
      },
    },
    { name: 'phone', type: 'text', label: 'Телефон' },
    {
      name: 'vkId',
      type: 'text',
      label: 'VK ID',
      unique: true,
      index: true,
      access: { create: isAdminField, update: isAdminField },
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'preferredMaternity',
      type: 'relationship',
      relationTo: 'maternities',
      label: 'Выбранный роддом',
      admin: { description: 'Роддом, который выбрала пользовательница: «Срочно», предупреждение о санитарных днях.' },
    },
    {
      name: 'quietMode',
      type: 'checkbox',
      label: 'Тихий режим',
      defaultValue: false,
      admin: {
        description: 'Скрывает «Сегодня», неделю и доску, останавливает уведомления и автопродление.',
      },
    },
    {
      name: 'role',
      type: 'select',
      label: 'Роль',
      required: true,
      defaultValue: 'user',
      saveToJWT: true,
      options: [
        { label: 'Пользователь', value: 'user' },
        { label: 'Сотрудник роддома', value: 'maternity_staff' },
        { label: 'Редактор', value: 'editor' },
        { label: 'Администратор', value: 'admin' },
      ],
      access: { create: isAdminField, update: isAdminField },
      admin: { position: 'sidebar' },
    },
    {
      name: 'maternity',
      type: 'relationship',
      relationTo: 'maternities',
      label: 'Роддом сотрудника',
      saveToJWT: true,
      index: true,
      access: { create: isAdminField, update: isAdminField },
      admin: {
        position: 'sidebar',
        condition: (data) => data?.role === 'maternity_staff',
      },
    },
  ],
}
