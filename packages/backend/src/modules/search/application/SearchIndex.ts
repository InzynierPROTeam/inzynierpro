import type { Uuid } from '@inzpro/domain/common/id'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  WrittenQuestionId,
  QuestionRevisionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { Context, Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { entireIndex } from '../domain/IndexTarget.js'
import { SearchIndexRepository } from './ports/SearchIndexRepository.js'

type Update<Id> = (id: Id) => Effect.Effect<void, InfrastructureError>

export class SearchIndex extends Context.Service<
  SearchIndex,
  {
    readonly written: Update<WrittenQuestionId>
    readonly oral: Update<OralQuestionId>
    readonly writtenRevision: Update<QuestionRevisionId>
    readonly oralRevision: Update<OralRevisionId>
    readonly discard: Update<QuestionRevisionId | OralRevisionId>
    readonly document: Update<ReferenceDocumentId>
    readonly edition: Update<ReferenceDocumentId>
    readonly candidate: Update<Uuid>
    readonly rebuild: Effect.Effect<void, InfrastructureError>
  }
>()('backend/search/SearchIndex') {
  static readonly layer = Layer.effect(
    SearchIndex,
    Effect.gen(function* () {
      const searchIndexRepository = yield* SearchIndexRepository

      return SearchIndex.of({
        written: Effect.fn('Search.SearchIndex.written')(id =>
          searchIndexRepository.refresh({ target: 'written', id }),
        ),
        oral: Effect.fn('Search.SearchIndex.oral')(id =>
          searchIndexRepository.refresh({ target: 'oral', id }),
        ),
        writtenRevision: Effect.fn('Search.SearchIndex.writtenRevision')(id =>
          searchIndexRepository.refresh({ target: 'written_revision', id }),
        ),
        oralRevision: Effect.fn('Search.SearchIndex.oralRevision')(id =>
          searchIndexRepository.refresh({ target: 'oral_revision', id }),
        ),
        candidate: Effect.fn('Search.SearchIndex.candidate')(id =>
          searchIndexRepository.refresh({ target: 'candidate', id }),
        ),
        document: Effect.fn('Search.SearchIndex.document')(id =>
          searchIndexRepository.refresh({ target: 'document', id }),
        ),
        discard: Effect.fn('Search.SearchIndex.discard')(id =>
          searchIndexRepository.refresh({ target: 'discard', id }),
        ),
        edition: Effect.fn('Search.SearchIndex.edition')(function* (id) {
          yield* searchIndexRepository.refresh({ target: 'document', id })
          yield* searchIndexRepository.refresh({ target: 'fragment', id })
        }),
        rebuild: searchIndexRepository.refresh(entireIndex),
      })
    }),
  )
}
