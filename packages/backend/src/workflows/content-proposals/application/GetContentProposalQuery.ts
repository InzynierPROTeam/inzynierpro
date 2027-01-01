import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { toMarkdown } from '@inzpro/rich-content/to-markdown'
import { Array as Arr, Effect, Option } from 'effect'
import { CandidateSourcesService } from '~backend/modules/editorial-work/public.js'
import {
  ContentProposalLookup,
  type ContentProposal,
  type EditorialPreview,
  EditorialQuestions,
} from '~backend/modules/learning-content/public.js'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import * as ProposalSourcePolicy from '../domain/ProposalSourcePolicy.js'

type Input = {
  readonly actorId: UserId
  readonly revisionId: Uuid
}

const textOf = (preview: EditorialPreview) =>
  [
    Option.match(preview.oralBody, { onNone: () => preview.questionText, onSome: toMarkdown }),
    ...preview.answers.map(answer => `- ${answer.text}${answer.correct ? ' ✓' : ''}`),
    toMarkdown(preview.solution),
  ].join('\n\n')

const describeSource = Effect.fnUntraced(function* (source: ContentProposal['sources'][number]) {
  const referenceDocuments = yield* ReferenceDocuments
  const { documentId, editionId, currentEditionId, address, changed } = source
  const document = yield* referenceDocuments.find(documentId)
  const read = yield* referenceDocuments.requireEdition(editionId)
  const current = yield* referenceDocuments.requireEdition(currentEditionId)

  const textAt = (edition: typeof editionId) =>
    referenceDocuments
      .siblingOrderedSections(edition)
      .pipe(Effect.map(sections => ProposalSourcePolicy.unitMarkdown(sections, address)))

  return {
    documentId,
    documentAbbreviation: Option.match(document, {
      onNone: () => '',
      onSome: found => found.abbreviation,
    }),
    address,
    changed,
    editionLabel: read.label,
    currentEditionLabel: current.label,
    change: changed
      ? Option.some({ before: yield* textAt(editionId), after: yield* textAt(currentEditionId) })
      : Option.none(),
  }
})

const describeBasis = Effect.fnUntraced(function* (basis: ContentProposal['basis']) {
  const editorialQuestions = yield* EditorialQuestions

  const outdated = Option.filter(basis, found => found.readRevisionId !== found.currentRevisionId)

  if (Option.isNone(outdated)) {
    return Option.none()
  }

  const { readRevisionId, currentRevisionId } = outdated.value
  const previews = yield* editorialQuestions.previews([readRevisionId, currentRevisionId], [])

  const textAt = (revisionId: Uuid) =>
    Option.match(
      Arr.findFirst(previews, preview => preview.revisionId === revisionId),
      { onNone: () => '', onSome: textOf },
    )

  return Option.some({ before: textAt(readRevisionId), after: textAt(currentRevisionId) })
})

export const execute = Effect.fn('ContentProposals.GetContentProposalQuery.execute')(function* ({
  actorId,
  revisionId,
}: Input) {
  const staffAccess = yield* StaffAccess
  const contentProposalLookup = yield* ContentProposalLookup

  yield* staffAccess.requireContentAccess(actorId)

  const found = yield* contentProposalLookup.find(revisionId)

  if (Option.isNone(found)) {
    return Option.none()
  }

  const proposal = found.value

  return yield* Effect.all({
    candidateIds: (yield* CandidateSourcesService).forDraft(revisionId),
    sources: Effect.forEach(proposal.sources, describeSource),
    basisChange: describeBasis(proposal.basis),
  }).pipe(
    Effect.map(described => Option.some({ ...proposal, ...described })),
    Effect.catchTags({ ReferenceDocumentNotFound: () => Effect.succeedNone }),
  )
})
