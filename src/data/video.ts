import type { VideoView } from './types'

/**
 * Ссылка на видеоэкскурсию → адрес для iframe. Поддерживаем Kinescope и VK Video
 * (поле videoUrl в коллекции maternities). Нераспознанная ссылка открывается во внешней вкладке.
 * Автозапуск не включаем ни в одном плеере (art-direction 4, 8).
 */
export function parseVideoUrl(raw: string | null | undefined): VideoView | undefined {
  if (!raw) return undefined
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return undefined
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined
  const host = url.hostname.replace(/^www\./, '')

  if (host === 'kinescope.io') {
    const segments = url.pathname.split('/').filter(Boolean)
    const id = segments[0] === 'embed' ? segments[1] : segments[0]
    if (id && /^[\w-]+$/.test(id)) {
      return { url: raw, provider: 'kinescope', embedUrl: `https://kinescope.io/embed/${id}` }
    }
    return { url: raw, provider: 'kinescope' }
  }

  if (host === 'vk.com' || host === 'vkvideo.ru' || host === 'm.vk.com' || host === 'vk.ru') {
    if (url.pathname === '/video_ext.php') {
      const oid = url.searchParams.get('oid')
      const id = url.searchParams.get('id')
      if (oid && id && /^-?\d+$/.test(oid) && /^\d+$/.test(id)) {
        const embed = new URL('https://vk.com/video_ext.php')
        embed.searchParams.set('oid', oid)
        embed.searchParams.set('id', id)
        const hash = url.searchParams.get('hash')
        if (hash) embed.searchParams.set('hash', hash)
        embed.searchParams.set('hd', '2')
        return { url: raw, provider: 'vk', embedUrl: embed.toString() }
      }
    }
    const match = `${url.pathname}${url.search}`.match(/video(-?\d+)_(\d+)/)
    if (match) {
      return {
        url: raw,
        provider: 'vk',
        embedUrl: `https://vk.com/video_ext.php?oid=${match[1]}&id=${match[2]}&hd=2`,
      }
    }
    return { url: raw, provider: 'vk' }
  }

  return { url: raw, provider: 'other' }
}
