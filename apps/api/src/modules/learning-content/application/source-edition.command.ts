import { isDeepStrictEqual } from 'node:util'

import type { UserId } from '@inzpro/domain/modules/identity/user'
import { type DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { SectionPosition } from '@inzpro/domain/modules/learning-content/document-section-address'
import { amendmentUnresolved } from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliWarningIndex } from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  saveUnitOperation,
  removeUnitOperation,
  recordRelocationOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import {
  createEditionOperation,
  editEditionOperation,
  setCurrentEditionOperation,
  changeEditionSharingOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option, Stream } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import {
  inDocumentOrder,
  documentTree,
  placeUnit,
  withSiblingPositions,
} from '../domain/document-section.rules.js'
import { warningIdentity } from '../domain/eli-build.rules.js'
import { SourceConflict, UnknownReferenceDocument } from '../domain/errors.js'
import type { DocumentSection } from '../domain/reference-document.model.js'
import type { EditionRelocation } from '../domain/source.model.js'
import type { EditionDetails, EditionSharing } from '../domain/source.model.js'
import { ContentEditingService } from './content-editing.service.js'
import { EditionWriteService } from './edition-write.service.js'
import { EditorialChangeService } from './editorial-change.service.js'
import { LearningContentRepository } from './learning-content.repository.js'
import { ReferenceDocumentReader } from './reference-document.reader.js'
import { warningReports } from './source-edition.query.js'
import { requireEdition } from './source-edition.query.js'
import { SourceReader } from './source.reader.js'
import { SourceRepository } from './source.repository.js'

export const createEdition = Effect.fn('LearningContent.createEdition')(function* (
  userId: UserId,
  documentId: ReferenceDocumentId,
  input: EditionDetails,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeSource(
      userId,
      ({ id: resourceId }) => ({ operation: createEditionOperation, resourceId }),
      Effect.gen(function* () {
        if (Option.isNone(yield* (yield* SourceReader).find(documentId))) {
          return yield* new UnknownReferenceDocument()
        }

        yield* EditionWriteService.use(service => service.checkFile(input))

        return yield* (yield* SourceRepository).createEdition({ ...input, documentId })
      }),
    ),
  )
})

export const editEdition = Effect.fn('LearningContent.editEdition')(function* (
  userId: UserId,
  id: DocumentEditionId,
  input: EditionDetails,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeSource(
      userId,
      ({ id: resourceId }) => ({ operation: editEditionOperation, resourceId }),
      Effect.gen(function* () {
        const current = yield* EditionWriteService.use(service => service.requireDraft(id))

        if (
          Option.getOrNull(input.pdfAssetId) !== Option.getOrNull(current.pdfAssetId) &&
          (yield* (yield* SourceReader).hasOfficialFiles(id))
        ) {
          return yield* new SourceConflict()
        }

        yield* EditionWriteService.use(service => service.checkFile(input))
        yield* (yield* SourceRepository).editEdition({ ...input, id })

        return { id }
      }),
    ),
  )
})

export const publishEdition = Effect.fn('LearningContent.publishEdition')(function* (
  userId: UserId,
  id: DocumentEditionId,
) {
  const transaction = yield* Transaction
  const editionWriteService = yield* EditionWriteService

  return yield* transaction.run(editionWriteService.publishManual(userId, id))
})

export const setCurrentEdition = Effect.fn('LearningContent.setCurrentEdition')(function* (
  userId: UserId,
  id: DocumentEditionId,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeSource(
      userId,
      ({ id: resourceId }) => ({
        operation: setCurrentEditionOperation,
        resourceId,
      }),
      Effect.gen(function* () {
        const edition = yield* requireEdition(id)

        if (Option.isNone(edition.publishedAt)) {
          return yield* new SourceConflict()
        }

        yield* (yield* LearningContentRepository).makeCurrentEdition(edition.documentId, id)

        return { id }
      }),
    ),
  )
})

export const changeEditionSharing = Effect.fn('LearningContent.changeEditionSharing')(function* (
  userId: UserId,
  id: DocumentEditionId,
  input: EditionSharing,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeSource(
      userId,
      ({ id: resourceId }) => ({
        operation: changeEditionSharingOperation,
        resourceId,
      }),
      Effect.gen(function* () {
        const edition = yield* requireEdition(id)

        if (Option.isSome(edition.publishedAt)) {
          yield* EditionWriteService.use(service => service.checkStructure(id, input.availability))
        }

        yield* EditionWriteService.use(service =>
          service.checkFile({ ...input, pdfAssetId: edition.pdfAssetId }),
        )
        yield* (yield* SourceRepository).share({ ...input, id })

        return { id }
      }),
    ),
  )
})

type UnitEdit = {
  readonly originalAddress: Option.Option<DocumentSectionAddress>
  readonly unit: DocumentSection
  readonly position: SectionPosition
  readonly warning: Option.Option<{ readonly buildId: EliBuildId; readonly index: EliWarningIndex }>
}

const updateWarnings = Effect.fn('LearningContent.updateWarnings')(function* (
  id: DocumentEditionId,
  targets: ReadonlyMap<DocumentSectionAddress, DocumentSectionAddress>,
  edit: UnitEdit,
  unitChanged: boolean,
) {
  const sourceReader = yield* SourceReader
  const { warning } = edit

  const selected = Option.isSome(warning)
    ? Option.flatMap(yield* sourceReader.warningReport(id, warning.value.buildId), report =>
        Option.fromNullishOr(report.warnings[warning.value.index]),
      )
    : Option.none()

  if (Option.isSome(warning)) {
    if (
      Option.isNone(selected) ||
      selected.value.handled ||
      (selected.value.kind === amendmentUnresolved && !unitChanged) ||
      Option.exists(
        selected.value.address,
        address => address !== edit.unit.address && !Option.contains(edit.originalAddress, address),
      )
    ) {
      return yield* new SourceConflict()
    }
  }

  const sourceRepository = yield* SourceRepository

  yield* Stream.runForEach(yield* warningReports(id), row =>
    Effect.gen(function* () {
      if (Option.isNone(row.report)) {
        return
      }

      const report = row.report.value

      const warnings = report.warnings.map(item => {
        if (item.handled) {
          const resolutionAddress = Option.map(
            item.resolutionAddress,
            address => targets.get(address) ?? address,
          )

          return { ...item, resolutionAddress }
        }

        if (Option.exists(selected, value => warningIdentity(item) === warningIdentity(value))) {
          return { ...item, handled: true, resolutionAddress: Option.some(edit.unit.address) }
        }

        const address = Option.getOrUndefined(item.address)
        const target = address && targets.get(address)

        return target ? { ...item, address: Option.some(target) } : item
      })

      if (!isDeepStrictEqual(report.warnings, warnings)) {
        yield* sourceRepository.updateReport(row.id, { ...report, warnings })
      }
    }),
  )
})

const replaceSections = Effect.fn('LearningContent.replaceSections')(function* (
  id: DocumentEditionId,
  sections: ReadonlyArray<DocumentSection>,
) {
  yield* (yield* SourceRepository).clearSections(id)
  yield* (yield* LearningContentRepository).addEditionSections(
    withSiblingPositions(sections, row => Option.getOrNull(row.parentAddress)).map(row => ({
      ...row,
      editionId: id,
      position: SectionPosition.make(row.position),
    })),
  )
})

export const saveUnit = Effect.fn('LearningContent.saveUnit')(function* (
  userId: UserId,
  id: DocumentEditionId,
  input: UnitEdit,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeSource(
      userId,
      () => ({ operation: saveUnitOperation, resourceId: id }),
      Effect.gen(function* () {
        yield* EditionWriteService.use(service => service.requireDraft(id))
        const sections = yield* (yield* ReferenceDocumentReader).siblingOrderedEditionSections(id)

        const { originalAddress, unit, position, warning } = input
        const next = placeUnit(sections, originalAddress, unit, position)

        if (Option.isNone(next)) {
          return yield* new SourceConflict()
        }

        if (Option.isSome(unit.content)) {
          yield* (yield* ContentEditingService)
            .requireStoredAssets(unit.content.value)
            .pipe(Effect.catchTag('UnknownContentAsset', () => Effect.fail(new SourceConflict())))
        }

        const targets = new Map([...next.value.moved].filter(([from, to]) => from !== to))

        if (targets.size > 0 || Option.isSome(warning)) {
          const existing = sections.find(row => Option.contains(originalAddress, row.address))

          yield* updateWarnings(id, targets, input, !isDeepStrictEqual(existing, unit))
        }

        yield* replaceSections(id, next.value.sections)

        return { id }
      }),
    ),
  )
})

export const removeUnit = Effect.fn('LearningContent.removeUnit')(function* (
  userId: UserId,
  id: DocumentEditionId,
  input: { readonly address: DocumentSectionAddress },
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeSource(
      userId,
      () => ({ operation: removeUnitOperation, resourceId: id }),
      Effect.gen(function* () {
        yield* EditionWriteService.use(service => service.requireDraft(id))
        const sections = yield* (yield* ReferenceDocumentReader).siblingOrderedEditionSections(id)
        const root = sections.find(row => row.address === input.address)

        if (!root) {
          return yield* new SourceConflict()
        }

        const branch = new Set(documentTree(sections).unitWithDescendants(root))
        const removed = new Set([...branch].map(row => row.address))
        const sourceRepository = yield* SourceRepository

        yield* Stream.runForEach(yield* warningReports(id), row =>
          Effect.gen(function* () {
            if (Option.isNone(row.report)) {
              return
            }

            const report = row.report.value
            const isRemoved = (address: DocumentSectionAddress) => removed.has(address)

            if (
              report.warnings.some(item => !item.handled && Option.exists(item.address, isRemoved))
            ) {
              return yield* new SourceConflict()
            }

            const warnings = report.warnings.map(item =>
              Option.exists(item.resolutionAddress, isRemoved)
                ? { ...item, resolutionAddress: Option.none() }
                : item,
            )

            if (!isDeepStrictEqual(report.warnings, warnings)) {
              yield* sourceRepository.updateReport(row.id, { ...report, warnings })
            }
          }),
        )

        yield* replaceSections(id, inDocumentOrder(sections.filter(row => !branch.has(row))))

        return { id }
      }),
    ),
  )
})

export const recordRelocation = Effect.fn('LearningContent.recordRelocation')(function* (
  userId: UserId,
  id: DocumentEditionId,
  input: EditionRelocation,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeSource(
      userId,
      () => ({ operation: recordRelocationOperation, resourceId: id }),
      Effect.gen(function* () {
        yield* EditionWriteService.use(service => service.requireDraft(id))
        const existing = yield* (yield* SourceReader).hasRelocation(id, input.fromAddress)

        if (input.fromAddress === input.toAddress || existing) {
          return yield* new SourceConflict()
        }

        yield* (yield* LearningContentRepository).recordSectionRelocation({
          ...input,
          editionId: id,
        })

        return { id }
      }),
    ),
  )
})
