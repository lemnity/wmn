import { createLabDocument, validateDay } from '@/data/lab'
import { getPayloadClient } from '@/data/payload'
import { hasConsent } from '@/lib/auth/consents'
import { isSameOrigin, json } from '@/lib/auth/http'
import { isLabKind } from '@/lib/lab/indicators'
import { LAB_MAX_FILE_BYTES } from '@/lib/lab/prepareFile'
import type { User } from '@/payload-types'

/**
 * POST /api/lab/documents (multipart: file, takenAt, kind, lab?, note?) — загрузить бланк в личный архив.
 * Route handler, а не server action: у server actions лимит тела 1 МБ, а бланк — до 10 МБ.
 * Ответ: { id } или { error } с кодом для текста формы. Имя файла не сохраняем и не логируем.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: 'forbidden' }, 403)
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: request.headers })
  if (!user || user.collection !== 'users') return json({ error: 'unauthorized' }, 401)
  if (!(await hasConsent(payload, Number(user.id), 'health')))
    return json({ error: 'no_health_consent' }, 403)

  // Запас на поля формы и границы multipart.
  const length = Number(request.headers.get('content-length') ?? 0)
  if (length > LAB_MAX_FILE_BYTES + 64 * 1024) return json({ error: 'too_large' }, 413)

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return json({ error: 'invalid_input' }, 400)
  }
  const str = (k: string) => {
    const v = form.get(k)
    return typeof v === 'string' ? v : ''
  }
  const file = form.get('file')
  if (!(file instanceof Blob) || file.size === 0) return json({ error: 'no_file' }, 400)
  if (file.size > LAB_MAX_FILE_BYTES) return json({ error: 'too_large' }, 413)

  const takenAt = str('takenAt')
  if (validateDay(takenAt)) return json({ error: 'bad_date' }, 400)
  const kind = str('kind')

  try {
    const id = await createLabDocument(
      user as User,
      { takenAt, kind: isLabKind(kind) ? kind : 'other', lab: str('lab'), note: str('note') },
      Buffer.from(await file.arrayBuffer()),
    )
    return json({ id })
  } catch (error) {
    // Ошибку подготовки файла (LabFileError из хука) узнаём по сообщению: Payload может обернуть класс.
    const code = error instanceof Error ? error.message : ''
    if (code === 'too_large' || code === 'bad_type' || code === 'broken')
      return json({ error: code }, code === 'too_large' ? 413 : 400)
    payload.logger.error({
      msg: 'lab upload failed',
      userId: user.id,
      err: error instanceof Error ? error.message : 'unknown',
    })
    return json({ error: 'failed' }, 500)
  }
}
