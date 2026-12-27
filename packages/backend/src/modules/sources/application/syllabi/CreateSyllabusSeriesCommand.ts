import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { SyllabusKind } from '@inzpro/domain/modules/learning-content/syllabus'
import { createSyllabusSeriesOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { SyllabusConflict, SyllabusNotFound } from '../../domain/syllabi/SyllabusErrors.js'
import { SyllabusRepository } from '../ports/SyllabusRepository.js'

type Input = {
  readonly actorId: UserId
  readonly generalChamberId: GeneralChamberId
  readonly kind: SyllabusKind
  readonly name: string
}

export const execute = Effect.fn('Sources.CreateSyllabusSeriesCommand.execute')(function* ({
  actorId,
  ...series
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const qualificationDirectory = yield* QualificationDirectory
  const syllabusRepository = yield* SyllabusRepository

  return yield* transaction.run(
    staffChanges.perform(
      actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        const chambers = yield* qualificationDirectory.chambers

        if (!chambers.some(chamber => chamber.id === series.generalChamberId)) {
          return yield* new SyllabusNotFound()
        }

        const created = yield* syllabusRepository.createSeries(series)

        if (Option.isNone(created)) {
          return yield* new SyllabusConflict()
        }

        return created.value
      }),
      ({ id: resourceId }) => ({ operation: createSyllabusSeriesOperation, resourceId }),
    ),
  )
})
