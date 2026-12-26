import { workAssigneeMe } from '@inzpro/domain/modules/work-items/work-item'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { WorkItemReader } from '../../application/ports/WorkItemReader.js'
import { makeWorkItemReadStatements } from './WorkItemReadStatements.js'

export const layer = Layer.effect(
  WorkItemReader,
  Effect.gen(function* () {
    const statements = makeWorkItemReadStatements(yield* SqlClient.SqlClient)

    return WorkItemReader.of({
      find: Effect.fn('EditorialWork.SqlWorkItemReader.find')(function* (id) {
        return yield* statements.findItem(id)
      }, InfrastructureError.wrap('WorkItemReader')),
      list: Effect.fn('EditorialWork.SqlWorkItemReader.list')(function* (userId, filter) {
        const { status, kind, priority, sourceId, pathId, assignee } = filter
        const assigned = assignee === workAssigneeMe ? userId : assignee
        const matching = { status, kind, priority, sourceId, pathId, assigned }

        return yield* statements.paginateItems(matching, filter)
      }, InfrastructureError.wrap('WorkItemReader')),
      counts: Effect.fn('EditorialWork.SqlWorkItemReader.counts')(function* (userId) {
        return yield* statements.findCounts(userId)
      }, InfrastructureError.wrap('WorkItemReader')),
      assignees: Effect.fn('EditorialWork.SqlWorkItemReader.assignees')(function* (filter) {
        return yield* statements.paginateMembers(filter, filter)
      }, InfrastructureError.wrap('WorkItemReader')),
      paths: Effect.fn('EditorialWork.SqlWorkItemReader.paths')(function* (filter) {
        return yield* statements.paginatePaths(filter, filter)
      }, InfrastructureError.wrap('WorkItemReader')),
      history: Effect.fn('EditorialWork.SqlWorkItemReader.history')(function* (id, page) {
        return yield* statements.paginateHistory(id, page)
      }, InfrastructureError.wrap('WorkItemReader')),
      targets: Effect.fn('EditorialWork.SqlWorkItemReader.targets')(function* (itemId, filter) {
        return yield* statements.paginateTargets({ itemId, targetId: filter.targetId }, filter)
      }, InfrastructureError.wrap('WorkItemReader')),
      sources: Effect.fn('EditorialWork.SqlWorkItemReader.sources')(function* (id, page) {
        return yield* statements.paginateSources(id, page)
      }, InfrastructureError.wrap('WorkItemReader')),
      assessments: Effect.fn('EditorialWork.SqlWorkItemReader.assessments')(function* (sourceIds) {
        return Arr.isReadonlyArrayNonEmpty(sourceIds)
          ? yield* statements.findAssessments(sourceIds)
          : []
      }, InfrastructureError.wrap('WorkItemReader')),
      syllabusReview: Effect.fn('EditorialWork.SqlWorkItemReader.syllabusReview')(function* (id) {
        return Option.map(yield* statements.findSyllabusReview(id), row => row.editionId)
      }, InfrastructureError.wrap('WorkItemReader')),
      editionReview: Effect.fn('EditorialWork.SqlWorkItemReader.editionReview')(function* (id) {
        return yield* statements.findEditionReview(id)
      }, InfrastructureError.wrap('WorkItemReader')),
    })
  }),
)
