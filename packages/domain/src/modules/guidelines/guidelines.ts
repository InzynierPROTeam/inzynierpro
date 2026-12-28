import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const GuidelinesVersionId = Uuid.pipe(Schema.brand('GuidelinesVersionId'))

export type GuidelinesVersionId = typeof GuidelinesVersionId.Type

export const GuidelinesVersionNumber = Schema.Int.check(Schema.isGreaterThan(0)).pipe(
  Schema.brand('GuidelinesVersionNumber'),
)

export type GuidelinesVersionNumber = typeof GuidelinesVersionNumber.Type

export const maximumGuidelinesChangeNoteLength = 200

export const GuidelinesChangeNote = Schema.String.check(
  Schema.isTrimmed(),
  Schema.isNonEmpty(),
  Schema.isMaxLength(maximumGuidelinesChangeNoteLength),
)
