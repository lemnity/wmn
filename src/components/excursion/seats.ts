/** «осталось 6 мест» — с русским склонением. */
export function seatsLabel(n: number): string {
  if (n <= 0) return 'мест нет'
  const m10 = n % 10
  const m100 = n % 100
  const word =
    m10 === 1 && m100 !== 11 ? 'место' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'места' : 'мест'
  return `осталось ${n} ${word}`
}
