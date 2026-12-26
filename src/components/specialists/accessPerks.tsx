import { Contact, Headphones, Ticket, Video } from 'lucide-react'
import type { ReactNode } from 'react'

/** Что входит в «Доступ до родов» (PRD 7). Один список для пейволла и /kabinet/podpiska. */
export const ACCESS_PRICE = '990 ₽'

export const ACCESS_PERKS: { icon: ReactNode; label: string; description: string }[] = [
  {
    icon: <Contact strokeWidth={1.75} />,
    label: 'Контакты помогающих специалистов',
    description: 'Доулы, консультанты по ГВ, психологи, няни, сон, массаж',
  },
  { icon: <Video strokeWidth={1.75} />, label: 'Видеокурс', description: 'Подготовка к родам и первые недели' },
  { icon: <Headphones strokeWidth={1.75} />, label: 'Подкасты и вебинары', description: 'С заведующими роддомов' },
  { icon: <Ticket strokeWidth={1.75} />, label: 'Скидки на мероприятия', description: 'Курсы, лекции, форум' },
]
