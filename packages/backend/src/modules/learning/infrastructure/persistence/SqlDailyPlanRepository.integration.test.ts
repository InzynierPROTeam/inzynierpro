import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { Effect } from 'effect'
import { examConfiguration, otherExamConfiguration } from '~backend/testing/ExamContent.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import type { DailyPlanKey } from '../../application/ports/DailyPlanRepository.js'
import * as Learning from '../../layers.js'
import { dailyPlanRepositoryContract } from '../../testing/DailyPlanRepositoryContract.js'

const onboarded = Effect.gen(function* () {
  const learner = yield* signedInVisitor

  const keyOn = Effect.fnUntraced(function* (payload: typeof examConfiguration) {
    const path = yield* learner.client.Preparation.CompleteOnboarding({ payload })

    const key: DailyPlanKey = {
      userId: learner.userId,
      pathId: path.qualificationPathId,
      part: writtenExamAccess,
    }

    return key
  })

  return { keyOn, key: yield* keyOn(examConfiguration) }
})

const newKey = Effect.map(onboarded, ({ key }) => key)

const newKeysOnTwoPaths = Effect.gen(function* () {
  const { keyOn, key } = yield* onboarded

  return [key, yield* keyOn(otherExamConfiguration)] as const
})

integration('SqlDailyPlanRepository', shared => {
  shared.layer(onTestDatabase(Learning.adapters))(it => {
    dailyPlanRepositoryContract(it, newKey, newKeysOnTwoPaths)
  })
})
