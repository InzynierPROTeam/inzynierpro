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

const category = Option.some(StudyFixtures.categoryId)
const wholePath = Option.none()

describe('SessionNextStepPolicy', () => {
  it.each([
    ['review of a category with more due', reviewStudySession, category, 2, 2, category],
    ['category review with due elsewhere', reviewStudySession, category, 0, 3, wholePath],
    ['path review with more due', reviewStudySession, wholePath, 1, 1, wholePath],
    ['study with a full review due', regularStudySession, category, 0, 25, wholePath],
  ] as const)('suggests a review after a %s', (_, kind, categoryId, scope, path, suggested) => {
    expect(
      SessionNextStepPolicy.suggestedReview(
        { kind, categoryId },
        { scope: QuestionCount.make(scope), path: QuestionCount.make(path) },
      ),
    ).toEqual(Option.some({ categoryId: suggested }))
  })

  it.each([
    ['review with nothing due', reviewStudySession, category, 0, 0],
    ['path review with nothing due', reviewStudySession, wholePath, 0, 0],
    ['study with few due', regularStudySession, category, 9, 9],
    ['favourites session with a full review due', favoritesStudySession, wholePath, 30, 30],
  ] as const)('suggests no review after a %s', (_, kind, categoryId, scope, path) => {
    expect(
      SessionNextStepPolicy.suggestedReview(
        { kind, categoryId },
        { scope: QuestionCount.make(scope), path: QuestionCount.make(path) },
      ),
    ).toEqual(Option.none())
  })
})
