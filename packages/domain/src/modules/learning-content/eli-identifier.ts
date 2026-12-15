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

const maxEliInputLength = 200

export const EliInput = Schema.String.check(
  Schema.isMaxLength(maxEliInputLength),
  Schema.makeFilter(input => Option.isSome(readEliIdentifier(input)), {
    message: 'Expected an ELI link or identifier.',
  }),
).pipe(Schema.brand('EliInput'))

export type EliInput = typeof EliInput.Type
