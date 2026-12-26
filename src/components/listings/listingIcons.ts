import {
  Bath,
  BedSingle,
  Blocks,
  BookOpen,
  Car,
  Gift,
  HandHelping,
  Package,
  Repeat2,
  Shirt,
  ShoppingBag,
  Tag,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react'

import type { ListingCategory, ListingType } from '@/lib/listings/options'

/** Иконки типов (screens.md 3.14: «Отдам» — Gift, «Обмен» — Repeat2). */
export const LISTING_TYPE_ICONS: Record<ListingType, LucideIcon> = {
  give: Gift,
  need: HandHelping,
  swap: Repeat2,
  sell: Tag,
}

/** Иконки категорий для заглушки без фото. Без изображений младенцев (art-direction 5). */
export const LISTING_CATEGORY_ICONS: Record<ListingCategory, LucideIcon> = {
  baby_clothes: Shirt,
  maternity_clothes: ShoppingBag,
  strollers: Car,
  furniture: BedSingle,
  toys: Blocks,
  feeding: UtensilsCrossed,
  hygiene: Bath,
  books: BookOpen,
  other: Package,
}
