/**
 * Версия текстов согласий. Меняется вместе с текстом (утверждает юрист):
 * в `consents.version` видно, под какой редакцией подписалась пользовательница.
 */
export const CONSENT_VERSION = '2026-12-26-draft'

/**
 * lab_ocr — отдельное согласие на передачу фото бланка анализа в GigaChat (ПАО Сбербанк)
 * для распознавания (docs/lab.md). Своя версия текста: меняется независимо от остальных.
 */
export type ConsentType = 'pd' | 'health' | 'lab_ocr'

export const LAB_OCR_CONSENT_VERSION = '2026-12-26-lab-ocr-draft'
