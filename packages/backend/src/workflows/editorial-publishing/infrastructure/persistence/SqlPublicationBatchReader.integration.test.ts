import { expect } from '@effect/vitest'
import { Array as Arr, Effect } from 'effect'
import * as Editors from '~backend/modules/learning-content/testing/Editors.js'
import { integration } from '~backend/testing/SharedApi.js'

import { PublicationBatchReader } from '../../application/ports/PublicationBatchReader.js'

integration('SqlPublicationBatchReader', shared => {
  shared.layer(Editors.editingRuntime)(it => {
    it.effect('counts decisions only for this document since its most recent publication', () =>
      Effect.gen(function* () {
        const publicationBatchReader = yield* PublicationBatchReader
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

          return draft
        })

        const reject = Effect.fnUntraced(function* (id: typeof documentId) {
          const candidate = yield* client.Candidates.AddCandidate({
            payload: { kind: 'written', question: 'Zakres', classification: { documentId: id } },
          })

          yield* client.Candidates.DecideCandidate({
            params: { id: candidate.id },
            payload: { status: 'rejected', reason: 'outdated' },
          })
        })

        const first = yield* create('First')
        yield* create('Second')
        yield* reject(documentId)
        yield* reject((yield* Editors.pathWithDocument).documentId)

        const group = publicationBatchReader
          .list({})
          .pipe(Effect.map(page => page.data.find(batch => batch.groupId === documentId)))

        expect(yield* group).toMatchObject({ rejected: 1, fresh: 2 })
        yield* client.WrittenDrafts.PublishWrittenDraft({
          params: first,
          payload: { version: first.version, changeKind: null },
        })
        expect(yield* group).toMatchObject({ rejected: 0, fresh: 1 })
        yield* reject(documentId)
        expect(yield* group).toMatchObject({ rejected: 1, fresh: 1 })
      }),
    )

    it.effect('splits a large document group into parts that share its drafts', () =>
      Effect.gen(function* () {
        const publicationBatchReader = yield* PublicationBatchReader
        const { pathId, documentId } = yield* Editors.pathWithDocument

        yield* Effect.forEach(Arr.chunksOf(Arr.range(1, 51), 10), numbers =>
          Effect.gen(function* () {
            const { client } = yield* Editors.editor

            yield* Effect.forEach(numbers, number =>
              Effect.gen(function* () {
                const draft = yield* client.WrittenDrafts.CreateWrittenQuestion({
                  payload: {
                    documentId,
                    classification: Editors.classificationFor(pathId),
                    ...Editors.writtenContent(`Question ${number}`),
                  },
                })

                yield* client.WrittenQuestionEditing.VerifyWrittenDraft({
                  params: draft,
                  payload: { version: draft.version, verification: Editors.expertCheck },
                })
              }),
            )
          }),
        )

        const page = yield* publicationBatchReader.list({})
        const parts = page.data.filter(batch => batch.groupId === documentId)

        expect(parts.map(batch => batch.drafts.length).toSorted((a, b) => a - b)).toEqual([1, 50])
        expect(
          new Set(parts.flatMap(batch => batch.drafts.map(draft => draft.questionId))).size,
        ).toBe(51)
      }),
    )
  })
})
