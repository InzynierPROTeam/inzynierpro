import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { Effect } from 'effect'
import { examConfiguration } from '~backend/testing/ExamContent.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import type { DailyPlanKey } from '../../application/ports/DailyPlanRepository.js'
import * as Learning from '../../layers.js'
import { dailyPlanRepositoryContract } from '../../testing/DailyPlanRepositoryContract.js'

const newKey = Effect.gen(function* () {
  const learner = yield* signedInVisitor

  const path = yield* learner.client.Preparation.CompleteOnboarding({
    payload: examConfiguration,
  })

  const key: DailyPlanKey = {
    userId: learner.userId,
    pathId: path.qualificationPathId,
    part: writtenExamAccess,
  }

  return key
})

integration('SqlDailyPlanRepository', shared => {
  shared.layer(onTestDatabase(Learning.adapters))(it => {
    dailyPlanRepositoryContract(it, newKey)
  })
})
