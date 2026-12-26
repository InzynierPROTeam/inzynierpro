import { describe, expect, it } from '@effect/vitest'
import { OralKnowledgeCheckOptionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { LearningAchievement } from '~backend/modules/gamification/public.js'

import * as StudyFixtures from '../../testing/StudyFixtures.js'
import * as SessionQuizPolicy from './SessionQuizPolicy.js'

const check = (question: number, name: string) => ({
  questionId: OralQuestionId.make(StudyFixtures.uuid(question)),
  name,
})

const option = (index: number, isCorrect: boolean) => ({
  id: OralKnowledgeCheckOptionId.make(StudyFixtures.uuid(index)),
  isCorrect,
})

const options = [option(1, true), option(2, true), option(3, false)]

const ids = (...indexes: ReadonlyArray<number>) =>
  indexes.map(index => OralKnowledgeCheckOptionId.make(StudyFixtures.uuid(index)))

const completed = LearningAchievement.CompletedOralQuiz()

describe('SessionQuizPolicy', () => {
  it.each([
    ['one check per question before repeating one', 3, ['a1', 'b1', 'a2']],
    ['every check when the limit allows', 9, ['a1', 'b1', 'a2', 'a3']],
    ['nothing for a limit of zero', 0, []],
  ])('draws %s', (_, limit, names) => {
    const drawn = SessionQuizPolicy.drawKnowledgeChecks(
      [check(1, 'a1'), check(1, 'a2'), check(2, 'b1'), check(1, 'a3')],
      limit,
    )

    expect(drawn.map(({ name }) => name)).toEqual(names)
  })

  it.each([
    ['one option of a single choice', 'single_choice', ids(1), true],
    ['two options of a single choice', 'single_choice', ids(1, 2), false],
    ['two options of a multiple choice', 'multiple_choice', ids(1, 2), true],
    ['nothing of a multiple choice', 'multiple_choice', ids(), false],
    ['a repeated option', 'multiple_choice', ids(1, 1), false],
    ['an option of another check', 'single_choice', ids(9), false],
  ] as const)('judges %s', (_, format, selected, allowed) => {
    expect(SessionQuizPolicy.isAllowedSelection(format, options, selected)).toBe(allowed)
  })

  it.each([
    ['exactly the correct options', ids(2, 1), true],
    ['a missing correct option', ids(1), false],
    ['an added wrong option', ids(1, 2, 3), false],
  ])('scores %s', (_, selected, isCorrect) => {
    expect(SessionQuizPolicy.isCorrectSelection(options, selected)).toBe(isCorrect)
  })

  it.each([
    ['nothing while a check is open', 5, 4, false, []],
    ['the completion of a short quiz', 4, 4, false, [completed]],
    [
      'the perfect quiz for five right answers',
      5,
      5,
      false,
      [completed, LearningAchievement.PerfectOralQuiz()],
    ],
    ['no perfect quiz with a wrong answer', 5, 5, true, [completed]],
  ])('grants %s', (_, answerableCount, answeredCount, hasIncorrectAnswer, achievements) => {
    expect(
      SessionQuizPolicy.completionAchievements({
        answerableCount,
        answeredCount,
        hasIncorrectAnswer,
      }),
    ).toEqual(achievements)
  })
})
