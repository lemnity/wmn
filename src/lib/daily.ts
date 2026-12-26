export type DailyItem = { id: string; week: number; day: number; text: string }

export type DailyPick = { tip: DailyItem | null; tasks: DailyItem[] }

export const MAX_DAILY_TASKS = 3

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Ближайший день той же недели, не превышающий day (сначала точный, потом меньший). */
function nearestDay(items: DailyItem[], week: number, day: number): number | null {
  let best: number | null = null
  for (const item of items) {
    if (item.week === week && item.day <= day && (best === null || item.day > best)) best = item.day
  }
  return best
}

export function pickDaily(input: {
  week: number
  day: number
  tasks: DailyItem[]
  tips: DailyItem[]
  quietMode: boolean
  isPastDue: boolean
}): DailyPick {
  if (input.quietMode) return { tip: null, tasks: [] }

  // После ПДР контент берём из недель 40–42, даже если неделя пришла вне диапазона
  const week = input.isPastDue ? clamp(input.week, 40, 42) : clamp(input.week, 1, 42)
  const day = clamp(input.day, 1, 7)

  const tipDay = nearestDay(input.tips, week, day)
  const tip =
    tipDay === null ? null : (input.tips.find((t) => t.week === week && t.day === tipDay) ?? null)

  const taskDay = nearestDay(input.tasks, week, day)
  const tasks =
    taskDay === null
      ? []
      : input.tasks.filter((t) => t.week === week && t.day === taskDay).slice(0, MAX_DAILY_TASKS)

  return { tip, tasks }
}
