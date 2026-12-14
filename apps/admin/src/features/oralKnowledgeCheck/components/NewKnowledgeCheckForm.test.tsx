// @vitest-environment jsdom
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { act } from 'react'
import { expect, test } from 'vitest'
import { press, staffPage, type } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { NewKnowledgeCheckForm } from './NewKnowledgeCheckForm'

const page = staffPage(
  'content/oral-questions/$questionId_/knowledge-checks/add',
  '/content/oral-questions/20000000-0000-4000-8000-000000000001/knowledge-checks/add',
)

const open = () => page.render(NewKnowledgeCheckForm, contentEditPermission)

const option = (number: number) =>
  document.querySelector<HTMLTextAreaElement>(
    `textarea[aria-label="${m['knowledgeCheckContent.option']({ number })}"]`,
  )!

const optionTexts = () =>
  [...document.querySelectorAll<HTMLTextAreaElement>('textarea[aria-label]')].map(
    field => field.value,
  )

const answerLabels = () =>
  [
    ...document.querySelectorAll(
      `[role="radiogroup"][aria-label="${m['knowledgeCheckContent.options']()}"] label`,
    ),
  ].map(label => label.textContent)

const chooseFormat = (name: string) =>
  act(async () => {
    const label = [...document.querySelectorAll('label')].find(
      element => element.textContent === name,
    )

    label?.click()
  })

const marks = () =>
  [...document.querySelectorAll('label')].filter(label => label.querySelector('.sr-only'))

const correctMarks = () =>
  marks().map(label =>
    label.querySelector('[role="radio"], [role="checkbox"]')?.getAttribute('aria-checked'),
  )

const mark = (number: number) =>
  act(async () =>
    marks()[number - 1]?.querySelector<HTMLElement>('[role="radio"], [role="checkbox"]')?.click(),
  )

test('offers the number of options that the format requires', async () => {
  await open()

  expect(optionTexts()).toStrictEqual(['', '', ''])

  await chooseFormat(m['knowledgeCheckContent.trueFalse']())

  expect(optionTexts()).toStrictEqual([])
  expect(answerLabels()).toStrictEqual(['Prawda', 'Fałsz'])

  await chooseFormat(m['knowledgeCheckContent.multipleChoice']())

  expect(optionTexts()).toStrictEqual(['', '', '', ''])
  expect(document.querySelectorAll('[role="checkbox"]')).toHaveLength(4)
})

test('keeps the typed options while the format changes', async () => {
  await open()
  await chooseFormat(m['knowledgeCheckContent.multipleChoice']())

  for (const [index, text] of ['Pierwsza', 'Druga', 'Trzecia', 'Czwarta'].entries()) {
    await type(option(index + 1), text)
  }

  await chooseFormat(m['knowledgeCheckContent.trueFalse']())
  await chooseFormat(m['knowledgeCheckContent.singleChoice']())

  expect(optionTexts()).toStrictEqual(['Pierwsza', 'Druga', 'Trzecia'])

  await chooseFormat(m['knowledgeCheckContent.multipleChoice']())

  expect(optionTexts()).toStrictEqual(['Pierwsza', 'Druga', 'Trzecia', 'Czwarta'])
})

test('shows which options are marked as correct', async () => {
  await open()
  await mark(2)

  expect(correctMarks()).toStrictEqual(['false', 'true', 'false'])

  await mark(3)

  expect(correctMarks()).toStrictEqual(['false', 'false', 'true'])

  await chooseFormat(m['knowledgeCheckContent.multipleChoice']())
  await mark(1)
  await mark(4)

  expect(correctMarks()).toStrictEqual(['true', 'false', 'false', 'true'])

  await mark(1)

  expect(correctMarks()).toStrictEqual(['false', 'false', 'false', 'true'])
})

test('refuses an empty check and says what is missing', async () => {
  await open()
  await press(m['content.createDraft']())

  expect(page.api).not.toHaveBeenCalled()
  expect(document.body.textContent).toContain(m['knowledgeCheckContent.promptRequired']())
  expect(document.body.textContent).toContain(m['knowledgeCheckContent.optionRequired']())
  expect(document.body.textContent).toContain(m['knowledgeCheckContent.explanationRequired']())
})
