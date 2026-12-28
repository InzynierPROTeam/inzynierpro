import { describe, expect, it } from '@effect/vitest'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option } from 'effect'

import * as ContentProposalMapper from './ContentProposalMapper.js'

const documentId = ReferenceDocumentId.make('40000000-0000-7000-8000-000000000105')

const written = {
  body: 'Ile?',
  answers: [
    { text: '7', isCorrect: true },
    { text: '14', isCorrect: false },
    { text: '30', isCorrect: false },
  ],
  explanation: 'Bo tak.',
  references: [{ documentId, kind: 'direct_basis' as const, isCritical: true }],
}

describe('ContentProposalMapper', () => {
  it.effect('turns Markdown into the content the editor saves', () =>
    Effect.gen(function* () {
      const content = yield* ContentProposalMapper.toWrittenContent(written)

      expect(content.explanation.doc.content).toHaveLength(1)
      expect(content.references[0]).toMatchObject({
        address: Option.none(),
        page: Option.none(),
      })
    }),
  )

  it.effect('validates like the editor forms', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ContentProposalMapper.toWrittenContent({ ...written, answers: [] }),
      )

      expect(failure._tag).toBe('SchemaError')
    }),
  )

  it.effect('gives a true or false check its two options', () =>
    Effect.gen(function* () {
      const content = yield* ContentProposalMapper.toCheckContent({
        format: 'true_false',
        prompt: 'Termin to 7 dni.',
        explanation: 'Tak.',
        correctAnswer: false,
      })

      expect(content.options.map(option => option.isCorrect)).toEqual([false, true])
    }),
  )
})
