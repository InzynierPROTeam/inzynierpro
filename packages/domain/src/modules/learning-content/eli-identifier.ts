import { Option, Schema } from 'effect'

const eliIdentifierPattern = /^(DU|MP)\/[1-9]\d{3}\/[1-9]\d*$/

const eliLinkPattern =
  /^https?:\/\/(?:eli\.gov\.pl|eli\.sejm\.gov\.pl|api\.sejm\.gov\.pl)\/(?:eli\/(?:acts\/)?|api\/acts\/)(DU|MP)\/([1-9]\d{3})\/(\d+)(?:\/(?:ogl|tj|uj)(?:\/pol(?:\/(?:pdf|html))?)?|\/text(?:\.html|\.pdf|\/[OT]\/D\d+L?\.pdf))?\/?$/i

const eliInputPattern = /^(DU|MP)\/([1-9]\d{3})\/(\d+)$/i

export const EliIdentifier = Schema.String.check(Schema.isPattern(eliIdentifierPattern)).pipe(
  Schema.brand('EliIdentifier'),
)

export type EliIdentifier = typeof EliIdentifier.Type

export const readEliIdentifier = (input: string): Option.Option<EliIdentifier> => {
  const match = eliInputPattern.exec(input.trim()) ?? eliLinkPattern.exec(input.trim())

  if (match === null) {
    return Option.none()
  }

  const [, publisher, year, position] = match

  return Schema.decodeOption(EliIdentifier)(
    `${publisher?.toUpperCase()}/${year}/${position?.replace(/^0+/, '')}`,
  )
}

const journalCitationPattern =
  /(Dz\.\s?U\.|M\.\s?P\.)(?:\s*z)?\s*(\d{4}|\d{2})(?:\s*r\.)?(?:(?:\s*[Nn]r\s*\d+,?)?\s*poz\.\s*|\.(?:\d+\.)?)(\d+)/iu

const firstTwoDigitYearOfLastCentury = 50

const fullYearLength = 4

const readJournalCitation = (text: string) => {
  const match = journalCitationPattern.exec(text)

  if (match === null) {
    return Option.none<EliIdentifier>()
  }

  const [, journal, year = '', position] = match

  const fullYear =
    year.length === fullYearLength
      ? year
      : `${Number(year) < firstTwoDigitYearOfLastCentury ? '20' : '19'}${year}`

  return readEliIdentifier(
    `${journal?.toUpperCase().startsWith('M') ? 'MP' : 'DU'}/${fullYear}/${position}`,
  )
}

export const readCitation = (text: string): Option.Option<EliIdentifier> =>
  Option.orElse(readEliIdentifier(text), () => readJournalCitation(text))

const maxEliInputLength = 200

export const EliInput = Schema.String.check(
  Schema.isMaxLength(maxEliInputLength),
  Schema.makeFilter(input => Option.isSome(readEliIdentifier(input)), {
    message: 'Expected an ELI link or identifier.',
  }),
).pipe(Schema.brand('EliInput'))

export type EliInput = typeof EliInput.Type
