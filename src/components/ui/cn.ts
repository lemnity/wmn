/** Склеивает классы, отбрасывая пустые значения. Замена classnames без зависимости. */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}
