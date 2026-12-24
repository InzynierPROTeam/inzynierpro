import type { Uuid } from '@inzpro/domain/common/id'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Array as Arr, Effect, DateTime, Option } from 'effect'
import { mapOffsetPage, type OffsetPageRequest } from '~backend/database/OffsetPagination.js'
import {
  EditorialQuestions,
  type EditorialSearch,
} from '~backend/modules/learning-content/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { InvalidWorkChange } from '../domain/Errors.js'
import {
  type AssigneeFilter,
  type TargetFilter,
  type QueueFilter,
  type WorkPathFilter,
  WorkReader,
} from './WorkReader.js'

export const listWork = Effect.fn('WorkItems.listWork')(function* (
  user: UserId,
  filter: QueueFilter,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(user, workItemsHandlePermission))

  return yield* WorkReader.use(questions => questions.list(user, filter))
})

export const searchCatalogue = Effect.fn('WorkItems.searchCatalogue')(function* (
  user: UserId,
  filter: EditorialSearch & OffsetPageRequest<never>,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(user, workItemsHandlePermission))

  return yield* EditorialQuestions.use(questions => questions.search(filter))
})

export const getWorkItem = Effect.fn('WorkItems.getWorkItem')(function* (
  user: UserId,
  id: WorkItemId,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(user, workItemsHandlePermission))
  const item = yield* WorkReader.use(questions => questions.item(id))

  if (Option.isNone(item)) {
    return yield* new InvalidWorkChange()
  }

  return item.value
})

export const listWorkTargets = Effect.fn('WorkItems.listWorkTargets')(function* (
  user: UserId,
  id: WorkItemId,
  filter: TargetFilter,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(user, workItemsHandlePermission))
  const targets = yield* WorkReader.use(questions => questions.targets(id, filter))

  const previews = yield* EditorialQuestions.use(questions =>
    questions.previews(
      [],
      targets.data.map(target => target.targetId),
    ),
  )

  return mapOffsetPage(targets, target => ({
    ...target,
    preview: Arr.findFirst(
      previews,
      revision => revision.current && revision.questionId === target.targetId,
    ),
  }))
})

export const listWorkRedactions = Effect.fn('WorkItems.listWorkRedactions')(function* (
  user: UserId,
  id: WorkItemId,
  filter: OffsetPageRequest<never>,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(user, workItemsHandlePermission))
  const now = yield* DateTime.now

  return yield* WorkReader.use(questions => questions.redactions(id, now, filter))
})

export const getOriginal = Effect.fn('WorkItems.getOriginal')(function* (
  user: UserId,
  id: WorkItemId,
  redactionId: Uuid,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(user, workItemsHandlePermission))
  const now = yield* DateTime.now
  const result = yield* WorkReader.use(repo => repo.original(id, redactionId, now))

  if (Option.isNone(result)) {
    return yield* new InvalidWorkChange()
  }

  return { original: result.value }
})

export const listWorkSources = Effect.fn('WorkItems.listWorkSources')(function* (
  user: UserId,
  id: WorkItemId,
  filter: OffsetPageRequest<never>,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(user, workItemsHandlePermission))
  const sources = yield* WorkReader.use(questions => questions.sources(id, filter))
  const ids = Arr.getSomes(sources.data.map(source => source.revisionId))
  const previews = yield* EditorialQuestions.use(questions => questions.previews(ids, []))

  return mapOffsetPage(sources, source => ({
    ...source,
    preview: Option.flatMap(source.revisionId, id =>
      Arr.findFirst(previews, revision => revision.revisionId === id),
    ),
  }))
})

export const getWorkCounts = Effect.fn('WorkItems.getWorkCounts')(function* (user: UserId) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(user, workItemsHandlePermission))

  return yield* WorkReader.use(questions => questions.counts(user))
})

export const listWorkAssignees = Effect.fn('WorkItems.listWorkAssignees')(function* (
  user: UserId,
  filter: AssigneeFilter,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(user, workItemsHandlePermission))

  return yield* WorkReader.use(questions => questions.assignees(filter))
})

export const listWorkPaths = Effect.fn('WorkItems.listWorkPaths')(function* (
  user: UserId,
  filter: WorkPathFilter,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(user, workItemsHandlePermission))

  return yield* WorkReader.use(questions => questions.paths(filter))
})

export const listWorkHistory = Effect.fn('WorkItems.listWorkHistory')(function* (
  user: UserId,
  id: WorkItemId,
  filter: OffsetPageRequest<never>,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(user, workItemsHandlePermission))

  return yield* WorkReader.use(questions => questions.history(id, filter))
})
