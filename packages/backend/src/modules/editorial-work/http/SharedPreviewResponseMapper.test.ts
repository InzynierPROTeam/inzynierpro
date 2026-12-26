import { expect, it } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Option } from 'effect'

import * as SharedPreviewResponseMapper from './SharedPreviewResponseMapper.js'

const solution = paragraphs('Bo tak.')

const preview = {
  revisionId: Uuid.make('0190a000-0000-7000-8000-000000000001'),
  questionId: Uuid.make('0190a000-0000-7000-8000-000000000002'),
  type: 'written_question' as const,
  questionText: 'Pytanie',
  current: true,
  oralBody: Option.none(),
  solution,
  answers: [{ text: 'A', correct: true }],
}

it('lists the contents of a preview whose assets need addresses', () => {
  expect(SharedPreviewResponseMapper.previewContents({ preview: Option.none() })).toEqual([])
  expect(SharedPreviewResponseMapper.previewContents({ preview: Option.some(preview) })).toEqual([
    solution,
  ])
})

it('answers empty fields where there is no current version', () => {
  expect(SharedPreviewResponseMapper.toPreviewResponse(null, new Map<never, string>())).toEqual({
    questionText: null,
    answers: [],
    oralBody: null,
    solution: null,
  })
})
