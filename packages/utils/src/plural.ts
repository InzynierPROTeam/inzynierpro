import { POLISH_LOCALE } from '@inzpro/config/localization'

export type PolishPluralForm = 'one' | 'few' | 'many'

const pluralRules = new Intl.PluralRules(POLISH_LOCALE)

export const polishPluralForm = (count: number): PolishPluralForm => {
  const category = pluralRules.select(count)

  return category === 'one' || category === 'few' ? category : 'many'
}
