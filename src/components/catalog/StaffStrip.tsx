import Image from 'next/image'

import type { StaffView } from '@/data/types'

import { Photo } from '../editorial/Photo'

/** Лента портретов 4:5: имя, должность. Без фото — штриховка с описанием кадра (стоков нет). */
export function StaffStrip({ staff }: { staff: StaffView[] }) {
  return (
    <ul className="-mx-gutter flex snap-x gap-4 overflow-x-auto px-gutter pb-2 [scrollbar-width:none]">
      {staff.map((p, i) => (
        <li key={`${p.name}-${i}`} className="w-[11.5rem] shrink-0 snap-start">
          {p.photo && p.photo.url.startsWith('/') ? (
            <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-surface-sunken">
              <Image
                src={p.photo.url}
                alt={p.photo.alt}
                fill
                sizes="184px"
                className="object-cover"
              />
            </div>
          ) : (
            <Photo ratio="4/5" alt={`${p.name}, портрет по пояс в рабочей форме`} />
          )}
          <p className="mt-2 text-body font-semibold">{p.name}</p>
          {p.position ? <p className="text-caption text-ink-muted">{p.position}</p> : null}
        </li>
      ))}
    </ul>
  )
}
