import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { Array as Arr, Schema } from 'effect'

import type { SessionCandidate } from '../../domain/StudyMaterial.js'

export const CandidateRow = Schema.Struct({
  questionId: WrittenQuestionId,
  questionRevisionId: QuestionRevisionId,
  answerId: QuestionAnswerId,
})

export const toCandidates = (
  rows: ReadonlyArray<typeof CandidateRow.Type>,
): ReadonlyArray<SessionCandidate> =>
  Object.values(Arr.groupBy(rows, row => row.questionRevisionId)).map(options => ({
    questionId: options[0].questionId,
    questionRevisionId: options[0].questionRevisionId,
    answerIds: options.map(option => option.answerId),
  }))
