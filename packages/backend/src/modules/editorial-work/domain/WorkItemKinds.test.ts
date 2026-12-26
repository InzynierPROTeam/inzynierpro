import { describe, expect, it } from '@effect/vitest'

import {
  acceptsSource,
  acceptsTarget,
  allowsManualTransition,
  allowsWorkTransfer,
  answersSubmissions,
  isActiveWork,
  isSettledByWorkflow,
  takesQuestionFix,
  workKinds,
} from './WorkItemKinds.js'

describe('work item kinds', () => {
  it('starts only incorrect answers and outdated laws high and ideas low', () => {
    expect(workKinds.question_issue.priority('wrong_answer')).toBe('high')
    expect(workKinds.question_issue.priority('outdated_legal_basis')).toBe('high')
    expect(workKinds.question_issue.priority('other')).toBe('normal')
    expect(workKinds.app_issue.priority('idea')).toBe('low')
    expect(workKinds.app_issue.priority('bug')).toBe('normal')
    expect(workKinds.task.priority()).toBe('normal')
    expect(workKinds.recalled_questions.priority()).toBe('normal')
    expect(workKinds.edition_review.priority()).toBe('normal')
    expect(workKinds.reference_check.priority()).toBe('normal')
  })

  it.each([
    ['edition_review', 'open', 'in_progress', true],
    ['edition_review', 'open', 'done', false],
    ['edition_review', 'in_progress', 'dismissed', false],
    ['edition_review', 'done', 'in_progress', false],
    ['reference_check', 'open', 'in_progress', true],
    ['reference_check', 'open', 'done', false],
    ['reference_check', 'done', 'in_progress', false],
    ['task', 'open', 'done', true],
    ['question_issue', 'done', 'open', true],
    ['personal_data_check', 'open', 'done', true],
    ['personal_data_check', 'done', 'in_progress', true],
    ['personal_data_check', 'open', 'dismissed', false],
  ] as const)('lets %s go by hand from %s to %s: %s', (kind, from, to, allowed) => {
    expect(allowsManualTransition(kind, from, to)).toBe(allowed)
  })

  it.each([
    ['edition_review', 'task', false],
    ['task', 'edition_review', false],
    ['reference_check', 'task', false],
    ['task', 'reference_check', false],
    ['question_issue', 'task', true],
    ['personal_data_check', 'task', false],
    ['task', 'personal_data_check', false],
  ] as const)('transfers sources from %s to %s: %s', (from, to, allowed) => {
    expect(allowsWorkTransfer(from, to)).toBe(allowed)
  })

  it('counts only open and in progress work as active', () => {
    expect(
      (['open', 'in_progress', 'done', 'dismissed', 'merged'] as const).filter(isActiveWork),
    ).toEqual(['open', 'in_progress'])
  })

  it('accepts the targets and sources of each kind', () => {
    expect(acceptsTarget('question_issue', 'written_question')).toBe(true)
    expect(acceptsTarget('question_issue', 'document_edition')).toBe(false)
    expect(acceptsTarget('edition_review', 'document_edition')).toBe(true)
    expect(acceptsTarget('app_issue', 'written_question')).toBe(false)
    expect(acceptsSource('question_issue', 'question_report')).toBe(true)
    expect(acceptsSource('question_issue', 'app_report')).toBe(false)
    expect(acceptsSource('edition_review', 'eli_build')).toBe(true)
    expect(acceptsSource('task', 'app_report')).toBe(true)
    expect(acceptsSource('task', 'eli_build')).toBe(false)
  })

  it('takes a question fix on question issues, reference checks and tasks', () => {
    expect(takesQuestionFix('question_issue')).toBe(true)
    expect(takesQuestionFix('reference_check')).toBe(true)
    expect(takesQuestionFix('task')).toBe(true)
    expect(takesQuestionFix('app_issue')).toBe(false)
  })

  it('leaves edition reviews and reference checks to their workflows', () => {
    expect(isSettledByWorkflow('edition_review')).toBe(true)
    expect(isSettledByWorkflow('reference_check')).toBe(true)
    expect(isSettledByWorkflow('question_issue')).toBe(false)
  })

  it('answers submissions from reports, and from tasks only when one is attached', () => {
    expect(answersSubmissions('question_issue', 0)).toBe(true)
    expect(answersSubmissions('task', 0)).toBe(false)
    expect(answersSubmissions('task', 1)).toBe(true)
    expect(answersSubmissions('edition_review', 1)).toBe(false)
  })
})
