import type * as Responses from '@inzpro/api-contracts/modules/editorial-guidelines/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'

import type { GuidelinesVersion, GuidelinesVersionSummary } from '../domain/GuidelinesVersion.js'

export const toSummaryResponse = ({
  number,
  changeNote,
  authorName,
  createdAt,
}: GuidelinesVersionSummary): Responses.GuidelinesVersionSummary => ({
  number,
  changeNote,
  authorName: Option.getOrNull(authorName),
  createdAt: dateTimeUtcToUtcIsoDateTime(createdAt),
})

export const toResponse = (version: GuidelinesVersion): Responses.GuidelinesVersion => ({
  ...toSummaryResponse(version),
  content: version.content,
})
