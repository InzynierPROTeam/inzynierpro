import type { OralKnowledgeCheckId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapOffsetPage } from '~api/lib/offset-pagination.js'
import { toContentCatalogueReadError } from '~api/modules/content-catalogue/application/errors.js'

import { KnowledgeCheckCatalogueReader } from '../application/knowledge-check-catalogue.reader.js'
import type { KnowledgeCheckRevision } from '../domain/knowledge-check-catalogue.model.js'
import { makeKnowledgeCheckCatalogueStatements } from './knowledge-check-catalogue.statements.postgres.js'

export const KnowledgeCheckCatalogueReaderLive = Layer.effect(
  KnowledgeCheckCatalogueReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeKnowledgeCheckCatalogueStatements(sql)

    const revisionsOf = Effect.fnUntraced(function* (
      checkIds: ReadonlyArray<OralKnowledgeCheckId>,
    ) {
      if (!Arr.isReadonlyArrayNonEmpty(checkIds)) {
        return []
      }

      const heads = yield* statements.findCurrentAndDraftRevisions(checkIds)
      const revisionIds = heads.map(head => head.revisionId)

      const options = Arr.isReadonlyArrayNonEmpty(revisionIds)
        ? yield* statements.findRevisionOptions(revisionIds)
        : []

      return heads.map((head): KnowledgeCheckRevision => ({
        ...head,
        options: options
          .filter(option => option.revisionId === head.revisionId)
          .map(({ id, text, isCorrect }) => ({ id, text, isCorrect })),
      }))
    })

    return KnowledgeCheckCatalogueReader.of({
      checks: Effect.fn('KnowledgeCheckCatalogueReader.checks')(function* (filter) {
        return yield* statements.paginateChecks(filter, filter)
      }, toContentCatalogueReadError),
      questionChecks: Effect.fn('KnowledgeCheckCatalogueReader.questionChecks')(function* (
        questionId,
        page,
      ) {
        const checks = yield* statements.paginateQuestionChecks(questionId, page)

        const revisions = yield* revisionsOf(checks.data.map(check => check.checkId))

        return mapOffsetPage(checks, check => {
          const own = revisions.filter(revision => revision.checkId === check.checkId)

          return {
            ...check,
            published: Option.fromUndefinedOr(own.find(revision => revision.published)),
            draft: Option.fromUndefinedOr(own.find(revision => !revision.published)),
          }
        })
      }, toContentCatalogueReadError),
    })
  }),
)
