// @vitest-environment node
// jose (подпись JWT) не принимает Uint8Array из jsdom — как в auth.int.spec.ts.
import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { GET as getFile } from '@/app/api/lab/[id]/file/route'
import { POST as uploadDocument } from '@/app/api/lab/documents/route'
import {
  createLabDocument,
  deleteLabDocument,
  giveLabOcrConsent,
  listLabValues,
  readLabFile,
  recognizeLabDocument,
  saveLabValues,
} from '@/data/lab'
import { deleteAccount } from '@/lib/auth/deleteAccount'
import type { LabOcrProvider } from '@/lib/gigachat/client'
import { decryptBytes } from '@/lib/lab/fileCrypto'
import { dueDateFromWeek, localToday } from '@/lib/pregnancy'
import { todayLocalDay } from '@/data/dates'
import config from '@/payload.config'
import type { User } from '@/payload-types'

// «Мои анализы» на живой БД. Пользовательницы временные; бланки — синтетические, без реальных данных.

let payload: Payload
const stamp = Date.now()
const created: number[] = []
let anna: User
let stranger: User
let editor: User
const passwords = new Map<number, string>()

async function makeUser(suffix: string, data: Partial<User> = {}): Promise<User> {
  const password = `pw-${stamp}-${suffix}`
  const user = await payload.create({
    collection: 'users',
    overrideAccess: true,
    data: {
      email: `lab-${suffix}-${stamp}@example.local`,
      password,
      role: 'user',
      stage: 'pregnant',
      ...data,
    },
  })
  created.push(user.id)
  passwords.set(user.id, password)
  for (const type of ['pd', 'health'] as const) {
    await payload.create({
      collection: 'consents',
      overrideAccess: true,
      data: { user: user.id, type, version: 'test' },
    })
  }
  return user
}

async function authHeaders(user: User): Promise<Headers> {
  const { token } = await payload.login({
    collection: 'users',
    data: { email: user.email, password: passwords.get(user.id)! },
  })
  return new Headers({ Authorization: `JWT ${token}` })
}

const pool = () => (payload.db as unknown as PostgresAdapter).pool

async function rawCipher(id: string): Promise<string> {
  const { rows } = await pool().query(
    'select file_cipher, note_encrypted from lab_documents where id = $1',
    [Number(id)],
  )
  return String(rows[0]?.file_cipher ?? '')
}

/** Синтетический бланк: SVG с вымышленными цифрами → PNG. */
async function syntheticBlank(): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"><rect width="600" height="300" fill="#fff"/>
    <text x="20" y="40" font-size="20">ПРИМЕР БЛАНКА (вымышленные данные)</text>
    <text x="20" y="90" font-size="18">Гемоглобин (HGB)  118  г/л  120-140</text></svg>`
  return sharp(Buffer.from(svg)).png().toBuffer()
}

const call = (id: string, headers?: Headers) =>
  getFile(new Request(`http://localhost/api/lab/${id}/file`, { headers }), {
    params: Promise.resolve({ id }),
  })

describe('«Мои анализы»', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    anna = await makeUser('anna', { dueDate: dueDateFromWeek(25, 1, localToday()).toISOString() })
    stranger = await makeUser('stranger', {
      dueDate: dueDateFromWeek(20, 1, localToday()).toISOString(),
    })
    editor = await makeUser('editor', { role: 'editor' })
  })

  afterAll(async () => {
    for (const id of created) {
      await payload.delete({
        collection: 'lab-values',
        where: { user: { equals: id } },
        overrideAccess: true,
      })
      await payload.delete({
        collection: 'lab-documents',
        where: { user: { equals: id } },
        overrideAccess: true,
      })
      await payload.delete({
        collection: 'diary-entries',
        where: { user: { equals: id } },
        overrideAccess: true,
      })
      await payload.delete({
        collection: 'consents',
        where: { user: { equals: id } },
        overrideAccess: true,
      })
      await payload.delete({
        collection: 'users',
        where: { id: { equals: id } },
        overrideAccess: true,
      })
    }
  })

  it('файл хранится только зашифрованным: в БД нет исходных байтов', async () => {
    const marker = 'SYNTHETIC-PDF-MARKER-0001'
    const pdf = Buffer.from(`%PDF-1.4\n% ${marker}\n1 0 obj << >> endobj\n%%EOF\n`)
    const id = await createLabDocument(
      anna,
      {
        takenAt: todayLocalDay(),
        kind: 'cbc',
        lab: 'Лаборатория (пример)',
        note: 'заметка-секрет',
      },
      pdf,
    )
    const stored = await rawCipher(id)
    expect(stored.startsWith('l1.')).toBe(true)
    expect(stored).not.toContain(marker)
    expect(stored).not.toContain(pdf.toString('base64').slice(0, 20))
    expect(stored).not.toContain(pdf.toString('base64url').slice(0, 20))
    expect(decryptBytes(stored).equals(pdf)).toBe(true)

    const { rows } = await pool().query('select note_encrypted from lab_documents where id = $1', [
      Number(id),
    ])
    expect(String(rows[0].note_encrypted)).not.toContain('заметка')

    // Фото: в хранилище нет ни PNG, ни JPEG в открытом виде; EXIF снят при подготовке
    const png = await syntheticBlank()
    const imgId = await createLabDocument(
      anna,
      { takenAt: todayLocalDay(), kind: 'cbc', lab: '', note: '' },
      png,
    )
    const imgStored = await rawCipher(imgId)
    expect(imgStored).not.toContain(png.toString('base64').slice(0, 24))
    const plain = decryptBytes(imgStored)
    expect(plain[0]).toBe(0xff)
    expect((await sharp(plain).metadata()).exif).toBeUndefined()
  })

  it('большой файл (сотни КБ шифротекста) сохраняется целиком', async () => {
    // Шум плохо сжимается — шифротекст заведомо больше лимита текстового поля Payload по умолчанию.
    const noise = await sharp(Buffer.from(Array.from({ length: 800 * 800 * 3 }, (_, i) => (i * 7919) % 251)), {
      raw: { width: 800, height: 800, channels: 3 },
    })
      .png()
      .toBuffer()
    const id = await createLabDocument(anna, { takenAt: todayLocalDay(), kind: 'other', lab: '', note: '' }, noise)
    const stored = await rawCipher(id)
    expect(stored.length).toBeGreaterThan(100_000)
    expect((await sharp(decryptBytes(stored)).metadata()).width).toBe(800)
  })

  it('API не отдаёт шифротекст даже владелице; editor и чужая бланк не видят', async () => {
    const id = Number(
      await createLabDocument(
        anna,
        { takenAt: todayLocalDay(), kind: 'other', lab: '', note: 'моя заметка' },
        Buffer.from('%PDF-1.4\n'),
      ),
    )
    const own = await payload.findByID({
      collection: 'lab-documents',
      id,
      overrideAccess: false,
      user: anna,
    })
    expect(own).not.toHaveProperty('fileCipher')
    expect(own).not.toHaveProperty('noteEncrypted')
    expect((own as unknown as { note: string }).note).toBe('моя заметка')

    for (const other of [stranger, editor]) {
      const found = await payload.find({
        collection: 'lab-documents',
        overrideAccess: false,
        user: other,
        where: { id: { equals: id } },
      })
      expect(found.totalDocs).toBe(0)
    }
    expect(await readLabFile(payload, editor, id)).toBeNull()
  })

  it('GET /api/lab/<id>/file: владелице — файл, чужой и editor — 404, без сессии — 401', async () => {
    const png = await syntheticBlank()
    const id = await createLabDocument(
      anna,
      { takenAt: todayLocalDay(), kind: 'cbc', lab: '', note: '' },
      png,
    )

    const ok = await call(id, await authHeaders(anna))
    expect(ok.status).toBe(200)
    expect(ok.headers.get('content-type')).toBe('image/jpeg')
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    const body = Buffer.from(await ok.arrayBuffer())
    expect(body.equals(decryptBytes(await rawCipher(id)))).toBe(true)

    expect((await call(id, await authHeaders(stranger))).status).toBe(404)
    expect((await call(id, await authHeaders(editor))).status).toBe(404)
    expect((await call(id)).status).toBe(401)
    expect((await call('999999999', await authHeaders(anna))).status).toBe(404)
  })

  it('POST /api/lab/documents: загрузка с проверкой типа', async () => {
    const headers = await authHeaders(anna)
    const form = new FormData()
    form.append(
      'file',
      new Blob([new Uint8Array(await syntheticBlank())], { type: 'image/png' }),
      'IvanovaAnna-analizy.png',
    )
    form.append('takenAt', todayLocalDay())
    form.append('kind', 'cbc')
    const res = await uploadDocument(
      new Request('http://localhost/api/lab/documents', { method: 'POST', headers, body: form }),
    )
    expect(res.status).toBe(200)
    const { id } = (await res.json()) as { id: string }
    const doc = await payload.findByID({
      collection: 'lab-documents',
      id: Number(id),
      overrideAccess: false,
      user: anna,
    })
    expect(doc).toMatchObject({ fileMime: 'image/jpeg', kind: 'cbc', phase: 'pregnancy', week: 25 })
    expect(JSON.stringify(doc)).not.toContain('Ivanova')

    const bad = new FormData()
    bad.append(
      'file',
      new Blob([new TextEncoder().encode('<html>not a blank</html>')], { type: 'image/png' }),
      'x.png',
    )
    bad.append('takenAt', todayLocalDay())
    const badRes = await uploadDocument(
      new Request('http://localhost/api/lab/documents', { method: 'POST', headers, body: bad }),
    )
    expect(badRes.status).toBe(400)
    expect(await badRes.json()).toEqual({ error: 'bad_type' })

    const anon = await uploadDocument(
      new Request('http://localhost/api/lab/documents', { method: 'POST', body: new FormData() }),
    )
    expect(anon.status).toBe(401)
  })

  it('значения видит только владелица, неделя проставляется', async () => {
    const res = await saveLabValues(
      anna,
      { documentId: null, takenAt: todayLocalDay(), source: 'manual' },
      [
        { indicator: 'HGB', value: '118', unit: 'г/л', ref: '120–140' },
        { indicator: 'Ферритин', value: '<5', unit: 'нг/мл', ref: '' },
      ],
    )
    expect(res).toEqual({ saved: 2 })
    const values = await listLabValues(anna)
    const hgb = values.find((v) => v.indicator === 'hgb')!
    expect(hgb).toMatchObject({
      value: 118,
      refLow: 120,
      refHigh: 140,
      refText: '120–140',
      week: 25,
      phase: 'pregnancy',
    })
    expect(values.find((v) => v.indicator === 'ferritin')).toMatchObject({
      value: 5,
      valueText: '<5',
    })

    for (const other of [stranger, editor]) {
      const seen = await payload.find({
        collection: 'lab-values',
        overrideAccess: false,
        user: other,
        where: { user: { equals: anna.id } },
      })
      expect(seen.totalDocs).toBe(0)
    }
    // Чужой не может привязать значение к бланку Анны
    const annaDoc = await createLabDocument(
      anna,
      { takenAt: todayLocalDay(), kind: 'cbc', lab: '', note: '' },
      Buffer.from('%PDF-1.4\n'),
    )
    const hijack = await saveLabValues(
      stranger,
      { documentId: Number(annaDoc), takenAt: null, source: 'manual' },
      [{ indicator: 'HGB', value: '1', unit: '', ref: '' }],
    )
    expect(hijack).toEqual({ error: 'Бланк не найден.' })
    await expect(
      payload.create({
        collection: 'lab-values',
        overrideAccess: false,
        user: stranger,
        data: {
          user: stranger.id,
          document: Number(annaDoc),
          takenAt: new Date().toISOString(),
          indicator: 'hgb',
          value: 1,
          source: 'manual',
          phase: 'pregnancy',
        },
      }),
    ).rejects.toThrow()
  })

  it('удаление бланка удаляет файл и его показатели', async () => {
    const id = await createLabDocument(
      anna,
      { takenAt: todayLocalDay(), kind: 'urine', lab: '', note: '' },
      Buffer.from('%PDF-1.4\n'),
    )
    await saveLabValues(anna, { documentId: Number(id), takenAt: null, source: 'manual' }, [
      { indicator: 'Белок в моче', value: '0,1', unit: 'г/л', ref: '' },
    ])
    expect(
      (
        await payload.count({
          collection: 'lab-values',
          where: { document: { equals: id } },
          overrideAccess: true,
        })
      ).totalDocs,
    ).toBe(1)
    await deleteLabDocument(anna, Number(id))
    expect(
      (
        await payload.count({
          collection: 'lab-values',
          where: { document: { equals: id } },
          overrideAccess: true,
        })
      ).totalDocs,
    ).toBe(0)
    const { rows } = await pool().query('select id from lab_documents where id = $1', [Number(id)])
    expect(rows).toHaveLength(0)
  })

  it('распознавание (мок GigaChat): без согласия — отказ, лишние поля и выводы отброшены, ничего не сохраняется', async () => {
    const recognize = vi.fn<LabOcrProvider['recognize']>(
      async () =>
        JSON.stringify([
          {
            indicator: 'Гемоглобин',
            value: '118',
            unit: 'г/л',
            ref: '120-140',
            interpretation: 'понижен',
            patient: 'Иванова',
          },
          { indicator: 'ФИО', value: 'Иванова А.', unit: '', ref: '' },
          { indicator: 'Заключение', value: 'анемия', unit: '', ref: '' },
        ]) + '\nРекомендуем обратиться к врачу.',
    )
    const provider: LabOcrProvider = { recognize }
    const user = await makeUser('ocr', {
      dueDate: dueDateFromWeek(30, 1, localToday()).toISOString(),
    })
    const id = Number(
      await createLabDocument(
        user,
        { takenAt: todayLocalDay(), kind: 'cbc', lab: '', note: '' },
        await syntheticBlank(),
      ),
    )

    expect(await recognizeLabDocument(payload, user, id, provider)).toEqual({
      status: 'no_consent',
    })
    expect(recognize).not.toHaveBeenCalled()
    expect(await recognizeLabDocument(payload, user, id, null)).toEqual({ status: 'unavailable' })

    await giveLabOcrConsent(user)
    const consent = await payload.find({
      collection: 'consents',
      where: { and: [{ user: { equals: user.id } }, { type: { equals: 'lab_ocr' } }] },
      overrideAccess: true,
    })
    expect(consent.totalDocs).toBe(1)

    // Чужой бланк распознать нельзя даже с согласием
    expect(
      await recognizeLabDocument(
        payload,
        user,
        Number(
          await createLabDocument(
            anna,
            { takenAt: todayLocalDay(), kind: 'cbc', lab: '', note: '' },
            await syntheticBlank(),
          ),
        ),
        provider,
      ),
    ).toEqual({ status: 'not_found' })

    const res = await recognizeLabDocument(payload, user, id, provider)
    expect(res).toEqual({
      status: 'ok',
      rows: [{ indicator: 'hgb', label: 'Гемоглобин', value: '118', unit: 'г/л', ref: '120-140' }],
    })
    expect(recognize).toHaveBeenCalledTimes(1)
    const [bytes, mime, prompts] = recognize.mock.calls[0]!
    expect(mime).toBe('image/jpeg')
    expect(bytes[0]).toBe(0xff)
    expect(prompts.system).toMatch(/ФИО/)
    expect(
      (
        await payload.count({
          collection: 'lab-values',
          where: { user: { equals: user.id } },
          overrideAccess: true,
        })
      ).totalDocs,
    ).toBe(0)

    // PDF не распознаём (только фото)
    const pdfId = Number(
      await createLabDocument(
        user,
        { takenAt: todayLocalDay(), kind: 'cbc', lab: '', note: '' },
        Buffer.from('%PDF-1.4\n'),
      ),
    )
    expect(await recognizeLabDocument(payload, user, pdfId, provider)).toEqual({
      status: 'not_image',
    })
  })

  it('удаление аккаунта удаляет бланки и показатели', async () => {
    const user = await makeUser('bye', {
      dueDate: dueDateFromWeek(12, 1, localToday()).toISOString(),
    })
    const id = await createLabDocument(
      user,
      { takenAt: todayLocalDay(), kind: 'cbc', lab: '', note: '' },
      Buffer.from('%PDF-1.4\n'),
    )
    await saveLabValues(user, { documentId: Number(id), takenAt: null, source: 'manual' }, [
      { indicator: 'HGB', value: '120', unit: 'г/л', ref: '' },
    ])
    await saveLabValues(user, { documentId: null, takenAt: todayLocalDay(), source: 'manual' }, [
      { indicator: 'ТТГ', value: '1,2', unit: 'мМЕ/л', ref: '' },
    ])

    await deleteAccount(payload, user.id)
    const docs = await pool().query('select count(*)::int as n from lab_documents where id = $1', [
      Number(id),
    ])
    expect(docs.rows[0].n).toBe(0)
    const values = await pool().query(
      'select count(*)::int as n from lab_values where user_id = $1',
      [user.id],
    )
    expect(values.rows[0].n).toBe(0)
  })
})
