import sharp from 'sharp'

import { LISTING_PHOTO_TYPES, MAX_LISTING_PHOTO_BYTES } from './options'

/**
 * Подготовка фото объявления до сохранения. Модуль только для сервера.
 *
 * Главное — убрать EXIF: в нём бывает геолокация дома. sharp по умолчанию не переносит метаданные
 * (EXIF, XMP, IPTC, ICC-комментарии) в выходной файл, если не вызвать withMetadata/keepExif.
 * `.rotate()` без аргументов поворачивает картинку по EXIF-ориентации, после чего сама метка
 * тоже исчезает. Дальше Payload (коллекция media: withMetadata: false + formatOptions) ещё раз
 * перекодирует файл в webp — это второй, независимый рубеж.
 */

export class ListingPhotoError extends Error {
  constructor(public code: 'bad_type' | 'too_large' | 'broken') {
    super(code)
  }
}

export async function prepareListingPhoto(input: Buffer, mimeType: string): Promise<Buffer> {
  if (!(LISTING_PHOTO_TYPES as readonly string[]).includes(mimeType))
    throw new ListingPhotoError('bad_type')
  if (input.byteLength > MAX_LISTING_PHOTO_BYTES) throw new ListingPhotoError('too_large')
  try {
    return await sharp(input, { failOn: 'error', limitInputPixels: 50_000_000 })
      .rotate()
      .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 88 })
      .toBuffer()
  } catch {
    throw new ListingPhotoError('broken')
  }
}
