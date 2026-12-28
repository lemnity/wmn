/**
 * `pnpm db:reset` — только для локальной разработки: удаляет все таблицы,
 * накатывает миграции с нуля (migrate:fresh) и запускает сид.
 * Отказывается работать при NODE_ENV=production и если DATABASE_URL смотрит не на эту машину.
 */
import { isLocalDatabaseUrl } from './helpers'

if (process.env.NODE_ENV === 'production') {
  console.error('db:reset запрещён при NODE_ENV=production.')
  process.exit(1)
}
if (!isLocalDatabaseUrl(process.env.DATABASE_URL)) {
  console.error('db:reset работает только с локальной БД: DATABASE_URL должен указывать на localhost или 127.0.0.1.')
  process.exit(1)
}

// Схему создают миграции, а не dev-push: иначе в payload_migrations появится запись «dev»
// и следующий `payload migrate` начнёт задавать вопросы.
process.env.PAYLOAD_MIGRATING = 'true'

try {
  const { default: config } = await import('@payload-config')
  const { getPayload } = await import('payload')
  const { countAll, seed } = await import('./seed')

  const payload = await getPayload({ config })
  await payload.db.migrateFresh({ forceAcceptWarning: true })
  const stats = await seed(payload)
  console.log('\nИзменения (создано / обновлено / удалено):')
  console.table(stats)
  console.log('Документов в коллекциях:')
  console.table(await countAll(payload))
  await payload.destroy()
  process.exit(0)
} catch (error) {
  console.error('db:reset завершился с ошибкой:', error)
  process.exit(1)
}
