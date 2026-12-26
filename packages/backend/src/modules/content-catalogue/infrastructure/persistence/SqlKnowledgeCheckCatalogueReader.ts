import type { OralKnowledgeCheckId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { KnowledgeCheckCatalogueReader } from '../../application/ports/KnowledgeCheckCatalogueReader.js'
import type { KnowledgeCheckRevision } from '../../domain/KnowledgeCheckCatalogueModel.js'
import { makeKnowledgeCheckCatalogueStatements } from './KnowledgeCheckCatalogueReadStatements.js'

export const layer = Layer.effect(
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
      checks: Effect.fn('ContentCatalogue.SqlKnowledgeCheckCatalogueReader.checks')(function* (
        filter,
      ) {
        return yield* statements.paginateChecks(filter, filter)
      }, InfrastructureError.wrap('KnowledgeCheckCatalogueReader')),
      questionChecks: Effect.fn('ContentCatalogue.SqlKnowledgeCheckCatalogueReader.questionChecks')(
        function* (questionId, page) {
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
        },
        InfrastructureError.wrap('KnowledgeCheckCatalogueReader'),
      ),
    })
  }),
)
