import { describe, expect, it } from 'vitest'

import { formatPhoneInput, normalizePhone, phoneDigits } from '@/lib/phone'

describe('phoneDigits / normalizePhone', () => {
  it('принимает +7, 8 и номер без кода страны', () => {
    expect(phoneDigits('+7 912 345-67-89')).toBe('9123456789')
    expect(phoneDigits('89123456789')).toBe('9123456789')
    expect(phoneDigits('(912) 345 67 89')).toBe('9123456789')
  })

  it('отклоняет короткие, длинные и иностранные номера', () => {
    expect(phoneDigits('12345')).toBeNull()
    expect(phoneDigits('+7 912 345-67-89-00')).toBeNull()
    expect(phoneDigits('+380 44 123 45 67')).toBeNull()
    expect(phoneDigits('')).toBeNull()
  })

  it('приводит к единому виду', () => {
    expect(normalizePhone('8 (912) 3456789')).toBe('+7 (912) 345-67-89')
    expect(normalizePhone('абв')).toBeNull()
  })
})

describe('formatPhoneInput', () => {
  it('дописывает маску по мере ввода', () => {
    expect(formatPhoneInput('')).toBe('')
    expect(formatPhoneInput('9')).toBe('+7 (9')
    expect(formatPhoneInput('912')).toBe('+7 (912)')
    expect(formatPhoneInput('9123')).toBe('+7 (912) 3')
    expect(formatPhoneInput('912345678')).toBe('+7 (912) 345-67-8')
    expect(formatPhoneInput('+7 (912) 345-67-89')).toBe('+7 (912) 345-67-89')
  })

  it('ведущая 8 — код страны, лишние цифры отбрасываются', () => {
    expect(formatPhoneInput('891234567891')).toBe('+7 (912) 345-67-89')
  })

  it('стирание: «+7» без цифр даёт пустую строку', () => {
    expect(formatPhoneInput('+7')).toBe('')
    expect(formatPhoneInput('+7 (')).toBe('')
  })
})
