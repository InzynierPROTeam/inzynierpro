import { Effect } from 'effect'
import { examConfiguration } from '~backend/testing/ExamContent.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

export const onboardedLearner = Effect.gen(function* () {
  const learner = yield* signedInVisitor

  yield* learner.client.Preparation.CompleteOnboarding({ payload: examConfiguration })

  return learner
})
