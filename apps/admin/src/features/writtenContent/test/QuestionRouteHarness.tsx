import { WrittenRevision } from '@inzpro/api-contracts/modules/written-content/responses'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Schema } from 'effect'
import { staffPage } from '~admin/features/content/test/RouteHarness'

export const questionId = WrittenQuestionId.make('20000000-0000-7000-8000-000000000001')

export const draftRevisionId = '30000000-0000-7000-8000-000000000001'

export const publishedRevisionId = '30000000-0000-7000-8000-000000000002'

export const encodedRevision = (
  overrides: Partial<typeof WrittenRevision.Encoded> = {},
): typeof WrittenRevision.Encoded => ({
  revisionId: draftRevisionId,
  changeKind: null,
  origin: 'manual',
  authorName: 'Anna Nowak',
  createdAt: '2026-01-01T12:00:00.000Z',
  publishedAt: null,
  withdrawnAt: null,
  isCurrent: false,
  version: 1,
  body: 'Treść pierwsza',
  answers: ['Pierwsza', 'Druga', 'Trzecia'].map((text, index) => ({
    id: `40000000-0000-7000-8000-00000000000${index + 1}`,
    text,
    isCorrect: index === 0,
    selectionCount: 0,
  })),
  explanation: {
    content: { version: 1, doc: { type: 'doc', content: [{ type: 'paragraph' }] } },
    assets: [],
  },
  withdrawalReason: null,
  references: [],
  verification: null,
  answerCount: 0,
  correctCount: 0,
  ...overrides,
})

export const revision = (overrides: Partial<typeof WrittenRevision.Encoded> = {}) =>
  Schema.decodeSync(WrittenRevision)(encodedRevision(overrides))

export const questionPage = () =>
  staffPage('content/written-questions/$questionId', `/content/written-questions/${questionId}`)
