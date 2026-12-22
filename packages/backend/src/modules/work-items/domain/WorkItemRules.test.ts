import { expect, test } from 'vitest'

import { allowsManualTransition, allowsWorkTransfer, workKinds } from './work-item.rules.js'

test('only incorrect answers and outdated laws start high and ideas start low', () => {
  expect(workKinds.question_issue.priority('wrong_answer')).toBe('high')
  expect(workKinds.question_issue.priority('outdated_legal_basis')).toBe('high')
  expect(workKinds.question_issue.priority('other')).toBe('normal')
  expect(workKinds.app_issue.priority('idea')).toBe('low')
  expect(workKinds.app_issue.priority('bug')).toBe('normal')
})

test('edition reviews can start but can only close through publication', () => {
  expect(allowsManualTransition('edition_review', 'open', 'in_progress')).toBe(true)
  expect(allowsManualTransition('edition_review', 'open', 'done')).toBe(false)
  expect(allowsManualTransition('edition_review', 'in_progress', 'dismissed')).toBe(false)
  expect(allowsManualTransition('edition_review', 'done', 'in_progress')).toBe(false)
  expect(allowsWorkTransfer('edition_review', 'task')).toBe(false)
  expect(allowsWorkTransfer('task', 'edition_review')).toBe(false)
  expect(allowsWorkTransfer('question_issue', 'task')).toBe(true)
})

test('reference checks can start but require their own resolution', () => {
  expect(allowsManualTransition('reference_check', 'open', 'in_progress')).toBe(true)
  expect(allowsManualTransition('reference_check', 'open', 'done')).toBe(false)
  expect(allowsManualTransition('reference_check', 'done', 'in_progress')).toBe(false)
  expect(allowsWorkTransfer('reference_check', 'task')).toBe(false)
  expect(allowsWorkTransfer('task', 'reference_check')).toBe(false)
})
