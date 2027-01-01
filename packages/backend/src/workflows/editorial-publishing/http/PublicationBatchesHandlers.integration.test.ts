import { expect } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { Effect } from 'effect'
import { importedCandidates } from '~backend/modules/editorial-work/testing/CandidateStatements.js'
import * as Editors from '~backend/modules/learning-content/testing/Editors.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

integration('publication batches', shared => {
  shared.layer(Editors.editingRuntime)(it => {
    it.effect(
      'rolls back earlier publications on a conflict and leaves excluded drafts verified',
      () =>
        Effect.gen(function* () {
          const { client } = yield* Editors.editor
          const { pathId, documentId } = yield* Editors.pathWithDocument

          const create = Effect.fnUntraced(function* (body: string) {
            const draft = yield* client.WrittenDrafts.CreateWrittenQuestion({
              payload: {
                documentId,
                classification: Editors.classificationFor(pathId),
                ...Editors.writtenContent(body),
              },
            })

            yield* client.WrittenQuestionEditing.VerifyWrittenDraft({
              params: draft,
              payload: { version: draft.version, verification: Editors.expertCheck },
            })

            return { ...draft, changeKind: null }
          })

          const first = yield* create('First')
          const second = yield* create('Second')
          const payload = { kind: 'written', groupId: documentId, drafts: [first, second] } as const

          const editor = yield* staffVisitor({
            role: staffRole,
            permissions: [contentEditPermission],
          })

          expect(
            (yield* Effect.flip(
              editor.client.PublicationBatches.ListPublicationBatches({ query: {} }),
            ))._tag,
          ).toBe('StaffPermissionRequired')
          expect(
            (yield* Effect.flip(editor.client.PublicationBatches.PublishBatch({ payload })))._tag,
          ).toBe('StaffPermissionRequired')
          expect(
            (yield* Effect.flip(
              client.PublicationBatches.PublishBatch({
                payload: { ...payload, drafts: [first, { ...second, changeKind: 'cosmetic' }] },
              }),
            ))._tag,
          ).toBe('PublicationBatchConflict')
          expect(
            (yield* client.WrittenCatalogue.GetWrittenQuestion({ params: first }))
              .publishedRevisionId,
          ).toBeNull()
          yield* client.PublicationBatches.PublishBatch({
            payload: { ...payload, drafts: [first] },
          })
          expect(
            (yield* client.WrittenCatalogue.GetWrittenQuestion({ params: first }))
              .publishedRevisionId,
          ).toBe(first.revisionId)
          const { data } = yield* client.PublicationBatches.ListPublicationBatches({ query: {} })
          expect(data.find(group => group.groupId === documentId)?.drafts).toMatchObject([
            { revisionId: second.revisionId },
          ])
        }),
    )

    it.effect(
      'groups verified questions by document and category and excludes unchecked drafts',
      () =>
        Effect.gen(function* () {
          const { client } = yield* Editors.editor
          const { pathId, documentId } = yield* Editors.pathWithDocument
          const categoryId = yield* Editors.oralCategoryOn(pathId)

          const written = yield* client.WrittenDrafts.CreateWrittenQuestion({
            payload: {
              documentId,
              classification: Editors.classificationFor(pathId),
              ...Editors.writtenContent('Written'),
            },
          })

          yield* client.WrittenDrafts.CreateWrittenQuestion({
            payload: {
              documentId,
              classification: Editors.classificationFor(pathId),
              ...Editors.writtenContent('Unchecked'),
            },
          })
          yield* client.WrittenQuestionEditing.VerifyWrittenDraft({
            params: written,
            payload: { version: written.version, verification: Editors.expertCheck },
          })

          const oral = yield* client.OralDrafts.CreateOralQuestion({
            payload: {
              categoryId,
              classification: Editors.classificationFor(pathId),
              ...Editors.oralContent('Oral'),
            },
          })

          yield* client.OralQuestionEditing.VerifyOralDraft({
            params: oral,
            payload: {
              noChecksReason: 'Pytanie opisowe.',
              version: oral.version,
              verification: Editors.expertCheck,
            },
          })
          const imports = yield* importedCandidates
          const exportedDocument = '0190a000-0000-7000-8000-0000000000d1'

          const batch = yield* imports.batch({
            documentMappings: { [exportedDocument]: documentId },
          })

          for (const [status, reason] of [
            ['rejected', 'outdated'],
            ['duplicate', null],
          ] as const) {
            const { id } = yield* imports.candidate({
              batchId: batch.id,
              kind: 'written',
              metadata: { classification: { documentId: exportedDocument } },
            })

            yield* imports.decision({ id, status, reason })
          }

          const { data } = yield* client.PublicationBatches.ListPublicationBatches({ query: {} })
          expect(data.find(group => group.groupId === documentId)).toMatchObject({
            kind: 'written',
            fresh: 1,
            fixes: 0,
            converted: 0,
            rejected: 1,
            duplicates: 1,
            drafts: [{ ...written, origin: 'admin', suggestion: 'initial' }],
          })
          expect(data.find(group => group.groupId === categoryId)).toMatchObject({
            kind: 'oral',
            fresh: 1,
            fixes: 0,
            drafts: [{ ...oral, origin: 'admin', suggestion: 'initial' }],
          })
        }),
    )
  })
})
