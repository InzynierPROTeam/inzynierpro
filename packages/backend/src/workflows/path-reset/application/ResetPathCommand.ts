import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { MockExamAccountData } from '~backend/modules/mock-exams/public.js'
import { OralStudyAccountData } from '~backend/modules/oral-study/public.js'
import {
  PathAssignments,
  PreparationAccess,
  PreparationAccountData,
} from '~backend/modules/preparation/public.js'
import { WrittenStudyAccountData } from '~backend/modules/written-study/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { PathReset } from '../domain/PathReset.js'
import { StaleUserQualificationPath } from '../domain/PathResetErrors.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly expectedVersion: UserQualificationPathVersion
}

export const execute = Effect.fn('PathReset.ResetPathCommand.execute')(function* ({
  userId,
  pathId,
  expectedVersion,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const pathAssignments = yield* PathAssignments
  const preparationAccess = yield* PreparationAccess
  const mockExamAccountData = yield* MockExamAccountData
  const writtenStudyAccountData = yield* WrittenStudyAccountData
  const oralStudyAccountData = yield* OralStudyAccountData
  const preparationAccountData = yield* PreparationAccountData

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)
      yield* pathAssignments.lockForUpdate(userId, pathId)

      const assignment = yield* preparationAccess.require(userId, pathId, { includeArchived: true })

      if (expectedVersion !== assignment.version) {
        return yield* new StaleUserQualificationPath()
      }

      yield* mockExamAccountData.resetPath(userId, pathId)
      yield* writtenStudyAccountData.resetPath(userId, pathId)
      yield* oralStudyAccountData.resetPath(userId, pathId)
      yield* preparationAccountData.resetPath(userId, pathId)

      return {
        qualificationPathId: pathId,
        version: yield* pathAssignments.advanceVersion(userId, pathId),
      } satisfies PathReset
    }),
  )
})
