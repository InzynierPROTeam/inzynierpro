import { Button } from '@inzpro/ui/components/button'
import { m } from '~admin/paraglide/messages.js'
import { getLocale, locales, setLocale, type Locale } from '~admin/paraglide/runtime.js'

const languageNames = {
  pl: m['language.pl'],
  en: m['language.en'],
} satisfies Record<Locale, () => string>

export const LanguageSwitcher = () => {
  const currentLocale = getLocale()

  const switchTo = (locale: Locale) => () => void setLocale(locale)

  return (
    <div
      role="group"
      aria-label={m['language.label']()}
      className="flex gap-1"
    >
      {locales.map(locale => (
        <Button
          key={locale}
          lang={locale}
          size="sm"
          variant={locale === currentLocale ? 'secondary' : 'ghost'}
          aria-pressed={locale === currentLocale}
          onClick={switchTo(locale)}
        >
          {languageNames[locale]()}
        </Button>
      ))}
    </div>
  )
}
