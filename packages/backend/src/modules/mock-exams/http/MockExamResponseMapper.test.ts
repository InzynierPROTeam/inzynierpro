import { describe, expect, it } from '@effect/vitest'
import * as contracts from '@inzpro/api-contracts/modules/mock-exams/responses'
import { Cursor } from '@inzpro/domain/common/pagination'
import { Percent } from '@inzpro/domain/common/percent'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import {
  ExamDurationMinutes,
  ExamSectionName,
  ExamSectionPosition,
  noExamBlueprint,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  ExamActiveSeconds,
  ExamPauseCount,
  submittedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Option, Schema } from 'effect'

import type { MockExamResult } from '../domain/ExamScoringPolicy.js'
import { MockExamAttempt } from '../domain/MockExamAttempt.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as MockExamResponseMapper from './MockExamResponseMapper.js'

const { attemptFields, minutesIn, summaryOf } = AttemptFixtures

const iso = (minutes: number) => DateTime.formatIso(minutesIn(minutes))

const resumedOnce = {
  ...attemptFields,
  closedPauses: [{ pausedAt: minutesIn(1), endedAt: minutesIn(2) }],
}

const stillRunning = { finishedAt: null, endReason: null, pauseCount: 0, pauseSeconds: 0 }

const onePause = { pauseCount: 1, pauseSeconds: 60 }

const endings = [
  {
    status: 'in-progress',
    attempt: MockExamAttempt.cases.InProgress.make(resumedOnce),
    ending: stillRunning,
  },
  {
    status: 'paused',
    attempt: MockExamAttempt.cases.Paused.make({ ...resumedOnce, pausedAt: minutesIn(3) }),
    ending: stillRunning,
  },
  {
    status: 'finished',
    attempt: MockExamAttempt.cases.Finished.make({
      ...resumedOnce,
      finishedAt: minutesIn(4),
      endReason: submittedAttempt,
    }),
    ending: { ...onePause, finishedAt: iso(4), endReason: submittedAttempt },
  },
  {
    status: 'abandoned',
    attempt: MockExamAttempt.cases.Abandoned.make({ ...resumedOnce, abandonedAt: minutesIn(4) }),
    ending: { ...onePause, finishedAt: iso(4), endReason: null },
  },
]

const result: MockExamResult = {
  correct: QuestionCount.make(1),
  incorrect: QuestionCount.make(0),
  unanswered: QuestionCount.make(1),
  scored: QuestionCount.make(2),
  percent: Percent.make(50),
  passed: Option.none(),
  activeSeconds: ExamActiveSeconds.make(180),
  pauseCount: ExamPauseCount.make(0),
  pauseSeconds: ExamActiveSeconds.make(0),
  sections: [],
}

const sections = [1, 2].map(position => ({
  position: ExamSectionPosition.make(position),
  name: ExamSectionName.make(`Section ${position}`),
  questionCount: QuestionCount.make(position),
}))

describe('MockExamResponseMapper', () => {
  it.each(endings)('describes an attempt that is $status', ({ status, attempt, ending }) => {
    const response = MockExamResponseMapper.toSummaryResponse(summaryOf(attempt))

    expect(response).toEqual({
      ...ending,
      id: attemptFields.id,
      retryOf: null,
      earnedXp: 0,
      badges: [],
      status,
      startedAt: iso(0),
      result: null,
    })
    expect(Schema.is(contracts.MockExamAttemptSummary)(response)).toBe(true)
  })

  it('leaves the verdict of a result without one empty', () => {
    const response = MockExamResponseMapper.toSummaryResponse({
      ...summaryOf(AttemptFixtures.finished),
      result: Option.some(result),
    })

    expect(response.result).toEqual({ ...result, passed: null })
    expect(Schema.is(contracts.MockExamAttemptSummary)(response)).toBe(true)
  })

  it('tells the time, the threshold and the size of an attempt', () => {
    const response = MockExamResponseMapper.toAttemptResponse({
      ...AttemptFixtures.detailsOf(AttemptFixtures.inProgress),
      sections,
      retryQuestionCount: QuestionCount.make(0),
      serverTime: minutesIn(2),
      deadline: minutesIn(10),
      passThreshold: QuestionCount.make(2),
    })

    expect(response).toMatchObject({
      serverTime: iso(2),
      deadline: iso(10),
      durationMinutes: 10,
      passThreshold: 2,
      questionCount: 3,
      sections,
    })
    expect(Schema.is(contracts.MockExamAttempt)(response)).toBe(true)
  })

  it('counts the questions of a previewed blueprint', () => {
    const offered = sections.map(section => ({
      ...section,
      availableQuestionCount: section.questionCount,
      documents: [],
    }))

    const response = MockExamResponseMapper.toPreviewResponse({
      qualificationPathId: attemptFields.pathId,
      blueprint: Option.some({
        id: attemptFields.blueprintId,
        version: attemptFields.blueprintVersion,
        durationMinutes: ExamDurationMinutes.make(10),
        passThreshold: QuestionCount.make(2),
        sections: offered,
      }),
      unavailableReason: Option.none(),
      unfinishedAttempt: Option.some(summaryOf(AttemptFixtures.inProgress)),
    })

    expect(response).toEqual({
      qualificationPathId: attemptFields.pathId,
      blueprint: { durationMinutes: 10, questionCount: 3, passThreshold: 2, sections: offered },
      unavailableReason: null,
      unfinishedAttempt: MockExamResponseMapper.toSummaryResponse(
        summaryOf(AttemptFixtures.inProgress),
      ),
    })
    expect(Schema.is(contracts.MockExamPreview)(response)).toBe(true)
  })

  it('previews a path without a blueprint as empty', () => {
    const response = MockExamResponseMapper.toPreviewResponse({
      qualificationPathId: attemptFields.pathId,
      blueprint: Option.none(),
      unavailableReason: Option.some(noExamBlueprint),
      unfinishedAttempt: Option.none(),
    })

    expect(response).toEqual({
      qualificationPathId: attemptFields.pathId,
      blueprint: null,
      unavailableReason: noExamBlueprint,
      unfinishedAttempt: null,
    })
  })

  it('keeps the answering time of a question to itself', () => {
    const response = MockExamResponseMapper.toQuestionResponse({
      ...AttemptFixtures.unansweredQuestion,
      answeredAt: Option.some(minutesIn(1)),
      selectedAnswerId: Option.some(AttemptFixtures.answerId(2)),
    })

    expect(response).not.toHaveProperty('answeredAt')
    expect(response.selectedAnswerId).toBe(AttemptFixtures.answerId(2))
    expect(Schema.is(contracts.AttemptQuestion)(response)).toBe(true)
  })

  it('reveals the answer, sources and note of a reviewed question', () => {
    const note = {
      text: QuestionNoteText.make('Remember'),
      updatedAt: minutesIn(5),
      refersToEarlierWording: true,
    }

    const response = MockExamResponseMapper.toReviewQuestionResponse(
      {
        ...AttemptFixtures.unansweredQuestion,
        correctAnswerId: AttemptFixtures.answerId(1),
        explanation: paragraphs('Because'),
        references: [],
        isFavorite: true,
        note: Option.some(note),
      },
      new Map(),
    )

    expect(response).toMatchObject({
      correctAnswerId: AttemptFixtures.answerId(1),
      explanation: { content: paragraphs('Because'), assets: [] },
      references: [],
      isFavorite: true,
      selectedAnswerId: null,
      note: { ...note, updatedAt: iso(5) },
    })
    expect(Schema.is(contracts.AttemptReviewQuestion)(response)).toBe(true)
  })

  it.each([
    { meta: { hasMore: false, nextCursor: undefined }, shown: { hasMore: false } },
    {
      meta: { hasMore: true, nextCursor: Cursor.make('next') },
      shown: { hasMore: true, nextCursor: 'next' },
    },
  ])('pages with $shown', ({ meta, shown }) => {
    const response = MockExamResponseMapper.toPageResponse({ data: [], meta })

    expect(response.meta).toStrictEqual(shown)
  })
})
