import { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ContentProposalRepository } from '../../application/ports/ContentProposalRepository.js'
import type { NewContentProposal } from '../../domain/ContentProposal.js'
import { makeContentProposalStatements } from './ContentProposalStatements.js'

const revisionColumns = ({
  kind,
  revisionId,
}: Pick<NewContentProposal, 'kind' | 'revisionId'>) => ({
  writtenRevisionId:
    kind === writtenQuestionRevision
      ? Option.some(QuestionRevisionId.make(revisionId))
      : Option.none(),
  oralRevisionId:
    kind === oralQuestionRevision ? Option.some(OralRevisionId.make(revisionId)) : Option.none(),
  checkRevisionId:
    kind === knowledgeCheckRevision
      ? Option.some(OralKnowledgeCheckRevisionId.make(revisionId))
      : Option.none(),
})

export const layer = Layer.effect(
  ContentProposalRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeContentProposalStatements(sql)

    return ContentProposalRepository.of({
      add: Effect.fn('LearningContent.SqlContentProposalRepository.add')(function* (proposal) {
        const { id } = yield* statements.addProposal({
          ...revisionColumns(proposal),
          authorId: Option.some(proposal.authorId),
          guidelinesVersions: proposal.guidelinesVersions,
          itemId: proposal.itemId,
          basisRevisionId: Option.map(proposal.basis, basis => basis.readRevisionId),
          currentBasisRevisionId: Option.map(proposal.basis, basis => basis.currentRevisionId),
          flagged: proposal.flagged,
        })

        for (const [index, source] of proposal.sources.entries()) {
          yield* statements.addSource({ ...source, proposalId: id, position: index + 1 })
        }
      }, InfrastructureError.wrap('ContentProposalRepository')),
      awaitsCompatibilityCheck: Effect.fn(
        'LearningContent.SqlContentProposalRepository.awaitsCompatibilityCheck',
      )(function* (revisionId) {
        return (yield* statements.findAwaiting(revisionId)).length > 0
      }, InfrastructureError.wrap('ContentProposalRepository')),
      clearFlag: Effect.fn('LearningContent.SqlContentProposalRepository.clearFlag')(function* (
        revisionId,
        { actorId, at },
      ) {
        const cleared = yield* statements.clearFlag({
          revisionId,
          clearedBy: actorId,
          clearedAt: at,
        })

        return cleared.length > 0
      }, InfrastructureError.wrap('ContentProposalRepository')),
    })
  }),
)
