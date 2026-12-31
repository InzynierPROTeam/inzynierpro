import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Layer, Option, Ref } from 'effect'
import { McpProtocol, McpServer, McpTest } from 'effect/ai'
import { StaffAccess, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { contentAccessRefusal } from '~backend/runtime/mcp/ToolBoundary.js'

import { OralCatalogueReader } from '../application/ports/OralCatalogueReader.js'
import { ReferenceCatalogueReader } from '../application/ports/ReferenceCatalogueReader.js'
import {
  type WrittenCatalogueFilter,
  WrittenCatalogueReader,
} from '../application/ports/WrittenCatalogueReader.js'
import * as Catalogue from '../testing/CataloguePorts.js'
import { CatalogueToolkit } from './CatalogueToolkit.js'
import * as CatalogueTools from './CatalogueTools.js'

const questionId = '30000000-0000-7000-8000-000000000001'

const revisionId = '30000000-0000-7000-8000-000000000002'

const documentId = '30000000-0000-7000-8000-000000000003'

const meta = { total: 1, page: 1, limit: 20, offset: 0 }

const createdAt = DateTime.makeUnsafe('2026-05-01T10:00:00.000Z')

const revision = {
  revisionId,
  changeKind: Option.none(),
  origin: 'manual',
  authorName: Option.some('Autorka Pytania'),
  createdAt,
  publishedAt: Option.some(createdAt),
  withdrawnAt: Option.none(),
  isCurrent: true,
  version: 1,
  body: 'Kto prowadzi dziennik budowy?',
  classification: Option.some({ difficulty: Option.some(2), importance: [] }),
  explanation: paragraphs('Kierownik.'),
  withdrawalReason: Option.none(),
  verifiedAt: Option.some(createdAt),
  verifierName: Option.some('Weryfikator Treści'),
  expertReasoning: Option.none(),
  answerCount: 10,
  correctCount: 7,
  answers: [{ id: revisionId, text: 'Kierownik budowy', isCorrect: true, selectionCount: 7 }],
  references: [],
}

const summary = {
  questionId,
  documentAbbreviation: 'PB',
  body: revision.body,
  state: 'published',
  draftState: 'none',
  pathCount: 1,
  openWorkItemCount: 0,
  updatedAt: createdAt,
}

const head = {
  questionId,
  documentId,
  documentAbbreviation: 'PB',
  documentTitle: 'Prawo budowlane',
  state: 'published',
  publishedRevisionId: Option.some(revisionId),
  draftRevisionId: Option.none(),
  draftVersion: Option.none(),
  paths: [],
}

// SAFETY: the reader's answers are plain values whose brands the tools do not check again.
const answered = <A>(value: A) => Effect.succeed(value as never)

const reads = (asked: Ref.Ref<ReadonlyArray<WrittenCatalogueFilter>>) =>
  Layer.mergeAll(
    Layer.mock(WrittenCatalogueReader)({
      questions: filter =>
        Ref.update(asked, all => [...all, filter]).pipe(
          Effect.andThen(answered({ meta, data: [summary] })),
        ),
      question: () => answered(Option.some(head)),
      revision: () => answered(Option.some(revision)),
      revisions: () => answered({ meta, data: [revision] }),
    }),
    Layer.mock(OralCatalogueReader)({ question: () => Effect.succeedNone }),
    Layer.mock(ReferenceCatalogueReader)({
      ranked: () =>
        answered({
          meta,
          data: [
            {
              ownerId: questionId,
              entryKey: '',
              body: 'Izolacja',
              state: 'new',
              snippet: 'Izolacja',
              approximate: false,
              reasons: ['variant'],
            },
          ],
        }),
      fragmentSource: () =>
        answered(
          Option.some({
            edition: Catalogue.edition,
            root: Catalogue.sectionAt('art:5'),
            sections: [Catalogue.sectionAt('art:5')],
          }),
        ),
    }),
  )

type Provided =
  | CurrentStaff
  | StaffAccess
  | WrittenCatalogueReader
  | OralCatalogueReader
  | ReferenceCatalogueReader

const provided = (
  access: Effect.Effect<void, StaffPermissionMissing>,
  asked: Ref.Ref<ReadonlyArray<WrittenCatalogueFilter>>,
) =>
  McpServer.middleware<{ provides: Provided }>()(effect =>
    effect.pipe(
      Effect.provideService(CurrentStaff, {
        userId: Catalogue.editor,
        role: staffRole,
        permissions: [],
      }),
      Effect.provide(
        Layer.merge(Layer.mock(StaffAccess)({ requireContentAccess: () => access }), reads(asked)),
      ),
    ),
  )

const call = Effect.fnUntraced(function* (
  name: string,
  given: Record<string, string>,
  access: Effect.Effect<void, StaffPermissionMissing> = Effect.void,
) {
  const asked = yield* Ref.make<ReadonlyArray<WrittenCatalogueFilter>>([])

  const client = yield* McpTest.makeClient(
    McpServer.toolkit(CatalogueToolkit).pipe(
      Layer.provide(provided(access, asked).layer),
      Layer.provide(CatalogueTools.layer),
    ),
    { protocols: [McpProtocol.v2025_11_25] },
  )

  const result = yield* client.callTool({ name, arguments: given })

  return { result, asked: yield* Ref.get(asked) }
})

const calls = [
  ['search_material', { type: 'written_question' }],
  ['search_material', { type: 'candidate', similarTo: revisionId }],
  ['read_question', { kind: 'written_question', questionId }],
  ['read_fragment', { documentId, address: 'art:5' }],
] as const

describe('CatalogueTools', () => {
  it.effect('explains similar candidates without exposing their metadata', () =>
    Effect.gen(function* () {
      const { result } = yield* call('search_material', {
        type: 'candidate',
        similarTo: revisionId,
      })

      expect(result.structuredContent).toMatchObject({
        items: [
          {
            candidateId: questionId,
            snippet: 'Izolacja',
            approximate: false,
            reasons: ['variant'],
          },
        ],
      })
    }),
  )

  it.effect('narrows written questions by the unit they cite', () =>
    Effect.gen(function* () {
      const { result, asked } = yield* call('search_material', {
        type: 'written_question',
        documentId,
        address: 'art:5',
        state: 'published',
      })

      expect(asked).toMatchObject([
        { citation: { documentId, address: 'art:5' }, state: 'published', limit: 20, page: 1 },
      ])
      expect(result.structuredContent).toMatchObject({
        type: 'written_question',
        total: 1,
        items: [{ questionId, body: revision.body, documentAbbreviation: 'PB' }],
      })
    }),
  )

  it.effect('refuses filters that do not apply', () =>
    Effect.gen(function* () {
      const address = yield* call('search_material', { type: 'fragment', address: 'art:5' })
      const state = yield* call('search_material', { type: 'document', state: 'published' })

      expect(address.result.content).toMatchObject([{ text: CatalogueTools.addressNeedsDocument }])
      expect(state.result.content).toMatchObject([{ text: CatalogueTools.stateNeedsQuestions }])
    }),
  )

  it.effect('returns a question with its revision, statistics and history but no people', () =>
    Effect.gen(function* () {
      const { result } = yield* call('read_question', { kind: 'written_question', questionId })
      const serialized = JSON.stringify(result)

      expect(result.structuredContent).toMatchObject({
        published: {
          classification: { difficulty: 2, importance: [] },
          explanation: 'Kierownik.',
          statistics: { answered: 10, correct: 7 },
        },
        draft: null,
        history: { total: 1, items: [{ revisionId }] },
      })
      expect(serialized).not.toContain('Autorka')
      expect(serialized).not.toContain('Weryfikator')
    }),
  )

  it.effect('reports a question that does not exist', () =>
    Effect.gen(function* () {
      const { result } = yield* call('read_question', { kind: 'oral_question', questionId })

      expect(result.content).toMatchObject([{ text: CatalogueTools.missingQuestion }])
    }),
  )

  it.effect('returns a unit of an edition', () =>
    Effect.gen(function* () {
      const { result } = yield* call('read_fragment', { documentId, address: 'art:5' })

      expect(result.structuredContent).toMatchObject({
        edition: Catalogue.edition,
        units: [{ address: 'art:5', markdown: '' }],
      })
    }),
  )

  it.effect('refuses every tool without a content permission', () =>
    Effect.gen(function* () {
      const refusal = Effect.fail(new StaffPermissionMissing({ permission: contentEditPermission }))

      for (const [name, given] of calls) {
        const { result } = yield* call(name, given, refusal)

        expect(result.isError).toBe(true)
        expect(result.content).toMatchObject([{ text: contentAccessRefusal }])
      }
    }),
  )
})
