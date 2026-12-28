import { redirect } from 'next/navigation'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/** В screens.md 3.16 экран согласий назван /login/soglasiya; живёт он по адресу /soglasiya. */
export default async function VhodSoglasiyaRedirect({ searchParams }: Props) {
  const next = (await searchParams).next
  const value = Array.isArray(next) ? next[0] : next
  redirect(value ? `/soglasiya?next=${encodeURIComponent(value)}` : '/soglasiya')
}
