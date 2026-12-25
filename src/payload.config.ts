import { postgresAdapter } from '@payloadcms/db-postgres'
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
import { SupportContacts } from './collections/SupportContacts'
import { TaskCompletions } from './collections/TaskCompletions'
import { Users } from './collections/Users'
import { WashingPeriods } from './collections/WashingPeriods'

const filename = fileURLToPath(import.meta.url)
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
    TaskCompletions,
    NotificationChannels,
    // Сообщество
    Listings,
    ListingReports,
    // Платежи
    Payments,
    Accesses,
    // Служебное
    LoginCodes,
    AiQuotas,
  ],
  editor: lexicalEditor(),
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
