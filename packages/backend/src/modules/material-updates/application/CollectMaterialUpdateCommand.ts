import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import { materialUpdateNotification } from '@inzpro/domain/modules/notifications/notification'
import { examAccessScopeValues } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { NotificationDelivery } from '~backend/modules/notifications/public.js'
import { PreparationReader } from '~backend/modules/preparation/application/PreparationReader.js'

import {
  firstMaterialUpdateLookback,
  type MaterialChanges,
  type MaterialUpdateRunId,
} from '../domain/MaterialUpdateModel.js'
import { changedQuestions, noticeCounts } from '../domain/MaterialUpdateRules.js'
import { MaterialUpdateReader } from './MaterialUpdateReader.js'
import { MaterialUpdateRepository } from './MaterialUpdateRepository.js'

const learnerBatchSize = 500

const notifyActiveLearners = Effect.fn('MaterialUpdates.notifyActiveLearners')(function* (
  pathId: QualificationPathId,
  materialUpdateId: MaterialUpdateId,
  changes: MaterialChanges,
) {
  const preparationReader = yield* PreparationReader
  const createdAt = yield* DateTime.now

  let after = Option.none<UserId>()
  let learnerCount = 0

  do {
    const learners = yield* preparationReader.activeLearners(pathId, after, learnerBatchSize)

    yield* Effect.forEach(examAccessScopeValues, accessScope => {
      const counts = noticeCounts(changes, accessScope)

      const userIds = learners
        .filter(learner => learner.accessScope === accessScope)
        .map(learner => learner.userId)

      return Option.match(counts, {
        onNone: () => Effect.void,
        onSome: questionCounts =>
          NotificationDelivery.use(notificationDelivery =>
            notificationDelivery.deliver(
              userIds,
              {
                kind: materialUpdateNotification,
                materialUpdateId,
                qualificationPathId: pathId,
                ...questionCounts,
              },
              createdAt,
            ),
          ),
      })
    })

    learnerCount = learners.length
    after = Option.map(Arr.last(learners), learner => learner.userId)
  } while (learnerCount === learnerBatchSize)
})

export const collectMaterialUpdate = Effect.fn('MaterialUpdates.collectMaterialUpdate')(function* (
  pathId: QualificationPathId,
  runId: MaterialUpdateRunId,
) {
  const transaction = yield* Transaction

  yield* transaction.run(
    Effect.gen(function* () {
      const materialUpdateRepository = yield* MaterialUpdateRepository
      const materialUpdateReader = yield* MaterialUpdateReader

      const started = yield* materialUpdateRepository.start(
        pathId,
        runId,
        firstMaterialUpdateLookback,
      )

      if (Option.isNone(started)) {
        return
      }

      const events = yield* materialUpdateReader.questionEvents(pathId, started.value.window)

      const changes = {
        written: changedQuestions(events.written),
        oral: changedQuestions(events.oral),
      }

      if (changes.written.length === 0 && changes.oral.length === 0) {
        return
      }

      yield* materialUpdateRepository.recordChanges(started.value.id, changes)
      yield* notifyActiveLearners(pathId, started.value.id, changes)
    }),
  )
})
