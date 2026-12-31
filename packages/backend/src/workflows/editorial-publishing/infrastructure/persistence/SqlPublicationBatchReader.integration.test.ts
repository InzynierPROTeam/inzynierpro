import { expect } from '@effect/vitest'
import { Effect } from 'effect'
import * as Editors from '~backend/modules/learning-content/testing/Editors.js'
import { integration } from '~backend/testing/SharedApi.js'

import { PublicationBatchReader } from '../../application/ports/PublicationBatchReader.js'

integration('SqlPublicationBatchReader', shared => {
  shared.layer(Editors.editingRuntime)(it => {
    it.effect('counts decisions only for this document since its most recent publication', () =>
      Effect.gen(function* () {
        const publicationBatchReader = yield* PublicationBatchReader
        const { client } = yield* Editors.editor
        const { documentId } = yield* Editors.pathWithDocument

        const create = Effect.fnUntraced(function* (body: string) {
          const draft = yield* client.WrittenDrafts.CreateWrittenQuestion({
            payload: { documentId, ...Editors.writtenContent(body) },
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
  })
})
