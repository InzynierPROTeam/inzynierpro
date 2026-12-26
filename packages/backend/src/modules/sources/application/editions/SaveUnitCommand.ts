import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type {
  DocumentSectionAddress,
  SectionPosition,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { saveUnitOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { imageAssetIds } from '@inzpro/rich-content/rich-content'
import { Array as Arr, Effect, Option, Equal } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import { positionSections } from '../../domain/DocumentSectionRules.js'
import { placeUnit } from '../../domain/DocumentSectionRules.js'
import * as BuildWarningRules from '../../domain/editions/BuildWarningRules.js'
import { retargetRelocations } from '../../domain/editions/RelocationRules.js'
import type { DocumentSection } from '../../domain/ReferenceDocumentModel.js'
import { SourceConflict } from '../../domain/SourceErrors.js'
import { EditionRepository } from '../ports/EditionRepository.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { EliBuildRepository } from '../ports/EliBuildRepository.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as EditionDraft from './EditionDraft.js'

type Input = {
  readonly actorId: UserId
  readonly editionId: DocumentEditionId
  readonly originalAddress: Option.Option<DocumentSectionAddress>
  readonly unit: DocumentSection
  readonly position: SectionPosition
  readonly warning: Option.Option<BuildWarningRules.WarningChoice>
}

export const execute = Effect.fn('Sources.SaveUnitCommand.execute')(function* (input: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const editionRepository = yield* EditionRepository
  const eliBuildReader = yield* EliBuildReader
  const eliBuildRepository = yield* EliBuildRepository
  const referenceDocumentReader = yield* ReferenceDocumentReader
  const sourceReader = yield* SourceReader
  const storedFiles = yield* StoredFiles

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        const { editionId: id, originalAddress, unit, position, warning } = input

        yield* EditionDraft.lockDraft(id)

        const sections = yield* referenceDocumentReader.siblingOrderedEditionSections(id)
        const next = placeUnit(sections, originalAddress, unit, position)

        if (Option.isNone(next)) {
          return yield* new SourceConflict()
        }

        yield* EditionDraft.requireRelocationSources(id, next.value.sections)

        const images = Arr.dedupe(
          Option.match(unit.content, {
            onNone: () => [],
            onSome: imageAssetIds,
          }),
        )

        if ((yield* storedFiles.imageLocations(images)).length < images.length) {
          return yield* new SourceConflict()
        }

        const moves = new Map([...next.value.moved].filter(([from, to]) => from !== to))

        if (moves.size > 0 || Option.isSome(warning)) {
          const warnings = yield* eliBuildReader.editionWarnings(id)
          const existing = sections.find(row => Option.contains(originalAddress, row.address))

          const handled = Option.isSome(warning)
            ? Option.some(
                yield* BuildWarningRules.requireOpenWarning(warnings, warning.value, {
                  address: unit.address,
                  originalAddress,
                  changed: !Equal.equals(existing, unit),
                }),
              )
            : Option.none()

          yield* eliBuildRepository.updateWarnings(
            BuildWarningRules.followUnitSave(warnings, { moves, handled, address: unit.address }),
          )
        }

        if (moves.size > 0) {
          const { retargeted, dropped } = retargetRelocations(
            yield* sourceReader.editionRelocations(id),
            moves,
          )

          yield* Effect.forEach(dropped, address => editionRepository.removeRelocation(id, address))
          yield* Effect.forEach(retargeted, relocation =>
            editionRepository.retargetRelocation(id, relocation),
          )
        }

        yield* editionRepository.replaceSections(id, positionSections(next.value.sections))

        return { id }
      }),
      () => ({ operation: saveUnitOperation, resourceId: input.editionId }),
    ),
  )
})
