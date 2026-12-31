import { contentEditPermission, type Permission } from '@inzpro/domain/common/permission'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Option } from 'effect'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ProposalLimits } from '~backend/runtime/mcp/ProposalLimits.js'
import { refuse, reportInfrastructureFailure } from '~backend/runtime/mcp/ToolBoundary.js'

import * as AddRegionalLinkCommand from '../application/AddRegionalLinkCommand.js'
import type * as ProposalRecording from '../application/ProposalRecording.js'
import * as ProposeKnowledgeCheckCommand from '../application/ProposeKnowledgeCheckCommand.js'
import * as ProposeOralQuestionCommand from '../application/ProposeOralQuestionCommand.js'
import * as ProposeQuestionFixCommand from '../application/ProposeQuestionFixCommand.js'
import * as ProposeWrittenQuestionCommand from '../application/ProposeWrittenQuestionCommand.js'
import { QuestionFix } from '../application/QuestionFix.js'
import * as ContentProposalMapper from './ContentProposalMapper.js'
import { ContentProposalToolkit, type RegionalLink } from './ContentProposalToolkit.js'

const regionalLink = (link: typeof RegionalLink.Type) => ({
  districtChamberId: link.districtChamberId,
  examSessionId: Option.fromUndefinedOr(link.examSessionId),
  sourceKind: Option.fromUndefinedOr(link.sourceKind),
  recalledSetId: Option.fromUndefinedOr(link.recalledSetId),
})

const missingPermission = (permission: Permission) =>
  `This account does not have the ${permission} permission.`

export const refusals = {
  permission: missingPermission(contentEditPermission),
  guidelines:
    'Provide existing guidelines versions for general and the proposed kind. Call read_guidelines.',
  source: 'A source does not name a unit of a published edition of its document.',
  workItem: 'There is no work item with this id.',
  workItemFit: 'This work item does not take a fix of this question.',
  draftOpen:
    'This question already has an open draft. An editor has to publish or discard it first.',
  image: 'The content refers to an image that is not stored.',
  document: 'There is no reference document with this id.',
  category: 'There is no oral question category with this id.',
  paths: 'A qualification path is not available for this question.',
  question: 'There is no question with this id.',
  basis: 'A knowledge check needs a published oral question that is not withdrawn.',
}

type ProposalFailure = Effect.Error<
  | ReturnType<typeof ProposalLimits.Service.take>
  | ReturnType<typeof ProposeWrittenQuestionCommand.execute>
  | ReturnType<typeof ProposeOralQuestionCommand.execute>
  | ReturnType<typeof ProposeKnowledgeCheckCommand.execute>
  | ReturnType<typeof ProposeQuestionFixCommand.execute>
  | ReturnType<typeof ContentProposalMapper.toWrittenContent>
  | ReturnType<typeof ContentProposalMapper.toOralContent>
  | ReturnType<typeof ContentProposalMapper.toCheckContent>
>

const provenanceOf = ({ guidelinesVersions, sources }: ProposalRecording.Provenance) => ({
  guidelinesVersions,
  sources,
})

const answered = ({ targetId, revisionId, workItemId, flagged }: ProposalRecording.Recorded) => ({
  targetId,
  revisionId,
  workItemId,
  needsCompatibilityCheck: flagged,
})

const refusable = <A, R>(effect: Effect.Effect<A, ProposalFailure, R>) =>
  effect.pipe(
    Effect.catchTags({
      InvalidOralStructure: () => refuse('Invalid or already linked chamber report.'),
      CandidateConversionRefused: () =>
        refuse(
          'Use distinct candidates of the same kind that you claimed or that have already been converted.',
        ),
      PathReviewRequired: () =>
        refuse(
          'Assess eligible paths and pass pathIds and pathReason when recommendations are empty or overridden.',
        ),
      StaffPermissionMissing: ({ permission }) => refuse(missingPermission(permission)),
      GuidelinesVersionUnknown: () => refuse(refusals.guidelines),
      ProposalSourceUnknown: () => refuse(refusals.source),
      ProposalSourceMissing: ({ addresses }) =>
        refuse(
          `Add to sources every unit the question references, as you read it: ${addresses.join(', ')}.`,
        ),
      WorkItemNotFound: () => refuse(refusals.workItem),
      WorkChangeRefused: () => refuse(refusals.workItemFit),
      DraftAlreadyOpen: () => refuse(refusals.draftOpen),
      ContentImageNotFound: () => refuse(refusals.image),
      ReferencedDocumentNotFound: () => refuse(refusals.document),
      QuestionDocumentNotFound: () => refuse(refusals.document),
      OralCategoryNotFound: () => refuse(refusals.category),
      UnavailableQuestionPath: () => refuse(refusals.paths),
      OralQuestionNotFound: () => refuse(refusals.question),
      WrittenQuestionNotFound: () => refuse(refusals.question),
      UnavailableKnowledgeCheckBasis: () => refuse(refusals.basis),
      UnsupportedMarkdown: ({ elements }) =>
        refuse(`The Markdown uses what the editor does not support: ${elements.join(', ')}.`),
      SchemaError: error => refuse(error.message),
      InfrastructureError: reportInfrastructureFailure,
    }),
  )

export const layer = ContentProposalToolkit.toLayer({
  add_regional_link: input =>
    refusable(
      Effect.gen(function* () {
        const { userId } = yield* CurrentStaff
        yield* (yield* ProposalLimits).take(userId)
        yield* AddRegionalLinkCommand.execute({
          actorId: userId,
          link: { ...regionalLink(input), questionId: input.questionId },
        })

        return { questionId: input.questionId }
      }),
    ),
  propose_written_question: input =>
    refusable(
      Effect.gen(function* () {
        const { userId } = yield* CurrentStaff
        const proposalLimits = yield* ProposalLimits
        yield* proposalLimits.take(userId)
        const content = yield* ContentProposalMapper.toWrittenContent(input)

        const recorded = yield* ProposeWrittenQuestionCommand.execute({
          actorId: userId,
          candidateIds: input.candidateIds,
          pathReason: input.pathReason,
          question: { ...content, documentId: input.documentId, pathIds: input.pathIds },
          provenance: provenanceOf(input),
        })

        return answered(recorded)
      }),
    ),
  propose_oral_question: input =>
    refusable(
      Effect.gen(function* () {
        const { userId } = yield* CurrentStaff
        const proposalLimits = yield* ProposalLimits
        yield* proposalLimits.take(userId)
        const content = yield* ContentProposalMapper.toOralContent(input)

        const recorded = yield* ProposeOralQuestionCommand.execute({
          actorId: userId,
          candidateIds: input.candidateIds,
          pathReason: input.pathReason,
          regionalLinks: input.regionalLinks?.map(regionalLink),
          question: {
            ...content,
            categoryId: input.categoryId,
            subcategoryId: input.subcategoryId,
            pathIds: input.pathIds,
          },
          provenance: provenanceOf(input),
        })

        return answered(recorded)
      }),
    ),
  propose_knowledge_check: input =>
    refusable(
      Effect.gen(function* () {
        const { userId } = yield* CurrentStaff
        const proposalLimits = yield* ProposalLimits
        yield* proposalLimits.take(userId)
        const content = yield* ContentProposalMapper.toCheckContent(input)

        const recorded = yield* ProposeKnowledgeCheckCommand.execute({
          actorId: userId,
          questionId: input.questionId,
          readRevisionId: input.readRevisionId,
          content,
          provenance: provenanceOf(input),
        })

        return answered(recorded)
      }),
    ),
  propose_question_fix: input =>
    refusable(
      Effect.gen(function* () {
        const { userId } = yield* CurrentStaff
        const proposalLimits = yield* ProposalLimits
        yield* proposalLimits.take(userId)

        const fix =
          input.kind === writtenQuestionRevision
            ? QuestionFix.Written({
                questionId: WrittenQuestionId.make(input.questionId),
                readRevisionId: QuestionRevisionId.make(input.readRevisionId),
                content: yield* ContentProposalMapper.toWrittenContent({
                  ...input,
                  answers: input.answers ?? [],
                  explanation: input.explanation ?? '',
                }),
              })
            : QuestionFix.Oral({
                questionId: OralQuestionId.make(input.questionId),
                readRevisionId: OralRevisionId.make(input.readRevisionId),
                content: yield* ContentProposalMapper.toOralContent({
                  ...input,
                  answer: input.answer ?? '',
                }),
              })

        const recorded = yield* ProposeQuestionFixCommand.execute({
          actorId: userId,
          fix,
          candidateIds: input.candidateIds,
          pathReason: input.pathReason,
          itemId: Option.fromUndefinedOr(input.workItemId),
          provenance: provenanceOf(input),
        })

        return answered(recorded)
      }),
    ),
})
