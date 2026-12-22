import { layer } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  ExamSectionName,
  ExamSectionPosition,
  firstExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Duration, Effect, Layer } from 'effect'
import { SecureRandom } from 'effect/crypto'

import * as InMemoryMockExams from './InMemoryMockExams.js'
import { mockExamPortContract } from './MockExamPortContract.js'

const section = ExamSectionPosition.make(1)

const uuid = (suffix: number) => `0190a000-0000-7000-8000-${String(suffix).padStart(12, '0')}`

const questions = [1, 2].map(question => {
  const answerIds = [1, 2].map(answer => QuestionAnswerId.make(uuid(question * 10 + answer)))

  return {
    section,
    questionId: WrittenQuestionId.make(uuid(question * 100)),
    questionRevisionId: QuestionRevisionId.make(uuid(question * 1000)),
    body: `Question ${question}`,
    answerIds,
    answers: answerIds.map(id => ({ id, text: id })),
    correctAnswerId: answerIds[0]!,
  }
})

const paper = {
  passThreshold: QuestionCount.make(1),
  duration: Duration.minutes(10),
  sections: [{ position: section, name: ExamSectionName.make('Section') }],
  questions,
}

const newExam = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7()).pipe(
  Effect.map(id => ({
    userId: UserId.make(id),
    pathId: QualificationPathId.make(uuid(1)),
    goalVersion: UserExamGoalVersion.make(1),
    blueprintId: InMemoryMockExams.blueprintId,
    blueprintVersion: firstExamBlueprintVersion,
    questions,
  })),
)

layer(Layer.provideMerge(InMemoryMockExams.layer(paper), SecureRandom.layerWebCrypto))(
  'in-memory mock exam ports',
  it => {
    mockExamPortContract(it, newExam)
  },
)
