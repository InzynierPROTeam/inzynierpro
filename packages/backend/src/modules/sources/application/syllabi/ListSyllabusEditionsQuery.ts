import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { SyllabusSeriesId } from '@inzpro/domain/modules/learning-content/syllabus'
import { Effect, type Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'

import { SyllabusReader } from '../ports/SyllabusReader.js'

type Input = {
  readonly actorId: UserId
  readonly seriesId: Option.Option<SyllabusSeriesId>
  readonly page: OffsetPageRequest<never>
}

export const execute = Effect.fn('Sources.ListSyllabusEditionsQuery.execute')(function* (
  input: Input,
) {
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  const syllabusReader = yield* SyllabusReader

  return yield* syllabusReader.editions(input.seriesId, input.page)
})
