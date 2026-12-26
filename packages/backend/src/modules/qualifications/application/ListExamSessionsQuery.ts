import type { ExamAccessScope } from '@inzpro/domain/modules/preparation/exam-access'
import type { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { DateTime, Effect } from 'effect'
import type { CursorPageRequest } from '~backend/runtime/database/CursorPagination.js'

import * as SessionSelectionPolicy from '../domain/SessionSelectionPolicy.js'
import { ExamCalendarReader } from './ports/ExamCalendarReader.js'

export type Input = {
  readonly specializationId: SpecializationId
  readonly accessScope: ExamAccessScope
  readonly page: CursorPageRequest
}

export const execute = Effect.fn('Qualifications.ListExamSessionsQuery.execute')(function* (
  input: Input,
) {
  const examCalendarReader = yield* ExamCalendarReader
  const criteria = SessionSelectionPolicy.selectionCriteria(input.accessScope, yield* DateTime.now)

  return yield* examCalendarReader.sessionsForSpecialization(
    input.specializationId,
    criteria,
    input.page,
  )
})
