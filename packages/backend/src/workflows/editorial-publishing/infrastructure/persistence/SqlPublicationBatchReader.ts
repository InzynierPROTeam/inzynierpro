import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { PublicationBatchReader } from '../../application/ports/PublicationBatchReader.js'
import { makePublicationBatchStatements } from './PublicationBatchStatements.js'

export const layer = Layer.effect(
  PublicationBatchReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makePublicationBatchStatements(sql)

    return PublicationBatchReader.of({
      contains: Effect.fn('EditorialPublishing.SqlPublicationBatchReader.contains')(
        selection => statements.contains(selection).pipe(Effect.map(row => row.matches)),
        InfrastructureError.wrap('PublicationBatchReader'),
      ),
      list: Effect.fn('EditorialPublishing.SqlPublicationBatchReader.list')(function* (page) {
        const groups = yield* statements.paginatePublicationBatches(undefined, page)

        const drafts =
          groups.data.length === 0
            ? []
            : yield* statements.findDrafts(groups.data.map(group => group.groupId))

        return mapOffsetPage(groups, group => ({
          ...group,
          drafts: drafts.filter(
            draft => draft.kind === group.kind && draft.groupId === group.groupId,
          ),
        }))
      }, InfrastructureError.wrap('PublicationBatchReader')),
    })
  }),
)
