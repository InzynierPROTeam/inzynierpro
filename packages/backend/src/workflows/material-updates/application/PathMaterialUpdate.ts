import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import { materialUpdateNotification } from '@inzpro/domain/modules/notifications/notification'
import { examAccessScopeValues } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, DateTime, Effect, Option } from 'effect'
import { NotificationDelivery } from '~backend/modules/notifications/public.js'
import { LearnerPaths } from '~backend/modules/preparation/public.js'

import {
  firstMaterialUpdateLookback,
  type MaterialChanges,
  type MaterialUpdateRunId,
  type StartedMaterialUpdate,
} from '../domain/MaterialUpdate.js'
import * as MaterialUpdatePolicy from '../domain/MaterialUpdatePolicy.js'
import { MaterialUpdateReader } from './ports/MaterialUpdateReader.js'
import { MaterialUpdateRepository } from './ports/MaterialUpdateRepository.js'

const learnerBatchSize = 500

const notifyActiveLearners = Effect.fnUntraced(function* <E, R>(
  pathId: QualificationPathId,
  materialUpdateId: MaterialUpdateId,
  changes: MaterialChanges,
  audience: (userIds: ReadonlyArray<UserId>) => Effect.Effect<ReadonlyArray<UserId>, E, R>,
) {
  const learnerPaths = yield* LearnerPaths
  const createdAt = yield* DateTime.now

  let after = Option.none<UserId>()
  let learnerCount = 0

  do {
    const learners = yield* learnerPaths.activeLearners(pathId, after, learnerBatchSize)
    const addressed = new Set(yield* audience(learners.map(learner => learner.userId)))

    yield* Effect.forEach(examAccessScopeValues, accessScope => {
      const counts = MaterialUpdatePolicy.noticeCounts(changes, accessScope)

      const userIds = learners
        .filter(learner => learner.accessScope === accessScope && addressed.has(learner.userId))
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

const collectQuestionChanges = Effect.fnUntraced(function* (
  pathId: QualificationPathId,
  { id, window }: StartedMaterialUpdate,
) {
  const materialUpdateRepository = yield* MaterialUpdateRepository
  const materialUpdateReader = yield* MaterialUpdateReader
  const events = yield* materialUpdateReader.questionEvents(pathId, window)

  const changes = {
    written: MaterialUpdatePolicy.changedQuestions(events.written),
    oral: MaterialUpdatePolicy.changedQuestions(events.oral),
  }

  if (changes.written.length === 0 && changes.oral.length === 0) {
    return
  }

  yield* materialUpdateRepository.recordChanges(id, changes)
  yield* notifyActiveLearners(pathId, id, changes, userIds => Effect.succeed(userIds))
})

const collectScopeChanges = Effect.fnUntraced(function* (
  pathId: QualificationPathId,
  { window }: StartedMaterialUpdate,
) {
  const materialUpdateRepository = yield* MaterialUpdateRepository
  const materialUpdateReader = yield* MaterialUpdateReader

  for (const { versionId, written } of yield* materialUpdateReader.scopeChanges(pathId, window)) {
    const started = yield* materialUpdateRepository.startScopeChange(pathId, versionId, window.from)

    if (Option.isNone(started)) {
      continue
    }

    const changes = { written, oral: [] }

    yield* materialUpdateRepository.recordChanges(started.value, changes)
    yield* notifyActiveLearners(pathId, started.value, changes, userIds =>
      materialUpdateReader.studying(pathId, versionId, userIds),
    )
  }
})

export const collectPathUpdate = Effect.fn('MaterialUpdates.PathMaterialUpdate.collectPathUpdate')(
  function* (pathId: QualificationPathId, runId: MaterialUpdateRunId) {
    const materialUpdateRepository = yield* MaterialUpdateRepository

    const started = yield* materialUpdateRepository.start(
      pathId,
      runId,
      firstMaterialUpdateLookback,
    )

    if (Option.isNone(started)) {
      return
    }

    yield* collectQuestionChanges(pathId, started.value)
    yield* collectScopeChanges(pathId, started.value)
  },
)
