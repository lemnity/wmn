import type { Access, CollectionConfig, Where } from 'payload'

import { isEditorOrAdmin, isEditorOrAdminField } from '@/access/isEditorOrAdmin'
import { hiddenUnlessEditor, isEditorOrAdminUser } from '@/access/roles'
import { canReadSpecialistContacts, prepareSpecialist } from '@/hooks/specialists'
import { FORMATS, SPECIALIZATIONS } from '@/lib/specialists/specializations'

import { DISTRICT_OPTIONS, GROUPS, isValidUrl } from './shared/options'

/** Гости и пользовательницы видят только опубликованные карточки с проверенными документами. */
const readSpecialists: Access = ({ req: { user } }) => {
  if (isEditorOrAdminUser(user)) return true
  const visible: Where = {
    and: [{ status: { equals: 'published' } }, { verifiedAt: { exists: true } }],
  }
  return visible
}

/**
 * Каталог помогающих специалистов (PRD 5.3.2, screens.md 3.26–3.29).
 * Карточку видят все; контакты — только с «Доступом до родов» (field access, см. hooks/specialists).
 * Добавляет редакция после личной проверки документов; заявки — в specialist-applications.
 */
export const Specialists: CollectionConfig = {
  slug: 'specialists',
  labels: { singular: 'Специалист', plural: 'Специалисты' },
  admin: {
    group: GROUPS.community,
    useAsTitle: 'name',
    defaultColumns: ['name', 'specializations', 'status', 'verifiedAt', 'isSponsored'],
    hidden: hiddenUnlessEditor,
    listSearchableFields: ['name', 'slug'],
    description:
      'Специалисты каталога не оказывают медицинскую помощь. Не размещаем: медицинский массаж, психотерапевтов, ' +
      'врачей и акушерок с медицинскими услугами (нужна лицензия). Отзывы и рейтинги в MVP не публикуем. ' +
      'Публикация — только после проверки документов (дата проверки обязательна).',
  },
  defaultSort: 'name',
  access: {
    read: readSpecialists,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  hooks: {
    beforeChange: [prepareSpecialist],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      label: 'Имя',
      required: true,
      maxLength: 120,
      admin: { description: 'Как хочет представляться специалист: «Ирина Соколова» или «Ирина».' },
    },
    {
      name: 'slug',
      type: 'text',
      label: 'Адрес страницы (slug)',
      required: true,
      unique: true,
      index: true,
      validate: (value: unknown) =>
        typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
          ? true
          : 'Только латиница в нижнем регистре, цифры и дефисы, например irina-doula',
      admin: { position: 'sidebar' },
    },
    {
      name: 'specializations',
      type: 'select',
      label: 'Направления',
      hasMany: true,
      required: true,
      index: true,
      options: SPECIALIZATIONS.map((s) => ({ label: s.label, value: s.value })),
      admin: {
        description:
          'Психолог — не психотерапевт: психотерапию и диагнозы в каталоге не размещаем. ' +
          'Массаж — только немедицинский (общий, расслабляющий, для беременных без медицинских показаний).',
      },
    },
    {
      name: 'massageNonMedical',
      type: 'checkbox',
      label: 'Немедицинский массаж, обучение подтверждено',
      defaultValue: false,
      admin: {
        condition: (data) =>
          Array.isArray(data?.specializations) && data.specializations.includes('massage'),
        description:
          'Обязательно для публикации с направлением «Массаж»: специалист не делает лечебный массаж, ' +
          'редакция видела документ об обучении.',
      },
    },
    {
      name: 'about',
      type: 'textarea',
      label: 'О себе',
      required: true,
      maxLength: 3000,
      admin: {
        description:
          'Чем помогает, с какими запросами работает. Без обещаний вылечить и без медицинских терминов.',
      },
    },
    {
      name: 'education',
      type: 'textarea',
      label: 'Образование и сертификаты',
      maxLength: 3000,
      admin: { description: 'Что подтверждено документами: учебное заведение, курс, год.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'experienceYears',
          type: 'number',
          label: 'Опыт, лет',
          min: 0,
          max: 60,
          admin: { step: 1 },
        },
        {
          name: 'priceFrom',
          type: 'text',
          label: 'Стоимость (необязательно)',
          maxLength: 80,
          admin: { placeholder: 'от 2 000 ₽ за встречу' },
        },
      ],
    },
    {
      name: 'districts',
      type: 'select',
      label: 'Районы',
      hasMany: true,
      index: true,
      options: DISTRICT_OPTIONS,
      admin: {
        description: 'Где принимает или куда выезжает. Для «только онлайн» можно не заполнять.',
      },
    },
    {
      name: 'formats',
      type: 'select',
      label: 'Формат работы',
      hasMany: true,
      index: true,
      options: FORMATS.map((f) => ({ label: f.label, value: f.value })),
    },
    {
      name: 'photo',
      type: 'upload',
      relationTo: 'media',
      label: 'Фото (необязательно)',
      admin: { description: 'Только с письменного согласия специалиста.' },
    },
    {
      name: 'contacts',
      type: 'group',
      label: 'Контакты',
      // Платная часть каталога: решает сервер, а не интерфейс (rules.md 3.3).
      access: { read: canReadSpecialistContacts },
      admin: {
        description:
          'Видят только пользовательницы с «Доступом до родов» (или все вошедшие при SPECIALISTS_CONTACTS_PAID=false).',
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'phone',
              type: 'text',
              label: 'Телефон',
              admin: { placeholder: '+7 351 000-00-00' },
            },
            {
              name: 'vk',
              type: 'text',
              label: 'ВКонтакте',
              admin: { placeholder: 'https://vk.com/…' },
            },
          ],
        },
        { name: 'website', type: 'text', label: 'Сайт', validate: isValidUrl },
      ],
    },
    // --- Проверка и публикация ---
    {
      name: 'status',
      type: 'select',
      label: 'Статус',
      required: true,
      defaultValue: 'draft',
      index: true,
      options: [
        { label: 'Черновик', value: 'draft' },
        { label: 'Опубликован', value: 'published' },
        { label: 'Скрыт', value: 'hidden' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'verifiedAt',
      type: 'date',
      label: 'Документы проверены',
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Дата, когда редакция проверила документы. Без неё карточка не публикуется.',
        date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' },
      },
    },
    {
      name: 'verifiedBy',
      type: 'relationship',
      relationTo: 'users',
      label: 'Проверил(а)',
      access: { read: isEditorOrAdminField },
      admin: {
        position: 'sidebar',
        description: 'Подставляется автоматически — тот, кто поставил дату проверки.',
      },
    },
    {
      name: 'verificationNote',
      type: 'textarea',
      label: 'Какие документы видели',
      access: { read: isEditorOrAdminField },
      admin: {
        position: 'sidebar',
        description:
          'Только для редакции. Сами документы не загружаем — смотрим лично или по видеосвязи.',
      },
    },
    {
      name: 'isSponsored',
      type: 'checkbox',
      label: 'Платное размещение (реклама)',
      defaultValue: false,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Карточка получит пометку «Реклама» (rules.md 7.2).',
      },
    },
    {
      name: 'adAdvertiser',
      type: 'text',
      label: 'Рекламодатель (ФИО/название, ИНН)',
      admin: {
        position: 'sidebar',
        condition: (data) => Boolean(data?.isSponsored),
        description: 'Для маркировки рекламы (38-ФЗ). Показывается под пометкой «Реклама».',
      },
    },
    {
      name: 'adErid',
      type: 'text',
      label: 'Токен ОРД (erid)',
      admin: {
        position: 'sidebar',
        condition: (data) => Boolean(data?.isSponsored),
        description: 'Заглушка: заполнится, когда подключим оператора рекламных данных.',
      },
    },
  ],
}
