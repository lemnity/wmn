import { postgresAdapter } from '@payloadcms/db-postgres'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { ru } from 'payload/i18n/ru'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Accesses } from './collections/Accesses'
import { AiQuotas } from './collections/AiQuotas'
import { BagItems } from './collections/BagItems'
import { Consents } from './collections/Consents'
import { DailyTasks } from './collections/DailyTasks'
import { DailyTips } from './collections/DailyTips'
import { DiaryEntries } from './collections/DiaryEntries'
import { LabDocuments } from './collections/LabDocuments'
import { LabValues } from './collections/LabValues'
import { EventRegistrations } from './collections/EventRegistrations'
import { Events } from './collections/Events'
import { ExcursionRequests } from './collections/ExcursionRequests'
import { Excursions } from './collections/Excursions'
import { ListingReports } from './collections/ListingReports'
import { Listings } from './collections/Listings'
import { LoginCodes } from './collections/LoginCodes'
import { Maternities } from './collections/Maternities'
import { Media } from './collections/Media'
import { MediaContent } from './collections/MediaContent'
import { NotificationChannels } from './collections/NotificationChannels'
import { Payments } from './collections/Payments'
import { PregnancyWeeks } from './collections/PregnancyWeeks'
import { RedFlags } from './collections/RedFlags'
import { SpecialistApplications } from './collections/SpecialistApplications'
import { SpecialistBookings } from './collections/SpecialistBookings'
import { SpecialistSlots } from './collections/SpecialistSlots'
import { Specialists } from './collections/Specialists'
import { SupportContacts } from './collections/SupportContacts'
import { TaskCompletions } from './collections/TaskCompletions'
import { Users } from './collections/Users'
import { WashingPeriods } from './collections/WashingPeriods'

const filename = fileURLToPath(import.meta.url)

/**
 * Почта (коды входа и уведомления) по SMTP из окружения; локально — Mailpit.
 * Без SMTP_HOST адаптер не подключаем: иначе nodemailer молча создал бы тестовый ящик Ethereal
 * во внешнем сервисе. Тогда Payload только пишет в лог, что письмо не отправлено.
 */
const smtpPort = Number(process.env.SMTP_PORT || 587)
const email = process.env.SMTP_HOST
  ? nodemailerAdapter({
      defaultFromAddress: process.env.SMTP_FROM || 'no-reply@example.local',
      defaultFromName: 'Мама рядом',
      transportOptions: {
        host: process.env.SMTP_HOST,
        port: smtpPort,
        // 465 — неявный TLS; на 587 nodemailer сам поднимет STARTTLS, если сервер его предлагает.
        secure: smtpPort === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' } : undefined,
      },
    })
  : undefined
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: ' — админка',
    },
  },
  i18n: {
    fallbackLanguage: 'ru',
    supportedLanguages: { ru },
  },
  collections: [
    // Роддома
    Maternities,
    WashingPeriods,
    Excursions,
    ExcursionRequests,
    // Контент
    Events,
    EventRegistrations,
    PregnancyWeeks,
    DailyTasks,
    DailyTips,
    RedFlags,
    BagItems,
    SupportContacts,
    MediaContent,
    Media,
    // Пользователи
    Users,
    Consents,
    DiaryEntries,
    LabDocuments,
    LabValues,
    TaskCompletions,
    NotificationChannels,
    // Сообщество
    Listings,
    ListingReports,
    Specialists,
    SpecialistSlots,
    SpecialistBookings,
    SpecialistApplications,
    // Платежи
    Payments,
    Accesses,
    // Служебное
    LoginCodes,
    AiQuotas,
  ],
  editor: lexicalEditor(),
  email,
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  sharp,
  upload: {
    limits: {
      fileSize: 10 * 1024 * 1024, // 10 МБ
    },
  },
  plugins: [],
})
