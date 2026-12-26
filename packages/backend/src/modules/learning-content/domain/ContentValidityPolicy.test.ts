import {
  multipleChoiceFormat,
  trueFalseCheckOptions,
  trueFalseFormat,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { describe, expect, test } from 'vitest'

import * as ContentValidityPolicy from './ContentValidityPolicy.js'

const written = paragraphs('Treść.')
const empty = { ...written, doc: { type: 'doc' as const, content: [] } }

describe('written content fit for publication', () => {
  test.each([
    [written, true],
    [empty, false],
  ])('needs an explanation', (explanation, publishable) => {
    expect(ContentValidityPolicy.isPublishableWrittenContent({ explanation })).toBe(publishable)
  })
})

describe('oral content fit for publication', () => {
  test.each([
    [written, written, true],
    [empty, written, false],
    [written, empty, false],
  ])('needs both a question and an answer', (body, answer, publishable) => {
    expect(ContentValidityPolicy.isPublishableOralContent({ body, answer })).toBe(publishable)
  })
})

describe('knowledge check content fit for publication', () => {
  const options = trueFalseCheckOptions(true)

  test('needs options valid for its format and an explanation', () => {
    const check: Parameters<typeof ContentValidityPolicy.isPublishableCheckContent>[0] = {
      format: trueFalseFormat,
      options,
      explanation: written,
    }

    expect(ContentValidityPolicy.isPublishableCheckContent(check)).toBe(true)
    expect(ContentValidityPolicy.isPublishableCheckContent({ ...check, explanation: empty })).toBe(
      false,
    )
    expect(
      ContentValidityPolicy.isPublishableCheckContent({
        ...check,
        format: multipleChoiceFormat,
        options: options.slice(0, 1),
      }),
    ).toBe(false)
  })
})
