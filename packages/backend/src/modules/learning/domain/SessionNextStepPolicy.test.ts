import { describe, expect, it } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  favoritesStudySession,
  regularStudySession,
  reviewStudySession,
} from '@inzpro/domain/modules/learning/study-session'
import { Option } from 'effect'

import * as SessionNextStepPolicy from './SessionNextStepPolicy.js'

const scoped = Option.some('scope')
const wholePath = Option.none<string>()
const worthSuggesting = 25

describe('SessionNextStepPolicy', () => {
  it.each([
    ['review of a scope with more due', reviewStudySession, scoped, 2, 2, scoped],
    ['scoped review with due elsewhere', reviewStudySession, scoped, 0, 3, wholePath],
    ['path review with more due', reviewStudySession, wholePath, 1, 1, wholePath],
    ['study with a full review due', regularStudySession, scoped, 0, worthSuggesting, wholePath],
  ] as const)('suggests a review after a %s', (_, kind, scope, inScope, onPath, suggested) => {
    expect(
      SessionNextStepPolicy.suggestedReviewScope(
        { kind, scope },
        { scope: QuestionCount.make(inScope), path: QuestionCount.make(onPath) },
        worthSuggesting,
      ),
    ).toEqual(Option.some(suggested))
  })

  it.each([
    ['review with nothing due', reviewStudySession, scoped, 0, 0],
    ['path review with nothing due', reviewStudySession, wholePath, 0, 0],
    ['study with few due', regularStudySession, scoped, 24, 24],
    ['favourites session with a full review due', favoritesStudySession, wholePath, 30, 30],
  ] as const)('suggests no review after a %s', (_, kind, scope, inScope, onPath) => {
    expect(
      SessionNextStepPolicy.suggestedReviewScope(
        { kind, scope },
        { scope: QuestionCount.make(inScope), path: QuestionCount.make(onPath) },
        worthSuggesting,
      ),
    ).toEqual(Option.none())
  })
})
