import { describe, expect, it } from '@effect/vitest'
import { Cursor } from '@inzpro/domain/common/pagination'
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Option } from 'effect'
import { QuestionReferencesService } from '~backend/modules/learning-content/public.js'
import { PathPermissionDenied } from '~backend/modules/preparation/public.js'
import { WrittenQuestionAnnotations } from '~backend/modules/written-study/public.js'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as LearnerPathFixtures from '../testing/LearnerPathFixtures.js'
import * as GetAttemptReviewQuery from './GetAttemptReviewQuery.js'
import { MockExamAttemptReader, type ReviewedQuestion } from './ports/MockExamAttemptReader.js'

const reviewed = (number: number): ReviewedQuestion => ({
  ...AttemptFixtures.unansweredQuestion,
  questionId: WrittenQuestionId.make(AttemptFixtures.uuid(400 + number)),
  questionRevisionId: QuestionRevisionId.make(AttemptFixtures.uuid(500 + number)),
  correctAnswerId: AttemptFixtures.answerId(1),
  explanation: paragraphs('Because'),
})

const questions = [reviewed(1), reviewed(2), reviewed(3)]

const [noted, outdated, plain] = questions

const earlierRevision = QuestionRevisionId.make(AttemptFixtures.uuid(600))

const note = { text: QuestionNoteText.make('Remember'), updatedAt: AttemptFixtures.startedAt }

const annotations = new Map([
  [
    noted!.questionId,
    {
      isFavorite: true,
      note: Option.some({ ...note, questionRevisionId: noted!.questionRevisionId }),
    },
  ],
  [
    outdated!.questionId,
    { isFavorite: false, note: Option.some({ ...note, questionRevisionId: earlierRevision }) },
  ],
])

type Cited = Effect.Success<ReturnType<QuestionReferencesService['Service']['writtenMany']>>

const reference: NonNullable<ReturnType<Cited['get']>>[number] = {
  documentCode: ReferenceDocumentCode.make('building-law'),
  documentAbbreviation: 'PB',
  documentTitle: 'Building law',
  address: Option.none(),
  page: Option.none(),
  kind: 'direct_basis',
  isCritical: true,
  isLinked: false,
  historicalEditionId: Option.none(),
  excerpt: Option.none(),
}

const meta = { hasMore: true, nextCursor: Cursor.make('next') }

const sources = Layer.mergeAll(
  LearnerPathFixtures.assignedPath(),
  Layer.mock(MockExamAttemptReader)({
    review: () => Effect.succeed({ data: questions, meta }),
  }),
  Layer.mock(WrittenQuestionAnnotations)({ of: () => Effect.succeed(annotations) }),
  Layer.mock(QuestionReferencesService)({
    writtenMany: () => Effect.succeed(new Map([[noted!.questionRevisionId, [reference]]])),
  }),
)

describe('GetAttemptReviewQuery', () => {
  it.effect('adds to each question its sources, favourite mark and note', () =>
    Effect.gen(function* () {
      const page = yield* GetAttemptReviewQuery.execute({ ...AttemptFixtures.attemptKey, page: {} })

      expect(page).toEqual({
        meta,
        data: [
          {
            ...noted,
            references: [reference],
            isFavorite: true,
            note: Option.some({ ...note, refersToEarlierWording: false }),
          },
          {
            ...outdated,
            references: [],
            isFavorite: false,
            note: Option.some({ ...note, refersToEarlierWording: true }),
          },
          { ...plain, references: [], isFavorite: false, note: Option.none() },
        ],
      })
    }).pipe(Effect.provide(sources)),
  )

  it.effect('reviews nothing for a learner without access to the path', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetAttemptReviewQuery.execute({ ...AttemptFixtures.attemptKey, page: {} }),
      )

      expect(failure).toEqual(new PathPermissionDenied())
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          LearnerPathFixtures.unassignedPath,
          Layer.mock(MockExamAttemptReader)({}),
          Layer.mock(WrittenQuestionAnnotations)({}),
          Layer.mock(QuestionReferencesService)({}),
        ),
      ),
    ),
  )
})
