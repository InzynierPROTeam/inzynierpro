import { expect, test } from 'vitest'

import { workKinds } from './work-item.rules.js'

test('only incorrect answers and outdated laws start high and ideas start low', () => {
  expect(workKinds.question_issue.priority('wrong_answer')).toBe('high')
  expect(workKinds.question_issue.priority('outdated_legal_basis')).toBe('high')
  expect(workKinds.question_issue.priority('other')).toBe('normal')
  expect(workKinds.app_issue.priority('idea')).toBe('low')
  expect(workKinds.app_issue.priority('bug')).toBe('normal')
})
