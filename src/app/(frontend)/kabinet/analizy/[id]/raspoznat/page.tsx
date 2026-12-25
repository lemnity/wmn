import { notFound, redirect } from 'next/navigation'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { LAB_OCR_CONSENT } from '@/components/lab/labText'
import { OcrConsentForm } from '@/components/lab/OcrConsentForm'
import { OcrReview } from '@/components/lab/OcrReview'
import { Notice } from '@/components/ui/Notice'
import { getLabDocument, hasLabOcrConsent } from '@/data/lab'
import { getPayloadClient } from '@/data/payload'
import { isLabOcrAvailable } from '@/lib/gigachat/client'

import { requireHealthConsent } from '../../../guard'
import { giveOcrConsentAction, recognizeAction, saveValuesAction } from '../../actions'

export const metadata = { title: 'Распознать бланк — Мама рядом' }

/**
 * Распознавание: сначала отдельное согласие (lab_ocr), затем запуск по кнопке и экран проверки.
 * Без GigaChat в окружении экрана нет — ведём обратно к карточке (там ручной ввод).
 */
export default async function LabRecognizePage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params
  const { user } = await requireHealthConsent(`/kabinet/analizy/${encodeURIComponent(id)}/raspoznat`)
  const doc = /^\d+$/.test(id) ? await getLabDocument(user, Number(id)) : null
  if (!doc) notFound()
  if (!isLabOcrAvailable() || doc.fileMime !== 'image/jpeg') redirect(`/kabinet/analizy/${doc.id}`)
  const consent = await hasLabOcrConsent(await getPayloadClient(), user.id)

  return (
    <div className="flex flex-col gap-5">
      <ScreenTitle title="Распознать бланк" lead="Перепишем цифры с фото в таблицу. Вы проверите каждую строку перед сохранением." />
      <Notice tone="info">{LAB_OCR_CONSENT.tip}</Notice>
      {consent ? (
        <OcrReview documentId={doc.id} recognize={recognizeAction} save={saveValuesAction} />
      ) : (
        <OcrConsentForm documentId={doc.id} action={giveOcrConsentAction} />
      )}
    </div>
  )
}
