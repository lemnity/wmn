import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { WelcomeScreen } from '@/components/welcome/WelcomeScreen'
import { getSession } from '@/data/session'

export const metadata: Metadata = {
  title: 'Мама рядом — Челябинск и область',
}

/** Приветствие для гостя (src/lib/welcome.ts). Вошедшей оно не нужно — сразу на главную «Сегодня». */
export default async function WelcomePage() {
  const session = await getSession().catch(() => null)
  if (session) redirect('/')
  return <WelcomeScreen mode="page" />
}
