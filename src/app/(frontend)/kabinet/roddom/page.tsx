import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { MaternityPicker } from '@/components/profile/MaternityPicker'
import { listMaternityRefs } from '@/data/profile'

import { setMaternityAction } from '../actions'
import { requireUser } from '../guard'

export const metadata = { title: 'Мой роддом — Мама рядом' }

export default async function MyMaternityPage() {
  const { session } = await requireUser('/kabinet/roddom')
  const maternities = await listMaternityRefs()
  return (
    <div className="flex flex-col gap-5">
      <ScreenTitle
        back={{ href: '/kabinet', label: 'Профиль' }}
        title="Мой роддом"
        lead="Его телефон появится в «Срочно», а на «Сегодня» предупредим, если санитарные дни выпадут на вашу дату."
      />
      <MaternityPicker
        maternities={maternities}
        currentId={session.preferredMaternityId ? String(session.preferredMaternityId) : null}
        action={setMaternityAction}
      />
    </div>
  )
}
