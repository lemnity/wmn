import sharp from 'sharp'

/**
 * Проверка и подготовка файла бланка перед шифрованием.
 * Тип определяем по сигнатуре байтов, а не по имени и Content-Type от браузера.
 * Фото: поворот по EXIF → удаление всех метаданных (геолокация, модель телефона; rules.md 2.7)
 * → уменьшение до 2400 px по длинной стороне → JPEG. PDF храним как есть.
 */

export const LAB_MAX_FILE_BYTES = 10 * 1024 * 1024
export const LAB_MAX_IMAGE_SIDE = 2400

export type LabMime = 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf'

export function sniffLabMime(buf: Buffer): LabMime | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg'
  if (
    buf.length >= 8 &&
    buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  )
    return 'image/png'
  if (
    buf.length >= 12 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  )
    return 'image/webp'
  if (buf.length >= 5 && buf.toString('ascii', 0, 5) === '%PDF-') return 'application/pdf'
  return null
}

export type PreparedLabFile = { bytes: Buffer; mime: 'image/jpeg' | 'application/pdf' }

export class LabFileError extends Error {
  constructor(public code: 'too_large' | 'bad_type' | 'broken') {
    super(code)
  }
}

export async function prepareLabFile(input: Buffer): Promise<PreparedLabFile> {
  if (input.length === 0) throw new LabFileError('broken')
  if (input.length > LAB_MAX_FILE_BYTES) throw new LabFileError('too_large')
  const mime = sniffLabMime(input)
  if (!mime) throw new LabFileError('bad_type')
  if (mime === 'application/pdf') return { bytes: input, mime }
  try {
    // sharp по умолчанию не переносит метаданные в результат; rotate() применяет ориентацию до удаления.
    const bytes = await sharp(input, { failOn: 'error', limitInputPixels: 80_000_000 })
      .rotate()
      .resize({
        width: LAB_MAX_IMAGE_SIDE,
        height: LAB_MAX_IMAGE_SIDE,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer()
    return { bytes, mime: 'image/jpeg' }
  } catch {
    throw new LabFileError('broken')
  }
}
