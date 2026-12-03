export type PolishPluralForm = 'one' | 'few' | 'many'

const pluralRules = new Intl.PluralRules('pl-PL')

export const polishPluralForm = (count: number): PolishPluralForm => {
  const category = pluralRules.select(count)

  return category === 'one' || category === 'few' ? category : 'many'
}
