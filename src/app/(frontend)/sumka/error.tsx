'use client'

import { LoadError } from '@/components/catalog/LoadError'

export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  return <LoadError error={error} retry={retry} />
}
