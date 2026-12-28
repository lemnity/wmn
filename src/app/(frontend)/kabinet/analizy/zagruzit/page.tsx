import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { LAB_OCR_CONSENT } from '@/components/lab/labText'
import { UploadForm } from '@/components/lab/UploadForm'
import { Notice } from '@/components/ui/Notice'
import { todayLocalDay } from '@/data/dates'

import { requireHealthConsent } from '../../guard'

export const metadata = { title: 'Загрузить бланк — Мама рядом' }

/** Загрузка бланка в личный архив. */
export default async function LabUploadPage() {
  await requireHealthConsent('/kabinet/analizy/zagruzit')
  return (
    <div className="flex flex-col gap-5">
      <ScreenTitle back={{ href: '/kabinet/analizy', label: 'Мои анализы' }} title="Загрузить бланк" lead="Файл увидите только вы. Он хранится в зашифрованном виде." />
      <Notice tone="info">{LAB_OCR_CONSENT.tip.replace('для распознавания', 'для архива')}</Notice>
      <UploadForm today={todayLocalDay()} />
    </div>
  )
}
