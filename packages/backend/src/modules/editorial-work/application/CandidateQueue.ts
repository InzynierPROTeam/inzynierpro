import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import type { Uuid } from '@inzpro/domain/common/id'
import { contentEditPermission, sourcesManagePermission } from '@inzpro/domain/common/permission'
import { newCandidate } from '@inzpro/domain/modules/candidates/candidate'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { FileStorage, signedReadLifetime } from '~backend/runtime/storage/FileStorage.js'

import { CandidateEditingService } from './CandidateEditingService.js'
import {
  CandidateReader,
  type BatchFilters,
  type CandidateFilters,
} from './ports/CandidateReader.js'
import { CandidateRepository } from './ports/CandidateRepository.js'

export const expire = Effect.fn('EditorialWork.CandidateQueue.expire')(function* () {
  yield* (yield* CandidateRepository).expire(newCandidate)
})

export const matches = Effect.fn('EditorialWork.CandidateQueue.matches')(function* (id: Uuid) {
  return yield* (yield* CandidateEditingService).matches(id)
})

export const authorized = Effect.fn('EditorialWork.CandidateQueue.authorized')(function* (
  actorId: UserId,
) {
  yield* (yield* StaffAccess).require(actorId, contentEditPermission)
})

export const list = Effect.fn('EditorialWork.CandidateQueue.list')(function* (
  actorId: UserId,
  query: CandidateFilters,
) {
  yield* authorized(actorId)
  yield* expire()

  return yield* (yield* CandidateReader).list(query)
})

export const batches = Effect.fn('EditorialWork.CandidateQueue.batches')(function* (
  actorId: UserId,
  query: BatchFilters,
) {
  yield* authorized(actorId)
  yield* expire()

  return yield* (yield* CandidateReader).batches(query)
})

export const history = Effect.fn('EditorialWork.CandidateQueue.history')(function* (
  actorId: UserId,
  id: Uuid,
  page: CandidateFilters,
) {
  yield* authorized(actorId)
  yield* expire()

  return yield* (yield* CandidateReader).history(id, page)
})

export const detail = Effect.fn('EditorialWork.CandidateQueue.detail')(function* (
  actorId: UserId,
  id: Uuid,
) {
  yield* authorized(actorId)
  const found = yield* (yield* CandidateEditingService).find(id)

  if (Option.isNone(found)) {
    return Option.none()
  }

  const fileStorage = yield* FileStorage

  const images = yield* Effect.forEach(found.value.images, ({ assetId, storageKey }) =>
    Effect.map(fileStorage.signedGetUrl(storageKey, signedReadLifetime), url => ({ assetId, url })),
  )

  return Option.some({
    ...found.value,
    images,
    claimedBy: Option.getOrNull(found.value.claimedBy),
    claimExpiresAt: Option.getOrNull(
      Option.map(found.value.claimExpiresAt, dateTimeUtcToUtcIsoDateTime),
    ),
  })
})

export const categoryReview = Effect.fn('EditorialWork.CandidateQueue.categoryReview')(function* (
  actorId: UserId,
  id: Uuid,
) {
  yield* (yield* StaffAccess).require(actorId, sourcesManagePermission)

  return Option.map(yield* (yield* CandidateReader).categoryReview(id), found => found.review)
})
