import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Layer } from 'effect'
import {
  CandidateConversions,
  GuidelinesVersions,
  ProposalWork,
} from '~backend/modules/editorial-work/public.js'
import { RegionalLinks, ContentProposals } from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'
import { EditionComparisons, ReferenceDocuments } from '~backend/modules/sources/public.js'

export const workItemId = WorkItemId.make('40000000-0000-7000-8000-000000000101')
export const documentId = ReferenceDocumentId.make('40000000-0000-7000-8000-000000000102')
export const editionId = DocumentEditionId.make('40000000-0000-7000-8000-000000000103')
export const address = DocumentSectionAddress.make('art:1')

export const provenance = (kind: 'written_question' | 'oral_question' | 'knowledge_check') => ({
  guidelinesVersions: [
    { kind: 'general', version: GuidelinesVersionNumber.make(1) },
    { kind, version: GuidelinesVersionNumber.make(1) },
  ] as const,
  sources: [],
})

export const recording = (
  recorder: ReturnType<typeof fix.makeRecorder>,
  { knownGuidelines = true, flagged = false } = {},
) =>
  Layer.mergeAll(
    Layer.mock(CandidateConversions)({
      paths: (_, __, ___, chosen) => Effect.succeed(chosen),
      convert: () => Effect.void,
    }),
    Layer.mock(GuidelinesVersions)({ exists: recorder.answers('exists', knownGuidelines) }),
    Layer.mock(ProposalWork)({ attach: recorder.answers('attach', workItemId) }),
    Layer.mock(RegionalLinks)({}),
    Layer.mock(ContentProposals)({ record: recorder.answers('record', { flagged }) }),
    Layer.mock(ReferenceDocuments)({}),
    Layer.mock(EditionComparisons)({}),
  )
