import type { Uuid } from '@inzpro/domain/common/id'
import {
  convertedCandidate,
  duplicateCandidate,
  newCandidate,
  type CandidateKind,
} from '@inzpro/domain/modules/candidates/candidate'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer, Schema } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { CandidateRepository } from './ports/CandidateRepository.js'

const discardedDraftNote = 'Draft discarded'

export class CandidateConversionRefused extends Schema.TaggedError<
  CandidateConversionRefused,
  { readonly brand: unique symbol }
>()('CandidateConversionRefused', {}) {}

export class PathReviewRequired extends Schema.TaggedError<
  PathReviewRequired,
  { readonly brand: unique symbol }
>()('PathReviewRequired', {}) {}

export type CandidateSelection = {
  readonly candidateIds?: readonly Uuid[]
  readonly pathReason?: string
}

type Paths = readonly QualificationPathId[]

export class CandidateConversions extends Context.Service<
  CandidateConversions,
  {
    readonly paths: (
      selection: CandidateSelection,
      kind: CandidateKind,
      scopeId: Uuid,
      chosen: Paths | undefined,
    ) => Effect.Effect<Paths | undefined, InfrastructureError | PathReviewRequired>
    readonly convert: (
      selection: CandidateSelection,
      actorId: UserId,
      kind: CandidateKind,
      revisionId: Uuid,
    ) => Effect.Effect<void, InfrastructureError | CandidateConversionRefused>
    readonly revert: (
      actorId: UserId,
      removedIds: readonly Uuid[],
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/editorial-work/CandidateConversions') {
  static readonly layer = Layer.effect(
    CandidateConversions,
    Effect.gen(function* () {
      const candidateRepository = yield* CandidateRepository

      return CandidateConversions.of({
        paths: Effect.fn('EditorialWork.CandidateConversions.paths')(function* (
          { candidateIds, pathReason },
          kind,
          scopeId,
          chosen,
        ) {
          if (!candidateIds?.length) {
            return chosen
          }

          const recommended = yield* candidateRepository.recommendations(
            candidateIds,
            kind,
            scopeId,
          )

          const selected = chosen ?? recommended

          const overridden =
            selected.some(id => !recommended.includes(id)) ||
            recommended.some(id => !selected.includes(id))

          if (
            (!recommended.length && !chosen) ||
            ((!recommended.length || overridden) && !pathReason?.trim())
          ) {
            return yield* new PathReviewRequired()
          }

          return selected
        }),
        convert: Effect.fn('EditorialWork.CandidateConversions.convert')(function* (
          { candidateIds, pathReason },
          actorId,
          kind,
          revisionId,
        ) {
          if (
            candidateIds?.length &&
            !(yield* candidateRepository.convert(
              actorId,
              candidateIds,
              kind,
              revisionId,
              convertedCandidate,
              pathReason,
            ))
          ) {
            return yield* new CandidateConversionRefused()
          }
        }),
        revert: Effect.fn('EditorialWork.CandidateConversions.revert')(
          function* (actorId, removedIds) {
            yield* candidateRepository.reopen(actorId, removedIds, {
              from: [convertedCandidate, duplicateCandidate],
              to: newCandidate,
              note: discardedDraftNote,
            })
          },
        ),
      })
    }),
  )
}
