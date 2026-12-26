import type { Phase } from '@/data/types'

/**
 * Значение этапа в URL транслитом, как и маршруты (rules.md 3.7).
 * Отдельный (не 'use client') модуль: серверные страницы читают значения, а не клиентскую ссылку.
 */
export const PHASE_PARAM: Record<Phase, string> = {
  pregnancy: 'beremennost',
  postpartum: 'posle-rodov',
}
