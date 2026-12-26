/**
 * Российский мобильный или городской номер для заявки в роддом.
 * Принимаем любую запись (+7, 8, без кода страны, со скобками и пробелами),
 * храним в одном виде, чтобы персоналу было удобно звонить.
 */

/** Десять цифр после +7 или null, если номер не похож на российский. */
export function phoneDigits(input: string): string | null {
  const digits = input.replace(/\D/g, '')
  if (digits.length === 10) return digits
  if (digits.length === 11 && (digits[0] === '7' || digits[0] === '8')) return digits.slice(1)
  return null
}

/** «+7 (912) 345-67-89» или null, если номер не распознан. */
export function normalizePhone(input: string): string | null {
  const d = phoneDigits(input)
  if (!d) return null
  return `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8, 10)}`
}

/**
 * Маска при вводе: «+7 (912) 3» — дописывает только то, что уже набрано.
 * Ведущая 8 или 7 считается кодом страны, если за ней идут ещё цифры.
 */
export function formatPhoneInput(input: string): string {
  let digits = input.replace(/\D/g, '')
  if (digits.length === 0) return ''
  if (digits[0] === '8' || digits[0] === '7') digits = digits.slice(1)
  digits = digits.slice(0, 10)
  // Остался только код страны — значит, номер стёрли целиком: не мешаем очистить поле
  if (digits.length === 0) return ''
  let out = '+7'
  if (digits.length > 0) out += ` (${digits.slice(0, 3)}`
  if (digits.length >= 3) out += ')'
  if (digits.length > 3) out += ` ${digits.slice(3, 6)}`
  if (digits.length > 6) out += `-${digits.slice(6, 8)}`
  if (digits.length > 8) out += `-${digits.slice(8, 10)}`
  return out
}
