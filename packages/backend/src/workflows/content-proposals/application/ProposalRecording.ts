import type { Uuid } from '@inzpro/domain/common/id'
import { generalGuidelines } from '@inzpro/domain/modules/guidelines/guidelines'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Array as Arr, Effect, Option } from 'effect'
import { GuidelinesVersions, ProposalWork } from '~backend/modules/editorial-work/public.js'
import {
  ContentProposals,
  type NewContentProposal,
  type ProposalBasis,
} from '~backend/modules/learning-content/public.js'
import { EditionComparisons, ReferenceDocuments } from '~backend/modules/sources/public.js'

import {
  GuidelinesVersionUnknown,
  ProposalSourceMissing,
  ProposalSourceUnknown,
} from '../domain/ContentProposalErrors.js'
import * as ProposalSourcePolicy from '../domain/ProposalSourcePolicy.js'

export type ReadSource = {
  readonly documentId: ReferenceDocumentId
  readonly editionId: DocumentEditionId
  readonly address: DocumentSectionAddress
}

export type Provenance = {
  readonly guidelinesVersions: NewContentProposal['guidelinesVersions']
  readonly sources: ReadonlyArray<ReadSource>
}

type ProposedDraft = Provenance & {
  readonly actorId: UserId
  readonly kind: QuestionContentRevisionKind
  readonly targetId: Uuid
  readonly revisionId: Uuid
  readonly basis: Option.Option<ProposalBasis>
  readonly itemId: Option.Option<WorkItemId>
  readonly references: ReadonlyArray<{
    readonly documentId: ReferenceDocumentId
    readonly address: Option.Option<DocumentSectionAddress>
  }>
}

export type Recorded = {
  readonly targetId: Uuid
  readonly revisionId: Uuid
  readonly workItemId: WorkItemId
  readonly flagged: boolean
}

const unknownSource = () => Effect.fail(new ProposalSourceUnknown())

const checkSource = Effect.fnUntraced(
  function* ({ documentId, editionId, address }: ReadSource) {
    const referenceDocuments = yield* ReferenceDocuments
    const editionComparisons = yield* EditionComparisons
    const read = yield* referenceDocuments.requireEdition(editionId)
    const sections = yield* referenceDocuments.sectionsAt(editionId, [address])

    if (
      read.documentId !== documentId ||
      Option.isNone(read.publishedAt) ||
      sections.length === 0
    ) {
      return yield* new ProposalSourceUnknown()
    }

    const document = yield* referenceDocuments.find(documentId)

    const currentEditionId = Option.getOrElse(
      Option.flatMap(document, found => found.currentEditionId),
      () => editionId,
    )

    const source = { documentId, editionId, currentEditionId, address }

    if (currentEditionId === editionId) {
      return { ...source, changed: false }
    }

    const { fragments } = yield* editionComparisons.compare({
      fromEditionId: editionId,
      toEditionId: currentEditionId,
    })

    return { ...source, changed: ProposalSourcePolicy.touchesUnit(fragments, address) }
  },
  Effect.catchTags({
    ReferenceDocumentNotFound: unknownSource,
    SourceConflict: unknownSource,
  }),
)

export const record = Effect.fn('ContentProposals.ProposalRecording.record')(function* (
  draft: ProposedDraft,
) {
  const guidelinesVersions = yield* GuidelinesVersions
  const proposalWork = yield* ProposalWork
  const contentProposals = yield* ContentProposals
  const { actorId, kind, targetId, revisionId, guidelinesVersions: reads, basis } = draft

  if (
    !reads.some(read => read.kind === generalGuidelines) ||
    !reads.some(read => read.kind === kind)
  ) {
    return yield* new GuidelinesVersionUnknown()
  }

  for (const read of reads) {
    if (!(yield* guidelinesVersions.exists({ kind: read.kind, number: read.version }))) {
      return yield* new GuidelinesVersionUnknown()
    }
  }

  const addresses = ProposalSourcePolicy.unreadReferences(draft.references, draft.sources)

  if (addresses.length > 0) {
    return yield* new ProposalSourceMissing({ addresses })
  }

  const sources = yield* Effect.forEach(Arr.dedupe(draft.sources), checkSource)

  const workItemId = yield* proposalWork.attach(actorId, {
    itemId: draft.itemId,
    type: kind,
    questionId: targetId,
    revisionId,
  })

  const { flagged } = yield* contentProposals.record({
    kind,
    revisionId,
    authorId: actorId,
    guidelinesVersions: reads,
    itemId: workItemId,
    basis,
    sources,
  })

  return { targetId, revisionId, workItemId, flagged } satisfies Recorded
})
