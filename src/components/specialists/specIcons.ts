import { Hand, HandHeart, HeartHandshake, House, MessageCircleHeart, Moon, Sprout, type LucideIcon, type LucideProps } from 'lucide-react'
import { createElement } from 'react'

import type { SpecializationValue } from '@/lib/specialists/specializations'

/**
 * Иконки направлений вместо эмодзи (home.md 3.3). Без младенцев и бутылочек:
 * консультант по ГВ — «консультация» (MessageCircleHeart), а не Milk; Droplet путается с мойкой.
 */
export const SPEC_ICONS: Record<SpecializationValue, LucideIcon> = {
  doula: HandHeart,
  breastfeeding: MessageCircleHeart,
  psychologist: Sprout,
  nanny: House,
  sleep: Moon,
  massage: Hand,
}

export function specIcon(value: string | null | undefined): LucideIcon {
  return (value && SPEC_ICONS[value as SpecializationValue]) || HeartHandshake
}

/** Иконка направления элементом — чтобы не создавать компонент во время рендера. */
export function SpecIcon({ value, ...props }: { value: string | null | undefined } & LucideProps) {
  return createElement(specIcon(value), props)
}
