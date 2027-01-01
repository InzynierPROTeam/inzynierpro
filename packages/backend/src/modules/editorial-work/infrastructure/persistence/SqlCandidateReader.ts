import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { CandidateReader } from '../../application/ports/CandidateReader.js'
import { isActiveWork } from '../../domain/WorkItemKinds.js'
import { makeCandidateReadStatements } from './CandidateReadStatements.js'

const wrap = InfrastructureError.wrap('CandidateReader')

export const layer = Layer.effect(
  CandidateReader,
  Effect.gen(function* () {
    const statements = makeCandidateReadStatements(yield* SqlClient.SqlClient)

    return CandidateReader.of({
      progress: Effect.fn('EditorialWork.SqlCandidateReader.progress')(
        input => statements.progress(input),
        wrap,
      ),
      categoryReview: Effect.fn('EditorialWork.SqlCandidateReader.categoryReview')(function* (id) {
        const approved = yield* statements.approval(id)

        const mappings = Option.map(approved, row => row.mappings)

        const task = yield* statements.proposal(id)

        if (Option.isSome(task)) {
          const row = task.value

          if (!isActiveWork(row.status) && Option.isNone(mappings)) {
            return Option.none()
          }

          const review = row.categoryProposal

          return Option.some({
            workItemId: Option.some(row.id),
            description: Option.some(row.description),
            review: { ...review, mappings },
          })
        }

        const batch = yield* statements.catalogue(id)

        if (Option.isNone(batch)) {
          return Option.none()
        }

        const data = batch.value.catalogue

        const roots = data.categories.map(root => ({
          id: root.id,
          name: root.name,
          kind: root.kind,
          pathIds: [],
          documentId: Option.fromUndefinedOr(
            root.documentId ? data.documentMappings?.[root.documentId] : undefined,
          ),
          documentTitle: Option.fromNullOr(
            root.documentId
              ? (data.documents.find(doc => doc.id === root.documentId)?.title ?? null)
              : null,
          ),
        }))

        const review = { roots, children: data.subcategories, mappings }

        return Option.some({ workItemId: Option.none(), description: Option.none(), review })
      }, wrap),
      batches: Effect.fn('EditorialWork.SqlCandidateReader.batches')(function* (query) {
        return yield* statements.paginateBatches(query, query)
      }, wrap),
      list: Effect.fn('EditorialWork.SqlCandidateReader.list')(function* (query) {
        return yield* statements.paginateCandidates(query, query)
      }, wrap),
      history: Effect.fn('EditorialWork.SqlCandidateReader.history')(function* (id, page) {
        return yield* statements.paginateHistory(id, page)
      }, wrap),
      forDraft: Effect.fn('EditorialWork.SqlCandidateReader.forDraft')(function* (id) {
        return (yield* statements.forDraft(id)).map(row => row.candidateId)
      }, wrap),
      matches: Effect.fn('EditorialWork.SqlCandidateReader.matches')(id =>
        statements.matches(id).pipe(wrap),
      ),
      find: Effect.fn('EditorialWork.SqlCandidateReader.find')(function* (id) {
        const row = yield* statements.find(id)

        if (Option.isNone(row)) {
          return Option.none()
        }

        const extras = yield* Effect.all(
          {
            links: statements.links(id),
            images: statements.images(id),
          },
          { concurrency: 'unbounded' },
        )

        return Option.some({ ...row.value, ...extras })
      }, wrap),
    })
  }),
)
