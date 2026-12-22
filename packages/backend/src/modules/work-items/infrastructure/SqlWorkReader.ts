import { recalledQuestionSetSubmission } from '@inzpro/domain/modules/submissions/submission'
import { workAssigneeMe } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Layer, Array as Arr, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { WorkReader } from '../application/WorkReader.js'
import { makeWorkQueueStatements } from './WorkQueueStatements.js'

export const layer = Layer.effect(
  WorkReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeWorkQueueStatements(sql)

    return WorkReader.of({
      editionReview: Effect.fn('WorkReader.editionReview')(id =>
        statements.findEditionReview(id).pipe(InfrastructureError.wrap('WorkReader')),
      ),
      original: Effect.fn('WorkReader.original')((itemId, id, now) =>
        statements
          .findOriginal({ id, itemId, now })
          .pipe(
            Effect.map(Option.map(row => row.original)),
            InfrastructureError.wrap('WorkReader'),
          ),
      ),
      counts: Effect.fn('WorkReader.counts')(function* (user) {
        return yield* statements.findCounts(user)
      }, InfrastructureError.wrap('WorkReader')),
      assignees: Effect.fn('WorkReader.assignees')(function* (filter) {
        return yield* statements.paginateMembers(filter, filter)
      }, InfrastructureError.wrap('WorkReader')),
      paths: Effect.fn('WorkReader.paths')(function* (filter) {
        return yield* statements.paginatePaths(filter, filter)
      }, InfrastructureError.wrap('WorkReader')),
      history: Effect.fn('WorkReader.history')(function* (itemId, filter) {
        return yield* statements.paginateHistory(itemId, filter)
      }, InfrastructureError.wrap('WorkReader')),
      sources: Effect.fn('WorkReader.sources')(function* (itemId, filter) {
        const sources = yield* statements.paginateSources(itemId, filter)

        const recallIds = sources.data
          .filter(source => source.type === recalledQuestionSetSubmission)
          .map(source => source.id)

        const recalls = Arr.isReadonlyArrayNonEmpty(recallIds)
          ? yield* statements.findRecalls({ itemId, sourceIds: recallIds })
          : []

        return mapOffsetPage(sources, source => ({
          ...source,
          recalls: recalls.filter(recall => recall.sourceId === source.id),
        }))
      }, InfrastructureError.wrap('WorkReader')),
      item: Effect.fn('WorkReader.item')(function* (id) {
        return yield* statements.findItem(id)
      }, InfrastructureError.wrap('WorkReader')),
      targets: Effect.fn('WorkReader.targets')(function* (itemId, filter) {
        const matching = { itemId, targetId: filter.targetId }

        return yield* statements.paginateTargets(matching, filter)
      }, InfrastructureError.wrap('WorkReader')),
      redactions: Effect.fn('WorkReader.redactions')(function* (itemId, now, filter) {
        return yield* statements.paginateRedactions({ itemId, now }, filter)
      }, InfrastructureError.wrap('WorkReader')),
      list: Effect.fn('WorkReader.list')(function* (user, filter) {
        const { status, kind, priority, sourceId, pathId, assignee } = filter
        const assigned = assignee === workAssigneeMe ? user : assignee
        const matching = { status, kind, priority, sourceId, pathId, assigned }

        return yield* statements.paginateItems(matching, filter)
      }, InfrastructureError.wrap('WorkReader')),
    })
  }),
)
