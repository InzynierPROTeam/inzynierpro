import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { OffsetPaginatedResponse } from '~api-contracts/utils/pagination.js'

export const GuidelinesVersionSummary = Schema.Struct({
  number: GuidelinesVersionNumber,
  changeNote: Schema.String,
  authorName: Schema.NullOr(Schema.String),
  createdAt: UtcIsoDateTime,
})

export type GuidelinesVersionSummary = typeof GuidelinesVersionSummary.Type

export const GuidelinesVersion = Schema.Struct({
  ...GuidelinesVersionSummary.fields,
  content: RichContent,
})

export type GuidelinesVersion = typeof GuidelinesVersion.Type

export const GuidelinesVersionsResponse = OffsetPaginatedResponse(GuidelinesVersionSummary)

export type GuidelinesVersionsResponse = typeof GuidelinesVersionsResponse.Type
