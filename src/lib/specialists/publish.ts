/**
 * Правила публикации карточки специалиста (rules.md 1.5, PRD 5.3.2):
 * без проверки документов (verifiedAt) не публикуем; массаж — только немедицинский,
 * и редакция должна это подтвердить отдельной отметкой.
 */

export type PublicationInput = {
  status?: string | null
  verifiedAt?: string | null
  specializations?: readonly string[] | null
  massageNonMedical?: boolean | null
}

export type PublicationError = { path: string; message: string }

export const PUBLICATION_ERRORS = {
  verifiedAt: 'Без даты проверки документов карточку нельзя опубликовать.',
  massage:
    'Массаж публикуем только немедицинский: поставьте отметку «Немедицинский массаж, обучение подтверждено» ' +
    'или уберите направление.',
  specializations: 'Выберите хотя бы одно направление.',
} as const

export function publicationErrors(input: PublicationInput): PublicationError[] {
  if (input.status !== 'published') return []
  const errors: PublicationError[] = []
  const specs = input.specializations ?? []
  if (specs.length === 0) errors.push({ path: 'specializations', message: PUBLICATION_ERRORS.specializations })
  if (!input.verifiedAt) errors.push({ path: 'verifiedAt', message: PUBLICATION_ERRORS.verifiedAt })
  if (specs.includes('massage') && !input.massageNonMedical) {
    errors.push({ path: 'massageNonMedical', message: PUBLICATION_ERRORS.massage })
  }
  return errors
}
