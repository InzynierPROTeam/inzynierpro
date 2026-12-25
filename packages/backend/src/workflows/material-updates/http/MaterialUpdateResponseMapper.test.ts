import { describe, expect, it } from '@effect/vitest'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, HashMap } from 'effect'

import * as MaterialUpdateResponseMapper from './MaterialUpdateResponseMapper.js'

const id = '0190a000-0000-7000-8000-000000000001'
const changedAt = DateTime.makeUnsafe('2026-12-01T10:00:00.000Z')
const shared = { change: 'updated', changedAt, isWithdrawn: false } as const

describe('MaterialUpdateResponseMapper', () => {
  it('writes the time of a changed written question as text', () => {
    const question = {
      ...shared,
      questionId: WrittenQuestionId.make(id),
      body: 'Pytanie',
      document: { code: ReferenceDocumentCode.make('prawo-budowlane'), title: 'Prawo budowlane' },
    }

    expect(MaterialUpdateResponseMapper.toChangedWrittenQuestionDto(question)).toEqual({
      ...question,
      changedAt: '2026-12-01T10:00:00.000Z',
    })
  })

  it('resolves the body of a changed oral question', () => {
    const question = {
      ...shared,
      questionId: OralQuestionId.make(id),
      body: paragraphs('Pytanie'),
      category: { id: OralQuestionCategoryId.make(id), name: 'Kategoria' },
    }

    expect(
      MaterialUpdateResponseMapper.toChangedOralQuestionDto(question, HashMap.empty()),
    ).toMatchObject({
      questionId: id,
      changedAt: '2026-12-01T10:00:00.000Z',
      category: question.category,
    })
  })
})
