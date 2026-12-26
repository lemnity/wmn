import { redirect } from 'next/navigation'

/** Старый адрес пейволла. Одна страница «Доступ и оплата» — /kabinet/podpiska (tasks.md). */
export default async function LegacyAccessPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await props.searchParams
  const from = typeof sp.from === 'string' ? `?from=${encodeURIComponent(sp.from)}` : ''
  redirect(`/kabinet/podpiska${from}`)
}
