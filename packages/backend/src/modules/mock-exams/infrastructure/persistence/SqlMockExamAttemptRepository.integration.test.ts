import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { Effect } from 'effect'
import { examRuntime, publishExam } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as ExamLearner from '../../testing/ExamLearner.js'
import { mockExamPortContract } from '../../testing/MockExamPortContract.js'

const newExam = Effect.gen(function* () {
  const exam = yield* publishExam({ sections: [{ drawn: 2 }], passThreshold: 1 })
  const { userId } = yield* ExamLearner.onboardedLearner()

  return {
    userId,
    pathId: exam.pathId,
    goalVersion: UserExamGoalVersion.make(1),
    blueprintId: exam.blueprintId,
    blueprintVersion: exam.version,
    questions: exam.sections.flatMap(({ position, questions }) =>
      questions.map(({ id, revisionId, answers }) => ({
        section: position,
        questionId: id,
        questionRevisionId: revisionId,
        answerIds: answers.map(answer => answer.id),
        correctAnswerId: answers.find(answer => answer.isCorrect)!.id,
      })),
    ),
  }
})

integration('the SQL mock exam adapters', shared => {
  shared.layer(examRuntime)(it => {
    mockExamPortContract(it, newExam)
  })
})
