import {
  GuidelinesKind,
  GuidelinesChangeNote,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import { RichContent, richContentNode } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'

export const GuidelinesParams = Schema.Struct({ kind: GuidelinesKind })

export const GuidelinesVersionParams = Schema.Struct({
  ...GuidelinesParams.fields,
  number: Schema.FiniteFromString.pipe(Schema.decodeTo(GuidelinesVersionNumber)),
})

export type GuidelinesVersionParams = typeof GuidelinesVersionParams.Type

const hasNoImage = Schema.makeFilter(
  (content: RichContent) => !content.doc.content.some(node => node.type === richContentNode.image),
  { message: 'The guidelines hold no images.' },
)

export const NewGuidelinesVersionPayload = Schema.Struct({
  baseNumber: Schema.NullOr(GuidelinesVersionNumber),
  content: RichContent.check(hasNoImage),
  changeNote: GuidelinesChangeNote,
})

export type NewGuidelinesVersionPayload = typeof NewGuidelinesVersionPayload.Type
