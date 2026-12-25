/**
 * `pnpm seed` — идемпотентное заполнение БД вымышленными данными для разработки.
 * Запуск: `payload run src/seed/index.ts` (Payload сам подгружает .env и TypeScript).
 */
import config from '@payload-config'
import { getPayload } from 'payload'

import { countAll, seed } from './seed'

if (process.env.NODE_ENV === 'production') {
  console.error('Сид с тестовыми пользователями запрещён при NODE_ENV=production.')
  process.exit(1)
}

try {
  const payload = await getPayload({ config })
  const stats = await seed(payload)
  console.log('\nИзменения (создано / обновлено / удалено):')
  console.table(stats)
  console.log('Документов в коллекциях:')
  console.table(await countAll(payload))
  await payload.destroy()
  process.exit(0)
} catch (error) {
  console.error('Сид завершился с ошибкой:', error)
  process.exit(1)
}
