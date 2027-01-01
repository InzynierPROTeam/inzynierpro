import { describe, expect, it } from '@effect/vitest'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import {
  continueStudyNextStep,
  reviewNextStep,
  startStudyNextStep,
} from '@inzpro/domain/modules/learning/study-session'
import { pathOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Option } from 'effect'

import type { SessionPreview } from '../domain/SessionPreview.js'
import * as ApplicationFixtures from '../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../testing/StudyFixtures.js'
import * as OralStudyResponseMapper from './OralStudyResponseMapper.js'

const { openedAt, categoryId, questionIdOf, revisionIdOf } = StudyFixtures

const { pathId, count, optionIdOf, storedSession, storedQuestion, categoryPool } =
  ApplicationFixtures

const openedIso = UtcIsoDateTime.make('2027-01-10T10:00:00.000Z')

const addresses = new Map()

const category = { id: categoryId, name: 'Prawo budowlane' }

const note = {
  text: QuestionNoteText.make('Remember'),
  updatedAt: openedAt,
  refersToEarlierWording: false,
}

const settings = {
  canChangeQuestionCount: false,
  defaultQuestionCount: count(3),
  minimumQuestionCount: count(3),
  maximumQuestionCount: count(3),
}

const preview: SessionPreview = {
  groups: [],
  qualificationPathId: pathId,
  questionScope: pathOralQuestionScope,
  category: categoryPool(),
  settings,
  reportedInMyChamberQuestionCount: Option.none(),
}

describe('OralStudyResponseMapper', () => {
  it('describes a session with its category, status and progress', () => {
    expect(
      OralStudyResponseMapper.toSessionResponse(
        storedSession({ answeredCount: count(1), endedAt: Option.some(openedAt) }),
      ),
    ).toMatchObject({
      category,
      status: 'ended',
      progress: { total: 3, answered: 1, percent: 33, currentQuestion: 1 },
      endedAt: openedIso,
    })
  })

  it('shows the answer, the note and the assessment of a session question', () => {
    const response = OralStudyResponseMapper.toSessionQuestionResponse(
      {
        question: {
          ...storedQuestion,
          note: Option.some(note),
          selfAssessment: Option.some({ value: 'hard', assessedAt: openedAt }),
        },
        references: [],
      },
      addresses,
    )

    expect(response).toMatchObject({
      questionId: questionIdOf(1),
      oralRevisionId: revisionIdOf(1),
      references: [],
      note: { text: 'Remember', updatedAt: openedIso },
      selfAssessment: { value: 'hard', assessedAt: openedIso },
    })
  })

  it('describes the learning of a question', () => {
    const response = OralStudyResponseMapper.toQuestionDetailsResponse(
      {
        question: {
          questionId: questionIdOf(1),
          oralRevisionId: revisionIdOf(1),
          body: paragraphs('Question'),
          answer: paragraphs('Because'),
          expansion: Option.none(),
          learning: {
            hardCount: count(1),
            mediumCount: count(0),
            easyCount: count(0),
            hasEarlierAttempts: false,
            lastSelfAssessment: Option.some({ answeredAt: openedAt, rating: 'hard' }),
            reviewAvailableAt: Option.none(),
          },
          isFavorite: true,
          note: Option.none(),
          myChamberSourceKinds: [],
          reportedChambers: [],
          officialChambers: [],
          latestExamSession: Option.none(),
        },
        references: [],
      },
      addresses,
    )

    expect(response).toMatchObject({
      note: null,
      learning: {
        lastSelfAssessment: { rating: 'hard', answeredAt: openedIso },
        reviewAvailableAt: null,
      },
    })
  })

  it('adds the result counts to a summary and keeps unassessed results empty', () => {
    const result = { hard: count(1), medium: count(0), easy: count(2) }

    expect(
      OralStudyResponseMapper.toSessionSummaryResponse({ session: storedSession(), result }),
    ).toMatchObject({ id: StudyFixtures.sessionId, result })

    expect(
      OralStudyResponseMapper.toSessionQuestionResultResponse({
        position: storedQuestion.position,
        selfAssessment: Option.none(),
        isWithdrawn: true,
      }),
    ).toEqual({ position: 1, selfAssessment: null, isWithdrawn: true })
  })

  it('describes each next step', () => {
    expect(
      OralStudyResponseMapper.toSessionNextStepResponse({
        type: reviewNextStep,
        category: Option.none(),
        dueQuestionCount: count(4),
      }),
    ).toEqual({ type: reviewNextStep, category: null, dueQuestionCount: 4 })

    expect(
      OralStudyResponseMapper.toSessionNextStepResponse({
        type: continueStudyNextStep,
        session: storedSession(),
      }),
    ).toMatchObject({ type: continueStudyNextStep, session: { status: 'active' } })

    expect(
      OralStudyResponseMapper.toSessionNextStepResponse({ type: startStudyNextStep, preview }),
    ).toMatchObject({
      type: startStudyNextStep,
      preview: { reportedInMyChamberQuestionCount: null },
    })
  })

  it('describes the review and favourites previews', () => {
    expect(
      OralStudyResponseMapper.toReviewPreviewResponse({
        qualificationPathId: pathId,
        questionScope: pathOralQuestionScope,
        category: Option.some(categoryPool()),
        queue: { dueCount: count(0), nextDueAt: Option.some(openedAt) },
        settings: Option.none(),
        reportedInMyChamberQuestionCount: Option.none(),
      }),
    ).toMatchObject({ category, dueQuestionCount: 0, nextDueAt: openedIso, settings: null })

    expect(
      OralStudyResponseMapper.toFavoritesPreviewResponse({
        qualificationPathId: pathId,
        category: Option.none(),
        favoriteQuestionCount: count(3),
        settings: Option.some(settings),
      }),
    ).toMatchObject({ category: null, favoriteQuestionCount: 3, settings })
  })

  it('reveals the key of a quiz check only once it is answered', () => {
    const open = ApplicationFixtures.quizCheck()

    const answered = ApplicationFixtures.quizCheck({
      answer: Option.some({
        selectedOptionIds: [optionIdOf(2)],
        isCorrect: false,
        answeredAt: openedAt,
      }),
    })

    const hidden = OralStudyResponseMapper.toQuizCheckResponse(open, addresses)

    expect(hidden).toMatchObject({ result: null })
    expect(hidden.options).toEqual([
      { id: optionIdOf(1), text: 'Right' },
      { id: optionIdOf(2), text: 'Wrong' },
    ])
    expect(OralStudyResponseMapper.toQuizCheckResponse(answered, addresses).result).toMatchObject({
      isCorrect: false,
      correctOptionIds: [optionIdOf(1)],
      answeredAt: openedIso,
    })
    expect(OralStudyResponseMapper.revealedQuizCheckContents([open, answered])).toEqual([
      answered.explanation,
    ])
  })

  it('marks a quiz completed once every answerable check is answered', () => {
    const quiz = ApplicationFixtures.sessionQuiz({ answerableCount: count(2) })

    expect(OralStudyResponseMapper.toSessionQuizResponse(quiz).isCompleted).toBe(false)
    expect(
      OralStudyResponseMapper.toSessionQuizResponse({ ...quiz, answeredCount: count(2) })
        .isCompleted,
    ).toBe(true)
  })

  it('lists category, favourite and noted questions with resolved bodies', () => {
    const listed = { questionId: questionIdOf(1), body: paragraphs('Question'), category }

    expect(
      OralStudyResponseMapper.toCategoryQuestionResponse(
        {
          questionId: questionIdOf(1),
          body: paragraphs('Question'),
          isFavorite: true,
          hasNote: false,
        },
        addresses,
      ),
    ).toMatchObject({ questionId: questionIdOf(1), isFavorite: true })
    expect(
      OralStudyResponseMapper.toFavoriteQuestionResponse({ ...listed, hasNote: true }, addresses),
    ).toMatchObject({ category, hasNote: true })
    expect(
      OralStudyResponseMapper.toQuestionNoteResponse(
        { ...listed, isWithdrawn: false, isFavorite: false, note },
        addresses,
      ),
    ).toMatchObject({ note: { text: 'Remember', updatedAt: openedIso } })
  })
})
