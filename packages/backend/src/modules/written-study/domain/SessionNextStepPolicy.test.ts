import { describe, expect, it } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  favoritesStudySession,
  regularStudySession,
  reviewStudySession,
} from '@inzpro/domain/modules/learning/study-session'
import { Option } from 'effect'

import * as StudyFixtures from '../testing/StudyFixtures.js'
import * as SessionNextStepPolicy from './SessionNextStepPolicy.js'

const document = Option.some(StudyFixtures.documentId)
const wholePath = Option.none()

describe('SessionNextStepPolicy', () => {
  it.each([
    ['review of a document with more due', reviewStudySession, document, 2, 2, document],
    ['document review with due elsewhere', reviewStudySession, document, 0, 3, wholePath],
    ['path review with more due', reviewStudySession, wholePath, 1, 1, wholePath],
    ['study with a full review due', regularStudySession, document, 0, 25, wholePath],
  ] as const)('suggests a review after a %s', (_, kind, documentId, scope, path, suggested) => {
    expect(
      SessionNextStepPolicy.suggestedReview(
        { kind, documentId },
        { scope: QuestionCount.make(scope), path: QuestionCount.make(path) },
      ),
    ).toEqual(Option.some({ documentId: suggested }))
  })

  it.each([
    ['review with nothing due', reviewStudySession, document, 0, 0],
    ['path review with nothing due', reviewStudySession, wholePath, 0, 0],
    ['study with few due', regularStudySession, document, 24, 24],
    ['favourites session with a full review due', favoritesStudySession, wholePath, 30, 30],
  ] as const)('suggests no review after a %s', (_, kind, documentId, scope, path) => {
    expect(
      SessionNextStepPolicy.suggestedReview(
        { kind, documentId },
        { scope: QuestionCount.make(scope), path: QuestionCount.make(path) },
      ),
    ).toEqual(Option.none())
  })
})
