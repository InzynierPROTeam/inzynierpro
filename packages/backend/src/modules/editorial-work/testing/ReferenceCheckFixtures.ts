import { Uuid } from '@inzpro/domain/common/id'
import {
  DocumentEditionId,
  fullContentAvailability,
  officialConsolidatedText,
} from '@inzpro/domain/modules/learning-content/document-edition'
import {
  DocumentSectionAddress,
  SectionPosition,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { inForceSection } from '@inzpro/domain/modules/learning-content/document-section-status'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Option } from 'effect'
import {
  addExamDocument,
  addExamQuestion,
  examConfiguration,
  pathOf,
} from '~backend/testing/ExamContent.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

import { ReferenceCheckRepository } from '../application/ports/ReferenceCheckRepository.js'
import type { ReferenceCheck } from '../domain/ReferenceCheck.js'
import * as WorkItemFixtures from './WorkItemFixtures.js'

const address = DocumentSectionAddress.make('art:1')

export const uncheckedAddress = DocumentSectionAddress.make('art:2')

const topicAddress = DocumentSectionAddress.make('art:3')

export const checkedQuestion = Effect.gen(function* () {
  const pathId = yield* pathOf(examConfiguration)
  const documentId = yield* addExamDocument(pathId)

  const edition = Effect.gen(function* () {
    const id = DocumentEditionId.make(yield* WorkItemFixtures.uuid)

    yield* SourceFixtures.createEdition({
      id,
      documentId,
      label: `Edition ${id}`,
      textKind: officialConsolidatedText,
      effectiveFrom: DateTime.makeUnsafe('2025-01-01T00:00:00.000Z'),
      externalUrl: 'https://isap.sejm.gov.pl/',
      pdfAssetId: Option.none(),
      availability: fullContentAvailability,
      downloadable: false,
      published: false,
    })
    yield* SourceFixtures.saveSectionContent({
      editionId: id,
      address,
      parentAddress: Option.none(),
      position: SectionPosition.make(1),
      title: Option.none(),
      marker: Option.none(),
      status: inForceSection,
      content: Option.some(paragraphs('Wording.')),
    })

    return id
  })

  const editions = { fromEditionId: yield* edition, toEditionId: yield* edition }

  const created = yield* addExamQuestion(pathId, documentId, {
    references: [
      { documentId, address, page: null, kind: 'direct_basis', isCritical: true },
      { documentId, address: uncheckedAddress, page: null, kind: 'aid', isCritical: false },
      { documentId, address: topicAddress, page: null, kind: 'topic', isCritical: false },
    ],
  })

  const question = {
    questionKind: 'written_question' as const,
    questionId: Uuid.make(created.id),
    revisionId: Uuid.make(created.revisionId),
  }

  const fragment = { beforeAddress: Option.some(address), afterAddress: Option.some(address) }

  return { documentId, editions, question, address, fragment }
})

export const openCheck = Effect.fnUntraced(function* (
  { editions, question, fragment }: Effect.Success<typeof checkedQuestion>,
  itemId: WorkItemId,
) {
  const referenceCheckRepository = yield* ReferenceCheckRepository
  const check: ReferenceCheck = { ...editions, ...question, itemId, fragments: [fragment] }

  yield* referenceCheckRepository.add(check)

  return check
})
