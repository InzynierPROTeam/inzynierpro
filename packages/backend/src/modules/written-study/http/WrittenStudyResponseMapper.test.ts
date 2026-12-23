import { describe, expect, it } from '@effect/vitest'
import * as contracts from '@inzpro/api-contracts/modules/written-study/responses'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import {
  continueStudyNextStep,
  reviewNextStep,
  SessionQuestionPosition,
  startStudyNextStep,
} from '@inzpro/domain/modules/learning/study-session'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Option, Schema } from 'effect'
import { noLearningRewards } from '~backend/modules/learning-xp/public.js'

import type { SessionNextStep } from '../domain/SessionNextStep.js'
import * as ApplicationFixtures from '../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../testing/StudyFixtures.js'
import * as WrittenStudyResponseMapper from './WrittenStudyResponseMapper.js'

const { openedAt, documentId, questionIdOf, revisionIdOf, correctAnswerIdOf } = StudyFixtures

const openedIso = UtcIsoDateTime.make('2027-01-10T10:00:00.000Z')

const document = { id: documentId, abbreviation: 'PB', title: 'Prawo budowlane' }

const note = {
  text: QuestionNoteText.make('Remember'),
  updatedAt: openedAt,
  refersToEarlierWording: false,
}

const addresses = new Map<never, string>()

const conforming = <A, I>(contract: Schema.Codec<A, I>, response: A) => {
  expect(Schema.decodeSync(Schema.toType(contract))(response)).toEqual(response)

  return response
}

const session = ApplicationFixtures.storedSession({
  answeredCount: ApplicationFixtures.count(2),
  currentPosition: SessionQuestionPosition.make(3),
  endedAt: Option.some(openedAt),
})

const preview = {
  qualificationPathId: ApplicationFixtures.pathId,
  document: ApplicationFixtures.documentPool(8, 0),
  mode: 'written-study' as const,
  questionSelection: 'uncovered' as const,
  availableQuestionCount: ApplicationFixtures.count(8),
  settings: {
    defaultQuestionCount: ApplicationFixtures.count(8),
    canChangeQuestionCount: false,
    minimumQuestionCount: ApplicationFixtures.count(8),
    maximumQuestionCount: ApplicationFixtures.count(8),
  },
}

describe('WrittenStudyResponseMapper', () => {
  it('shows the progress of a session', () => {
    expect(
      conforming(contracts.StudySession, WrittenStudyResponseMapper.toSessionResponse(session)),
    ).toEqual({
      id: session.id,
      kind: 'study',
      status: 'ended',
      progress: { total: 3, answered: 2, skipped: 0, percent: 67, currentQuestion: 3 },
      createdAt: openedIso,
      endedAt: openedIso,
    })
  })

  it('names the document of the latest session and drops a session without one', () => {
    expect(Option.getOrThrow(WrittenStudyResponseMapper.toLatestSessionResponse(session))).toEqual(
      expect.objectContaining({ document }),
    )
    expect(
      WrittenStudyResponseMapper.toLatestSessionResponse({
        ...session,
        documentId: Option.none(),
      }),
    ).toEqual(Option.none())
  })

  it('sums up a session with its document and score', () => {
    const summary = conforming(
      contracts.StudySessionSummary,
      WrittenStudyResponseMapper.toSessionSummaryResponse({
        session,
        result: {
          correct: ApplicationFixtures.count(1),
          incorrect: ApplicationFixtures.count(1),
          assisted: ApplicationFixtures.count(0),
        },
      }),
    )

    expect(summary.document).toEqual(document)
    expect(summary.result).toEqual({ correct: 1, incorrect: 1, assisted: 0, correctPercent: 33 })
  })

  it('writes a session question with its answer and note', () => {
    const response = conforming(
      contracts.SessionQuestion,
      WrittenStudyResponseMapper.toSessionQuestionResponse(
        {
          references: [],
          question: {
            sessionId: StudyFixtures.sessionId,
            position: SessionQuestionPosition.make(1),
            questionId: questionIdOf(1),
            questionRevisionId: revisionIdOf(1),
            body: 'Question',
            explanation: paragraphs('Because'),
            answers: [{ id: correctAnswerIdOf(1), text: 'A', isCorrect: true }],
            isWithdrawn: false,
            explanationOpenedAt: Option.some(openedAt),
            noteOpenedAt: Option.none(),
            answer: Option.some({
              answerId: correctAnswerIdOf(1),
              isCorrect: true,
              isAssisted: true,
              answeredAt: openedAt,
            }),
            isFavorite: true,
            note: Option.some(note),
          },
        },
        addresses,
      ),
    )

    expect(response).toMatchObject({
      explanationOpenedAt: openedIso,
      noteOpenedAt: null,
      answer: { isAssisted: true, answeredAt: openedIso },
      note: { text: 'Remember', updatedAt: openedIso },
      references: [],
    })
  })

  it('writes the details of a question never answered', () => {
    const response = conforming(
      contracts.QuestionDetails,
      WrittenStudyResponseMapper.toQuestionDetailsResponse(
        {
          references: [],
          question: {
            questionId: questionIdOf(1),
            questionRevisionId: revisionIdOf(1),
            body: 'Question',
            answers: [],
            explanation: paragraphs('Because'),
            learning: {
              answerCount: ApplicationFixtures.count(0),
              correctCount: ApplicationFixtures.count(0),
              hasEarlierAttempts: false,
              lastAnswer: Option.none(),
              reviewAvailableAt: Option.some(openedAt),
            },
            isFavorite: false,
            note: Option.none(),
          },
        },
        addresses,
      ),
    )

    expect(response.learning).toMatchObject({ lastAnswer: null, reviewAvailableAt: openedIso })
    expect(response.note).toBeNull()
  })

  it('writes a result without an answer', () => {
    expect(
      conforming(
        contracts.SessionQuestionResult,
        WrittenStudyResponseMapper.toSessionQuestionResultResponse({
          position: SessionQuestionPosition.make(1),
          answer: Option.none(),
          isWithdrawn: true,
        }),
      ),
    ).toEqual({ position: 1, answer: null, isWithdrawn: true })
  })

  it('writes the review and favourites previews', () => {
    expect(
      conforming(
        contracts.ReviewPreview,
        WrittenStudyResponseMapper.toReviewPreviewResponse({
          qualificationPathId: ApplicationFixtures.pathId,
          document: Option.none(),
          queue: { dueCount: ApplicationFixtures.count(0), nextDueAt: Option.some(openedAt) },
          settings: Option.none(),
        }),
      ),
    ).toMatchObject({ document: null, dueQuestionCount: 0, nextDueAt: openedIso, settings: null })
    expect(
      conforming(
        contracts.FavoritesPreview,
        WrittenStudyResponseMapper.toFavoritesPreviewResponse({
          qualificationPathId: ApplicationFixtures.pathId,
          document: Option.some(document),
          favoriteQuestionCount: ApplicationFixtures.count(0),
          settings: Option.none(),
        }),
      ),
    ).toMatchObject({ document, settings: null })
  })

  const nextSteps: ReadonlyArray<{
    readonly name: string
    readonly step: SessionNextStep
    readonly response: object
  }> = [
    {
      name: 'review',
      step: {
        type: reviewNextStep,
        document: Option.none(),
        dueCount: ApplicationFixtures.count(3),
      },
      response: { type: reviewNextStep, document: null, dueQuestionCount: 3 },
    },
    {
      name: 'continue',
      step: { type: continueStudyNextStep, session },
      response: { type: continueStudyNextStep, session: { id: session.id, document } },
    },
    {
      name: 'start',
      step: { type: startStudyNextStep, preview },
      response: { type: startStudyNextStep, preview },
    },
  ]

  it.each(nextSteps)('writes the $name next step', ({ step, response }) => {
    const written = Option.getOrThrow(WrittenStudyResponseMapper.toSessionNextStepResponse(step))

    expect(conforming(contracts.SessionNextStep, written)).toMatchObject(response)
  })

  it('writes notes and rewards', () => {
    expect(
      conforming(
        contracts.QuestionNoteResult,
        WrittenStudyResponseMapper.toQuestionNoteResultResponse({
          questionId: questionIdOf(1),
          note: Option.none(),
        }),
      ),
    ).toEqual({ questionId: questionIdOf(1), note: null })
    expect(
      conforming(
        contracts.QuestionNoteItem,
        WrittenStudyResponseMapper.toQuestionNoteItemResponse({
          questionId: questionIdOf(1),
          body: 'Question',
          document,
          isWithdrawn: false,
          isFavorite: false,
          note,
        }),
      ).note.updatedAt,
    ).toBe(openedIso)
    expect(WrittenStudyResponseMapper.toRewardsResponse(noLearningRewards)).toEqual({
      roundReward: null,
      badges: [],
    })
  })
})
