export const formatDisplayUrl = (url: string) =>
  url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

const relativePathBase = 'https://relative.invalid'

export const safeRelativePath = (value: string | undefined, fallback: string) => {
  if (value === undefined || !value.startsWith('/') || value.startsWith('//')) {
    return fallback
  }

  const url = new URL(value, relativePathBase)

  const path = `${url.pathname}${url.search}${url.hash}`

  return url.origin === relativePathBase && !path.startsWith('//') ? path : fallback
}
