import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { SyllabusEditionId } from '@inzpro/domain/modules/learning-content/syllabus'
import { confirmSyllabusReviewOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Array as Arr, Context, Effect, Layer, Option } from 'effect'
import { StaffChanges, type StaffPermissionMissing } from '~backend/modules/staff/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { SyllabusNotFound, SyllabusRefused } from '../../domain/syllabi/SyllabusErrors.js'
import * as SyllabusScopeRules from '../../domain/syllabi/SyllabusScopeRules.js'
import { PathScopeRepository } from '../ports/PathScopeRepository.js'
import { SyllabusRepository } from '../ports/SyllabusRepository.js'
import { type PlannedPathScope, SyllabusReviews } from './SyllabusReviews.js'

export type ConfirmedSyllabus = {
  readonly paths: ReadonlyArray<
    PlannedPathScope & { readonly registeredDocumentIds: ReadonlyArray<ReferenceDocumentId> }
  >
}

export class SyllabusConfirmation extends Context.Service<
  SyllabusConfirmation,
  {
    readonly confirm: (
      actorId: UserId,
      editionId: SyllabusEditionId,
    ) => Effect.Effect<
      ConfirmedSyllabus,
      InfrastructureError | StaffPermissionMissing | SyllabusNotFound | SyllabusRefused
    >
  }
>()('backend/sources/SyllabusConfirmation') {
  static readonly layer = Layer.effect(
    SyllabusConfirmation,
    Effect.gen(function* () {
      const staffChanges = yield* StaffChanges
      const syllabusRepository = yield* SyllabusRepository
      const pathScopeRepository = yield* PathScopeRepository
      const syllabusReviews = yield* SyllabusReviews

      return SyllabusConfirmation.of({
        confirm: Effect.fn('Sources.SyllabusConfirmation.confirm')(function* (actorId, editionId) {
          return yield* staffChanges.perform(
            actorId,
            sourcesManagePermission,
            Effect.gen(function* () {
              if (!(yield* syllabusRepository.lockEdition(editionId))) {
                return yield* new SyllabusNotFound()
              }

              const planned = yield* syllabusReviews.review(editionId)

              if (Option.isSome(planned.confirmedAt)) {
                return yield* new SyllabusRefused({ reason: 'alreadyConfirmed' })
              }

              if (planned.blockers.length > 0 || Option.isNone(planned.interpretation)) {
                return yield* new SyllabusRefused({ reason: 'blockedReview' })
              }

              const paths = yield* Effect.forEach(
                planned.paths.toSorted((first, second) =>
                  first.pathId.localeCompare(second.pathId),
                ),
                path =>
                  Effect.gen(function* () {
                    yield* pathScopeRepository.lock(path.pathId)

                    const registeredDocumentIds = yield* pathScopeRepository.register(
                      path.pathId,
                      Arr.dedupe(
                        path.versions.flatMap(version =>
                          version.documents.map(document => document.documentId),
                        ),
                      ),
                    )

                    yield* Effect.forEach(path.versions, ({ base, sessionIds, documents }) =>
                      pathScopeRepository.addVersion({
                        pathId: path.pathId,
                        documents,
                        ...SyllabusScopeRules.nextVersion({
                          kind: planned.series.kind,
                          label: `${planned.series.name} ${planned.edition.number}`,
                          sessionIds,
                          base,
                        }),
                      }),
                    )

                    return { ...path, registeredDocumentIds }
                  }),
              )

              yield* syllabusRepository.confirm(planned.interpretation.value.id, actorId)

              return { paths }
            }),
            () => ({ operation: confirmSyllabusReviewOperation, resourceId: editionId }),
          )
        }),
      })
    }),
  )
}
