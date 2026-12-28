/**
 * Демо-портреты для вымышленных специалистов «(пример)» — временно, «потом почистим».
 *
 * Портреты сгенерированы нейросетью (thispersondoesnotexist.com) — это не реальные люди, согласие
 * не требуется. Файлы лежат в /.demo-photos/<slug>.jpg и НЕ коммитятся (.gitignore).
 *
 *   pnpm seed:photos          — загрузить в Media и привязать к специалистам (повторный запуск безопасен)
 *   pnpm seed:photos:remove   — отвязать и удалить эти файлы из Media
 *
 * Трогает только специалистов, чей slug оканчивается на «-primer», и только медиа с alt-меткой ниже.
 */
import fs from 'node:fs'
import path from 'node:path'

import config from '@payload-config'
import { getPayload } from 'payload'

const DIR = path.resolve(process.cwd(), '.demo-photos')
const MARK = 'Демо-портрет (сгенерирован, не реальный человек)'
const remove = process.argv.includes('--remove')

if (process.env.NODE_ENV === 'production') {
  console.error('Демо-фото запрещены при NODE_ENV=production.')
  process.exit(1)
}

const payload = await getPayload({ config })

try {
  const specialists = await payload.find({
    collection: 'specialists',
    where: { slug: { like: '-primer' } },
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })

  if (remove) {
    for (const sp of specialists.docs) {
      if (sp.photo) {
        await payload.update({
          collection: 'specialists',
          id: sp.id,
          data: { photo: null },
          overrideAccess: true,
        })
      }
    }
    const media = await payload.delete({
      collection: 'media',
      where: { alt: { like: MARK } },
      overrideAccess: true,
    })
    console.log(`Удалено демо-фото: ${media.docs.length}`)
  } else {
    let attached = 0
    for (const sp of specialists.docs) {
      const file = path.join(DIR, `${sp.slug}.jpg`)
      if (!fs.existsSync(file)) continue
      const alt = `${MARK}: ${sp.slug}`
      const existing = await payload.find({
        collection: 'media',
        where: { alt: { equals: alt } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      const mediaId =
        existing.docs[0]?.id ??
        (
          await payload.create({
            collection: 'media',
            data: { alt },
            filePath: file,
            overrideAccess: true,
          })
        ).id
      await payload.update({
        collection: 'specialists',
        id: sp.id,
        data: { photo: mediaId },
        overrideAccess: true,
      })
      attached++
    }
    console.log(`Демо-фото привязано: ${attached} из ${specialists.docs.length}`)
  }
  await payload.destroy()
  process.exit(0)
} catch (error) {
  console.error('Демо-фото: ошибка', error)
  process.exit(1)
}
