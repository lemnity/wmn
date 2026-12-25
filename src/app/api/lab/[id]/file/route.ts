import { getPayloadClient } from '@/data/payload'
import { readLabFile } from '@/data/lab'

/**
 * GET /api/lab/<id>/file — расшифрованный бланк, только владелице (docs/lab.md).
 * Чужой бланк, бланк без файла и отсутствующий — одинаково 404: не раскрываем, что он есть.
 * Editor и admin файл не получают — access коллекции пускает только владелицу.
 */
export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: request.headers })
  const noStore = { 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' }
  if (!user) return new Response(null, { status: 401, headers: noStore })

  const file = await readLabFile(payload, user, Number(id))
  if (!file) return new Response(null, { status: 404, headers: noStore })

  return new Response(new Uint8Array(file.bytes), {
    status: 200,
    headers: {
      ...noStore,
      'content-type': file.mime,
      'content-length': String(file.bytes.length),
      // Имя файла нейтральное: в загрузках телефона не должно быть «анализы» и дат.
      'content-disposition': `inline; filename="document-${Number(id)}.${file.mime === 'application/pdf' ? 'pdf' : 'jpg'}"`,
      'referrer-policy': 'no-referrer',
    },
  })
}
