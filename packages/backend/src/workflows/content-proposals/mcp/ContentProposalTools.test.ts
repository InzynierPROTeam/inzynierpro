import { describe, expect, it } from '@effect/vitest'
import { staffRole } from '@inzpro/domain/common/role'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { Effect, Layer } from 'effect'
import { McpProtocol, McpServer, McpTest } from 'effect/ai'
import {
  CandidateConversions,
  GuidelinesVersions,
  ProposalWork,
} from '~backend/modules/editorial-work/public.js'
import {
  RegionalLinks,
  ContentProposals,
  KnowledgeCheckDrafts,
  OralQuestionDrafts,
  WrittenQuestionDrafts,
} from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'
import { EditionComparisons, ReferenceDocuments } from '~backend/modules/sources/public.js'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ProposalLimits } from '~backend/runtime/mcp/ProposalLimits.js'
import { refuse, tooManyProposals } from '~backend/runtime/mcp/ToolBoundary.js'

import * as world from '../testing/ProposalWorld.js'
import { ContentProposalToolkit } from './ContentProposalToolkit.js'
import * as ContentProposalTools from './ContentProposalTools.js'

type Provided =
  | CandidateConversions
  | RegionalLinks
  | CurrentStaff
  | ProposalLimits
  | StaffAccess
  | StaffChanges
  | Transaction
  | WrittenQuestionDrafts
  | OralQuestionDrafts
  | KnowledgeCheckDrafts
  | GuidelinesVersions
  | ProposalWork
  | ContentProposals
  | ReferenceDocuments
  | EditionComparisons

const propose = (refused: boolean, explanation: string, limited = false) => {
  const recorder = fix.makeRecorder()

  const services = Layer.mergeAll(
    recorder.staff({ refused }),
    Layer.mock(StaffAccess)({}),
    world.recording(recorder),
    Layer.mock(WrittenQuestionDrafts)({}),
    Layer.mock(OralQuestionDrafts)({}),
    Layer.mock(KnowledgeCheckDrafts)({}),
    Layer.mock(ProposalLimits)({
      take: () => (limited ? refuse(tooManyProposals) : Effect.void),
    }),
  )

  const provided = McpServer.middleware<{ provides: Provided }>()(effect =>
    effect.pipe(
      Effect.provideService(CurrentStaff, {
        userId: fix.actorId,
        role: staffRole,
        permissions: [],
      }),
      Effect.provide(services),
    ),
  )

  const registrations = McpServer.toolkit(ContentProposalToolkit).pipe(
    Layer.provide(provided.layer),
    Layer.provide(ContentProposalTools.layer),
  )

  return McpTest.makeClient(registrations, { protocols: [McpProtocol.v2025_11_25] }).pipe(
    Effect.flatMap(client =>
      client.callTool({
        name: 'propose_oral_question',
        arguments: {
          categoryId: fix.categoryId,
          body: 'Omów.',
          answer: explanation,
          references: [],
          guidelinesVersions: [
            { kind: 'general', version: GuidelinesVersionNumber.make(1) },
            { kind: 'oral_question', version: GuidelinesVersionNumber.make(1) },
          ] as const,
          sources: [],
        },
      }),
    ),
  )
}

describe('ContentProposalTools', () => {
  it.effect('refuses an account without the content edit permission', () =>
    Effect.gen(function* () {
      const answered = yield* propose(true, 'Odpowiedź.')

      expect(answered.content).toMatchObject([{ text: ContentProposalTools.refusals.permission }])
    }),
  )

  it.effect('refuses a proposal beyond the limit', () =>
    Effect.gen(function* () {
      const answered = yield* propose(false, 'Odpowiedź.', true)

      expect(answered.content).toMatchObject([{ text: tooManyProposals }])
    }),
  )

  it.effect('tells the client what Markdown the editor does not support', () =>
    Effect.gen(function* () {
      const answered = yield* propose(false, '![alt](https://example.com/a.png)')

      expect(answered.isError).toBe(true)
    }),
  )
})
