import { POLISH_LOCALE } from '@inzpro/config/localization'

export type PolishPluralForm = 'one' | 'few' | 'many'

const oneForm: PolishPluralForm = 'one'
const fewForm: PolishPluralForm = 'few'

const pluralRules = new Intl.PluralRules(POLISH_LOCALE)

export const polishPluralForm = (count: number): PolishPluralForm => {
  const category = pluralRules.select(count)

  return category === oneForm || category === fewForm ? category : 'many'
}
