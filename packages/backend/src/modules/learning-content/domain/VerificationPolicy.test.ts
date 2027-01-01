import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import { Option } from 'effect'
import { describe, expect, test } from 'vitest'

import type { DraftVerification, EssentialReference } from './QuestionDraft.js'
import * as VerificationPolicy from './VerificationPolicy.js'

const position = (value: number) => QuestionReferencePosition.make(value)

const current = DocumentEditionId.make('10000000-0000-7000-8000-000000000002')
const superseded = DocumentEditionId.make('10000000-0000-7000-8000-000000000001')

const essential = (value: number, isCitedInCurrentEdition = true): EssentialReference => ({
  position: position(value),
  currentEditionId: Option.some(current),
  verifiedEditionId: Option.none(),
  isCitedInCurrentEdition,
  isLocated: true,
})

const sources = (...checked: ReadonlyArray<readonly [number, typeof current]>) =>
  ({
    kind: 'sources',
    references: checked.map(([value, editionId]) => ({
      position: position(value),
      editionId,
      reasoning: 'Sprawdzone.',
    })),
  }) satisfies DraftVerification

const expert = { kind: 'expert', reasoning: 'Praktyka.' } satisfies DraftVerification

describe('question verification rules', () => {
  test.each([
    ['every essential reference once', sources([1, current], [3, current]), true],
    ['one essential reference missing', sources([1, current]), false],
    ['a reference twice', sources([1, current], [1, current]), false],
    ['another reference', sources([1, current], [2, current]), false],
    ['expert judgement', expert, false],
  ])('%s', (_, verification, covers) => {
    expect(
      VerificationPolicy.coversEssentialReferences(verification, [essential(1), essential(3)]),
    ).toBe(covers)
  })

  test('expert judgement covers a question without essential references only', () => {
    expect(VerificationPolicy.coversEssentialReferences(expert, [])).toBe(true)
    expect(VerificationPolicy.coversEssentialReferences(sources(), [])).toBe(false)
  })

  test('every essential reference has to name its place', () => {
    expect(VerificationPolicy.locatesEssentialReferences([essential(1), essential(3)])).toBe(true)
    expect(
      VerificationPolicy.locatesEssentialReferences([
        essential(1),
        { ...essential(3), isLocated: false },
      ]),
    ).toBe(false)
  })

  test.each([
    ['the current edition', sources([1, current]), essential(1), true],
    ['a superseded edition', sources([1, superseded]), essential(1), false],
    ['a unit the current edition lacks', sources([1, current]), essential(1, false), false],
  ])('checking %s', (_, verification, reference, allowed) => {
    expect(VerificationPolicy.checksCurrentEditions(verification, [reference])).toBe(allowed)
  })
})

describe('what a verification records', () => {
  test('keeps the checked sources of a source verification and no reasoning', () => {
    const verification = sources([1, current])

    expect(VerificationPolicy.checkedReferences(verification)).toEqual(verification.references)
    expect(VerificationPolicy.expertReasoning(verification)).toEqual(Option.none())
  })

  test('keeps the reasoning of an expert verification and no sources', () => {
    const verification = { kind: 'expert', reasoning: 'Praktyka.' } satisfies DraftVerification

    expect(VerificationPolicy.checkedReferences(verification)).toEqual([])
    expect(VerificationPolicy.expertReasoning(verification)).toEqual(Option.some('Praktyka.'))
  })
})

test('matches literal evidence across typographic punctuation and whitespace only', () => {
  const text = ['Wymiar „A” – co\nnajmniej 5 m.']
  expect(VerificationPolicy.containsQuote(text, '"A" - co najmniej 5 m')).toBe(true)
  expect(VerificationPolicy.containsQuote(text, 'co najmniej 6 m')).toBe(false)
  expect(VerificationPolicy.containsQuote(text, '  ')).toBe(false)
})

describe('how much of a provision a quote must cover', () => {
  const article = [
    'Uczestnikami procesu budowlanego są:',
    'inwestor;',
    'kierownik budowy lub kierownik robót.',
  ]

  test.each([
    ['a whole short point', 'inwestor;'],
    ['a whole short point without its closing punctuation', 'inwestor'],
    ['three words of a subunit', 'kierownik budowy lub'],
    ['words running from one unit into the next', 'budowlanego są: inwestor;'],
  ])('accepts %s', (_, quote) => {
    expect(VerificationPolicy.containsQuote(article, quote)).toBe(true)
  })

  test.each([
    ['one letter', 'a'],
    ['a fragment of a word', 'inwest'],
    ['two words of a longer provision', 'kierownik budowy'],
    ['words cut in the middle', 'czestnikami procesu budowlaneg'],
    ['punctuation alone', ';'],
  ])('rejects %s', (_, quote) => {
    expect(VerificationPolicy.containsQuote(article, quote)).toBe(false)
  })
})
