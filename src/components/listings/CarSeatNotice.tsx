import { ShieldAlert } from 'lucide-react'

import { Notice } from '../ui/Notice'

/** Автокресла: срок годности и ДТП — показываем в категории «Коляски и автокресла». */
export function CarSeatNotice({ forAuthor = false }: { forAuthor?: boolean }) {
  return (
    <Notice tone="info" title="Если это автокресло" icon={<ShieldAlert strokeWidth={1.75} />}>
      {forAuthor
        ? 'Укажите год выпуска и срок годности с наклейки на корпусе и были ли у кресла ДТП. Кресло после аварии продавать и отдавать нельзя, даже если на вид оно целое.'
        : 'Спросите год выпуска и срок годности (наклейка на корпусе) и было ли кресло в ДТП. Кресло после аварии может не защитить, даже если на вид оно целое.'}
    </Notice>
  )
}
