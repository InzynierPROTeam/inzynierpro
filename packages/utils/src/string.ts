export const getInitials = (value: string, locale: string) =>
  value
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part.charAt(0))
    .join('')
    .toLocaleUpperCase(locale)

export const getKebabCaseInitials = (value: string, locale: string) =>
  value
    .split('-')
    .map(word => word.charAt(0))
    .join('')
    .toLocaleUpperCase(locale)

export const joinWithDivider = (
  parts: ReadonlyArray<string | false | null | undefined>,
  divider = ' ◦ ',
) => parts.filter(Boolean).join(divider)
