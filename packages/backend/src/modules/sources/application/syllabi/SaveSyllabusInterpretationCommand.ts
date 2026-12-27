import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  actSyllabusItem,
  documentSyllabusItem,
  InterpretationVersion,
  type SyllabusEditionId,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { saveSyllabusInterpretationOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { SyllabusNotFound, SyllabusRefused } from '../../domain/syllabi/SyllabusErrors.js'
import type { RequestedSyllabusItem, SyllabusItem } from '../../domain/syllabi/SyllabusModel.js'
import { carriedBuild, toEliAmendments } from '../../domain/syllabi/SyllabusRules.js'
import * as EliBuildStart from '../eli-import/EliBuildStart.js'
import { SyllabusReader } from '../ports/SyllabusReader.js'
import { SyllabusRepository } from '../ports/SyllabusRepository.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'

export type OpenSyllabusReview = (
  editionId: SyllabusEditionId,
) => Effect.Effect<void, InfrastructureError>

type Input = {
  readonly actorId: UserId
  readonly editionId: SyllabusEditionId
  readonly items: ReadonlyArray<RequestedSyllabusItem>
  readonly openReview: OpenSyllabusReview
}

const requireKnownReferences = Effect.fnUntraced(function* (
  items: ReadonlyArray<RequestedSyllabusItem>,
) {
  const qualificationDirectory = yield* QualificationDirectory
  const referenceDocuments = yield* ReferenceDocuments
  const known = new Set((yield* qualificationDirectory.paths).map(path => path.id))

  for (const item of items) {
    const pathIds = item.paths.map(path => path.pathId)

    if (pathIds.some(id => !known.has(id))) {
      return yield* new SyllabusRefused({ reason: 'unknownPath' })
    }

    if (new Set(pathIds).size !== pathIds.length) {
      return yield* new SyllabusRefused({ reason: 'repeatedPath' })
    }
  }

  const documentIds = items.flatMap(item =>
    item.target.kind === documentSyllabusItem ? [item.target.documentId] : [],
  )

  if (!(yield* referenceDocuments.exist([...new Set(documentIds)]))) {
    return yield* new SyllabusRefused({ reason: 'unknownDocument' })
  }
})

export const execute = Effect.fn('Sources.SaveSyllabusInterpretationCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const syllabusReader = yield* SyllabusReader
  const syllabusRepository = yield* SyllabusRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        if (!(yield* syllabusRepository.lockEdition(input.editionId))) {
          return yield* new SyllabusNotFound()
        }

        const edition = yield* syllabusReader.findEdition(input.editionId)

        if (Option.isNone(edition)) {
          return yield* new SyllabusNotFound()
        }

        yield* requireKnownReferences(input.items)

        const previous = yield* syllabusReader.latestInterpretation(input.editionId)

        const previousItems = Option.match(previous, {
          onNone: () => [],
          onSome: interpretation => interpretation.items,
        })

        const failedBuilds = new Set(
          (yield* syllabusReader.buildOutcomes(
            previousItems.flatMap(item =>
              item.target.kind === actSyllabusItem ? [item.target.buildId] : [],
            ),
          ))
            .filter(outcome => outcome.failed)
            .map(outcome => outcome.buildId),
        )

        const items: Array<SyllabusItem> = []

        for (const item of input.items) {
          const { target } = item

          if (target.kind !== actSyllabusItem) {
            items.push({ ...item, target })
            continue
          }

          const carried = Option.filter(
            carriedBuild(target, previousItems),
            buildId => !failedBuilds.has(buildId),
          )

          const buildId = Option.isSome(carried)
            ? carried.value
            : (yield* EliBuildStart.startBuild({
                actorId: input.actorId,
                identifier: target.identifier,
                amendments: toEliAmendments(target.amendments, edition.value.stateDate),
              })).id

          items.push({ ...item, target: { ...target, buildId } })
        }

        const version = InterpretationVersion.make(
          Option.match(previous, { onNone: () => 0, onSome: value => value.version }) + 1,
        )

        const { id } = yield* syllabusRepository.addInterpretation({
          editionId: input.editionId,
          authorId: input.actorId,
          version,
          items,
        })

        yield* input.openReview(input.editionId)

        return { id, version }
      }),
      ({ id: resourceId }) => ({ operation: saveSyllabusInterpretationOperation, resourceId }),
    ),
  )
})
