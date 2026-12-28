import { revalidatePath } from 'next/cache'

import { createListing, ListingCreateError } from '@/data/listingCreate'
import { getPayloadClient } from '@/data/payload'
import { isSameOrigin, json } from '@/lib/auth/http'
import { MAX_LISTING_PHOTOS, MAX_LISTING_PHOTO_BYTES, parseListingInput } from '@/lib/listings/options'
import { ListingPhotoError, prepareListingPhoto } from '@/lib/listings/preparePhoto'
import type { User } from '@/payload-types'

/**
 * POST /api/obyavleniya (multipart: type, title, body, price?, category, district, contactKind,
 * contactValue, photos[] до 5) — разместить объявление. Route handler, а не server action:
 * у server actions лимит тела 1 МБ, а фото — до 10 МБ каждое. Не /api/listings — это REST Payload.
 * Каждое фото проходит prepareListingPhoto: EXIF (геолокация) удаляется до сохранения.
 * Ответ: { id } | { error, fields? }. Имена файлов не сохраняем и не логируем.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: 'forbidden' }, 403)
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: request.headers })
  if (!user || user.collection !== 'users') return json({ error: 'unauthorized' }, 401)
  if ((user as User).quietMode) return json({ error: 'quiet' }, 403)

  const length = Number(request.headers.get('content-length') ?? 0)
  if (length > MAX_LISTING_PHOTOS * MAX_LISTING_PHOTO_BYTES + 256 * 1024) return json({ error: 'too_large' }, 413)

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return json({ error: 'invalid_input' }, 400)
  }

  const raw: Record<string, string> = {}
  for (const key of ['type', 'title', 'body', 'price', 'category', 'district', 'contactKind', 'contactValue']) {
    const v = form.get(key)
    raw[key] = typeof v === 'string' ? v : ''
  }
  const parsed = parseListingInput(raw)
  if (!parsed.ok) return json({ error: 'invalid_input', fields: parsed.errors }, 400)

  const files = form.getAll('photos').filter((f): f is File => f instanceof Blob && f.size > 0)
  if (files.length > MAX_LISTING_PHOTOS) return json({ error: 'too_many_photos' }, 400)

  let photos: Buffer[]
  try {
    photos = await Promise.all(files.map(async (f) => prepareListingPhoto(Buffer.from(await f.arrayBuffer()), f.type)))
  } catch (err) {
    const code = err instanceof ListingPhotoError ? err.code : 'broken'
    return json({ error: `photo_${code}` }, code === 'too_large' ? 413 : 400)
  }

  try {
    const id = await createListing(user as User, parsed.data, photos)
    revalidatePath('/obyavleniya/moi')
    return json({ id })
  } catch (err) {
    if (err instanceof ListingCreateError && err.code === 'sell_limit') return json({ error: 'sell_limit' }, 409)
    payload.logger.error({ msg: 'listing create failed', userId: user.id, err: err instanceof Error ? err.message : 'unknown' })
    return json({ error: 'failed' }, 500)
  }
}
