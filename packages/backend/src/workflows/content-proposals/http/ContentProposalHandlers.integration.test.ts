import { expect } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime } from 'effect'
import { Effect, Layer, Schema, Struct, Option } from 'effect'
import { Digest } from 'effect/crypto'
import { importedCandidates } from '~backend/modules/editorial-work/testing/CandidateStatements.js'
import * as Editors from '~backend/modules/learning-content/testing/Editors.js'
import { citingQuestions } from '~backend/modules/learning-content/testing/PublishedQuestions.js'
import { section } from '~backend/modules/sources/testing/SourceSamples.js'
import * as SourceWorld from '~backend/modules/sources/testing/SourceWorld.js'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import { catalogueTestTime } from '~backend/testing/Clock.js'
import { connectMcpClient, mcpSession } from '~backend/testing/McpClients.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

import { Proposal } from '../mcp/ContentProposalToolkit.js'
import { refusals } from '../mcp/ContentProposalTools.js'
import { reviewHistoryStatements } from '../testing/ReviewHistoryStatements.js'

const requiredPermission: unknown = expect.stringContaining(workItemsHandlePermission)

const runtime = Layer.merge(Editors.editingRuntime, Digest.layerWebCrypto)

const Answered = Schema.Struct({ structuredContent: Proposal })

const versionsFor = (kind: 'written_question' | 'oral_question' | 'knowledge_check') =>
  [
    { kind: 'general', version: GuidelinesVersionNumber.make(1) },
    { kind, version: GuidelinesVersionNumber.make(1) },
  ] as const

const guidelinesVersions = versionsFor('written_question')

const connect = Effect.fnUntraced(function* (editor: Effect.Success<typeof Editors.editor>) {
  const { accessToken } = yield* connectMcpClient(editor)
  const session = yield* mcpSession(editor.baseUrl, accessToken)

  return { editor, session }
})

const connected = Effect.flatMap(Editors.editor, connect)

const triagingEditor = staffVisitor({
  ...Editors.editorialAccess,
  permissions: [...Editors.editorialAccess.permissions, workItemsHandlePermission],
})

const citedSource = Effect.gen(function* () {
  const { pathId } = yield* Editors.pathWithDocument
  const unit = yield* Editors.citedUnit(pathId)

  return { ...unit, pathId }
})

type ReadUnit = Pick<Effect.Success<typeof citedSource>, 'documentId' | 'editionId'>

const writtenArguments = ({ documentId, editionId }: ReadUnit) => ({
  documentId,
  body: 'Ile wynosi termin?',
  answers: [
    { text: '7 dni', isCorrect: true },
    { text: '14 dni', isCorrect: false },
    { text: '30 dni', isCorrect: false },
  ],
  explanation: 'Zgodnie z **art. 1**.',
  references: [
    { documentId, address: Editors.citedAddress, kind: 'direct_basis', isCritical: true },
  ],
  guidelinesVersions,
  sources: [{ documentId, editionId, address: Editors.citedAddress }],
})

const amend = Effect.fnUntraced(function* ({ documentId }: Effect.Success<typeof citedSource>) {
  const editionId = yield* SourceWorld.storedEdition(documentId, {
    availability: 'full_content',
    label: 'Nowe brzmienie',
  })

  yield* SourceWorld.storedSections(editionId, [
    section(Editors.citedAddress, { title: 'Nowy termin' }),
    section(Editors.citedSubunitAddress, { parent: Editors.citedAddress }),
    section('art:2'),
  ])
  yield* SourceFixtures.publishEdition(editionId)
  yield* SourceFixtures.makeCurrentEdition(documentId, editionId)

  return editionId
})

integration('content proposals of AI clients', shared => {
  shared.layer(runtime)(it => {
    it.effect('keeps check and oral fields separate and cancels only the removed check', () =>
      Effect.gen(function* () {
        const { oral } = yield* citingQuestions
        const { session, editor } = yield* connected
        const { questionId } = oral

        const check = yield* editor.client.KnowledgeCheckDrafts.CreateKnowledgeCheck({
          params: { questionId },
          payload: {
            format: 'true_false',
            prompt: 'Stwierdzenie.',
            correctAnswer: true,
            explanation: paragraphs('Wyjaśnienie'),
          },
        })

        const input = {
          questionId,
          placement: 'end',
          reason: 'recognition',
          description: 'Shape',
          kind: 'illustration',
          prompt: 'Draw the shape.',
        }

        const answer = yield* session.callTool('request_image', { ...input, field: 'answer' })
        expect(answer.result).toMatchObject({ structuredContent: { status: 'proposed' } })
        const proposal = { ...input, field: 'knowledge_check', checkId: check.checkId }
        const created = yield* session.callTool('request_image', proposal)
        expect(created.result).toMatchObject({ structuredContent: { status: 'proposed' } })
        yield* editor.client.KnowledgeCheckDrafts.DiscardKnowledgeCheckDraft({
          params: { questionId, checkId: check.checkId, revisionId: check.revisionId },
          query: { version: check.version },
        })
        const list = editor.client.ContentProposals
        expect(
          (yield* list.ListImageRequests({ params: { status: 'cancelled' } })).map(
            row => row.proposal,
          ),
        ).toContainEqual(proposal)
        expect(
          (yield* list.ListImageRequests({ params: { status: 'proposed' } })).map(
            row => row.proposal,
          ),
        ).toContainEqual({ ...input, field: 'answer' })
      }),
    )
    it.effect('requires a valid PDF page and refuses an already illustrated field', () =>
      Effect.gen(function* () {
        const { session } = yield* connected
        const { written } = yield* citingQuestions

        const input = {
          questionId: written.questionId,
          field: 'explanation',
          placement: 'end',
          reason: 'dimensions',
          description: 'Dimensions',
          kind: 'act_figure',
          editionId: '21000000-0000-7000-8000-000000000002',
          page: 1,
        }

        expect(
          (yield* session.callTool('request_image', { ...input, page: 9999 })).result,
        ).toMatchObject({ isError: true })
        expect(
          (yield* session.callTool('request_image', {
            ...input,
            questionId: '30000000-0000-7000-8000-000000000009',
          })).result,
        ).toMatchObject({ isError: true })
        const created = yield* session.callTool('request_image', input)
        expect(created.result).toMatchObject({ structuredContent: { status: 'proposed' } })

        const {
          structuredContent: { id },
        } = yield* Schema.decodeUnknownEffect(
          Schema.Struct({ structuredContent: Schema.Struct({ id: Uuid }) }),
        )(created.result)

        const other = yield* connected
        const review = { id, status: 'rejected', reason: 'No matching figure.' }
        expect(
          (yield* other.session.callTool('review_image_request', review)).result,
        ).toMatchObject({
          structuredContent: { status: 'rejected', decisionReason: review.reason },
        })
        expect(
          (yield* other.session.callTool('review_image_request', review)).result,
        ).toMatchObject({ isError: true })
      }),
    )
    it.effect('cancels a confirmed request when the question is withdrawn', () =>
      Effect.gen(function* () {
        const { written } = yield* citingQuestions
        const { session, editor } = yield* connected
        const other = yield* Editors.editor

        const request = yield* session.callTool('request_image', {
          questionId: written.questionId,
          field: 'explanation',
          placement: 'end',
          kind: 'illustration',
          reason: 'sequence',
          description: 'Sequence',
          prompt: 'Draw the sequence.',
        })

        const {
          structuredContent: { id },
        } = yield* Schema.decodeUnknownEffect(
          Schema.Struct({ structuredContent: Schema.Struct({ id: Uuid }) }),
        )(request.result)

        yield* other.client.ContentProposals.DecideImageRequest({
          payload: { id, status: 'confirmed', reason: 'Clearer.' },
        })
        yield* editor.client.WrittenQuestionEditing.WithdrawWrittenRevision({
          params: { questionId: written.questionId, revisionId: written.revisionId },
          payload: { reason: 'Outdated' },
        })
        expect(
          yield* editor.client.ContentProposals.ListImageRequests({
            params: { status: 'cancelled' },
          }),
        ).toContainEqual(expect.objectContaining({ id }))
      }),
    )
    it.effect('keeps requests while the question and its field stay in place', () =>
      Effect.gen(function* () {
        const { written, oral, editionId } = yield* citingQuestions
        const { session, editor } = yield* connected
        const { questionId } = written

        const checkParams = { questionId: oral.questionId }

        const check = yield* editor.client.KnowledgeCheckDrafts.CreateKnowledgeCheck({
          params: checkParams,
          payload: {
            format: 'true_false',
            prompt: 'Stwierdzenie.',
            correctAnswer: true,
            explanation: paragraphs('Wyjaśnienie'),
          },
        })

        const published = { ...checkParams, checkId: check.checkId }

        yield* editor.client.KnowledgeCheckDrafts.PublishKnowledgeCheckDraft({
          params: { ...published, revisionId: check.revisionId },
          payload: { version: check.version, oralRevisionId: oral.revisionId },
        })

        const input = {
          placement: 'end',
          reason: 'recognition',
          description: 'Shape',
          kind: 'illustration',
          prompt: 'Draw the shape.',
        }

        for (const target of [
          { questionId, field: 'explanation' },
          { ...checkParams, field: 'answer' },
          { ...published, field: 'knowledge_check' },
        ]) {
          const answered = yield* session.callTool('request_image', { ...input, ...target })
          expect(answered.result).toMatchObject({ structuredContent: { status: 'proposed' } })
        }

        const proposed = editor.client.ContentProposals.ListImageRequests({
          params: { status: 'proposed' },
        }).pipe(
          Effect.map(rows =>
            rows
              .filter(row =>
                new Set<string>([questionId, oral.questionId]).has(row.proposal.questionId),
              )
              .map(row => row.proposal.field)
              .toSorted(),
          ),
        )

        const requested = ['answer', 'explanation', 'knowledge_check']

        const writtenCopy = yield* editor.client.WrittenDrafts.OpenWrittenDraft({
          params: { questionId },
          query: {},
        })

        yield* editor.client.WrittenDrafts.DiscardWrittenDraft({
          params: { questionId, revisionId: writtenCopy.revisionId },
          query: { version: writtenCopy.version },
        })

        const oralCopy = yield* editor.client.OralDrafts.OpenOralDraft({
          params: checkParams,
          query: {},
        })

        yield* editor.client.OralDrafts.DiscardOralDraft({
          params: { ...checkParams, revisionId: oralCopy.revisionId },
          query: { version: oralCopy.version },
        })

        const checkCopy = yield* editor.client.KnowledgeCheckDrafts.OpenKnowledgeCheckDraft({
          params: published,
        })

        yield* editor.client.KnowledgeCheckDrafts.DiscardKnowledgeCheckDraft({
          params: { ...published, revisionId: checkCopy.revisionId },
          query: { version: checkCopy.version },
        })

        expect(yield* proposed).toEqual(requested)

        const replacement = yield* editor.client.WrittenDrafts.OpenWrittenDraft({
          params: { questionId },
          query: {},
        })

        const params = { questionId, revisionId: replacement.revisionId }

        yield* editor.client.WrittenQuestionEditing.VerifyWrittenDraft({
          params,
          payload: {
            version: replacement.version,
            verification: {
              kind: 'sources',
              references: [
                {
                  position: QuestionReferencePosition.make(1),
                  editionId,
                  reasoning: 'Wynika z przepisu.',
                },
              ],
            },
          },
        })
        yield* editor.client.WrittenDrafts.PublishWrittenDraft({
          params,
          payload: { version: replacement.version, changeKind: 'cosmetic' },
        })
        yield* editor.client.WrittenQuestionEditing.WithdrawWrittenRevision({
          params: { questionId, revisionId: written.revisionId },
          payload: { reason: 'Replaced' },
        })

        expect(yield* proposed).toEqual(requested)
      }),
    )
    it.effect(
      'exposes private candidate references to editors without accepting them in publishable content',
      () =>
        Effect.gen(function* () {
          const { session, editor } = yield* connected
          const id = Uuid.make('83000000-0000-7000-8000-000000000001')
          const assetId = '85000000-0000-7000-8000-000000000001'
          const detail = yield* editor.client.Candidates.GetCandidate({ params: { id } })
          expect(detail?.images[0]?.assetId).toBe(assetId)
          expect(detail?.images[0]?.url).toBeTruthy()
          const read = yield* session.callTool('read_candidate', { id })
          expect(JSON.stringify(read.result)).toContain(assetId)
          const source = yield* citedSource

          const proposal = yield* session.callTool('propose_written_question', {
            ...writtenArguments(source),
            explanation: `![Schody](asset:${assetId})`,
          })

          expect(JSON.stringify(proposal.result)).toContain(refusals.image)
        }),
    )
    it.effect('allows one justified request per field and an independent review', () =>
      Effect.gen(function* () {
        const source = yield* citedSource
        const { session, editor } = yield* connected

        const proposed = yield* session.callTool(
          'propose_written_question',
          writtenArguments(source),
        )

        const { structuredContent: proposal } = yield* Schema.decodeUnknownEffect(Answered)(
          proposed.result,
        )

        const input = {
          questionId: proposal.targetId,
          field: 'explanation',
          placement: 1,
          kind: 'illustration',
          reason: 'sequence',
          description: 'Steps',
          prompt: 'Draw steps',
        }

        for (const invalid of [
          { prompt: '' },
          { placement: 2 },
          { kind: 'act_figure' },
          { field: 'answer' },
          { kind: 'photo' },
          { reason: 'decoration' },
        ]) {
          const bad = yield* session.callTool('request_image', { ...input, ...invalid })
          expect(JSON.stringify(bad)).not.toContain('structuredContent')
        }

        const result = yield* session.callTool('request_image', input)
        expect(result.result).toMatchObject({
          structuredContent: { status: 'proposed', proposal: input },
        })

        const {
          structuredContent: { id },
        } = yield* Schema.decodeUnknownEffect(
          Schema.Struct({ structuredContent: Schema.Struct({ id: Uuid }) }),
        )(result.result)

        expect((yield* session.callTool('request_image', input)).result).toMatchObject({
          isError: true,
        })
        const ownQueue = yield* session.callTool('next_drafts', { state: 'awaiting_verification' })
        expect(JSON.stringify(ownQueue.result)).not.toContain(id)
        const review = { id, status: 'confirmed', reason: 'The sequence matters.' } as const
        expect((yield* session.callTool('review_image_request', review)).result).toMatchObject({
          isError: true,
        })
        const other = yield* connected
        const pending: unknown = expect.arrayContaining([expect.objectContaining({ id })])
        expect(
          (yield* other.session.callTool('next_drafts', { state: 'awaiting_verification' })).result,
        ).toMatchObject({
          structuredContent: {
            imageRequests: pending,
          },
        })
        expect(
          (yield* other.session.callTool('review_image_request', review)).result,
        ).toMatchObject({ structuredContent: { id, status: 'confirmed' } })
        expect(
          yield* editor.client.ContentProposals.ListImageRequests({
            params: { status: 'confirmed' },
          }),
        ).toContainEqual(expect.objectContaining({ id }))
        yield* editor.client.ContentProposals.DecideImageRequest({
          payload: { id, status: 'cancelled', reason: 'Removed' },
        })
        expect(
          yield* editor.client.ContentProposals.ListImageRequests({
            params: { status: 'cancelled' },
          }),
        ).toContainEqual(expect.objectContaining({ id }))
      }),
    )
    it.effect(
      'returns compatible checks with a claimed oral draft and verifies both answer layers together',
      () =>
        Effect.gen(function* () {
          const { oral, pathId } = yield* citingQuestions
          const { editor, session } = yield* connected
          const { client } = editor
          const { questionId } = oral

          const check = yield* client.KnowledgeCheckDrafts.CreateKnowledgeCheck({
            params: { questionId },
            payload: {
              format: 'true_false',
              prompt: 'Wymaga zgody.',
              correctAnswer: true,
              explanation: paragraphs('Tak.'),
            },
          })

          yield* client.KnowledgeCheckDrafts.PublishKnowledgeCheckDraft({
            params: { questionId, checkId: check.checkId, revisionId: check.revisionId },
            payload: { version: check.version, oralRevisionId: oral.revisionId },
          })

          const opened = yield* client.OralDrafts.OpenOralDraft({
            params: { questionId },
            query: {},
          })

          const params = { questionId, revisionId: opened.revisionId }

          const content = {
            ...Editors.oralContent('Jak postąpić?'),
            expansion: paragraphs('Szczegóły.'),
            classification: {
              difficulty: 2,
              importance: [{ pathId, importance: 'standard' }],
              drawing: false,
              calculation: true,
              experience: false,
            },
          } as const

          const saved = yield* client.OralQuestionEditing.SaveOralDraft({
            params,
            payload: { version: opened.version, ...content },
          })

          const scope = {
            kind: 'oral',
            path: pathId,
            importance: 'standard',
            priority: 'importance',
            difficulty: 2,
            requiresCalculation: true,
            requiresDrawing: false,
            requiresExperience: false,
            hasAnswer: true,
          } as const

          expect(
            (yield* client.ContentProposals.GetEditorialQueues({ payload: scope })).verification,
          ).toBeGreaterThan(0)

          const excluded = yield* session.callTool('next_drafts', {
            ...scope,
            state: 'awaiting_verification',
            revisionId: opened.revisionId,
            requiresExperience: true,
          })

          expect(excluded.result).toMatchObject({ structuredContent: { drafts: [] } })

          const claims = yield* session.callTool('next_drafts', {
            ...scope,
            state: 'awaiting_verification',
            revisionId: opened.revisionId,
          })

          expect(JSON.stringify(claims.result)).toContain('Wymaga zgody.')

          const target = {
            ...params,
            kind: 'oral_question',
            version: saved.version,
            guidelinesVersions: [
              { kind: 'general', version: 1 },
              { kind: 'verification', version: 1 },
            ],
            originalWording: true,
            reasoning: 'Doświadczenie zawodowe.',
          }

          const missing = yield* session.callTool('verify_draft', target)
          expect(missing.result).toMatchObject({ isError: true })

          const verified = yield* session.callTool('verify_draft', {
            ...target,
            checkRevisionIds: [check.revisionId],
          })

          expect(verified.result).toMatchObject({
            structuredContent: { revisionId: opened.revisionId },
          })
          yield* client.OralQuestionEditing.SaveOralDraft({
            params,
            payload: { version: saved.version, ...content, expansion: paragraphs('Zmiana.') },
          })
          expect(yield* client.OralCatalogue.GetOralRevision({ params })).toMatchObject({
            review: null,
            verification: null,
          })
        }),
    )
    it.effect('checks the cited unit with its subunits before recording a quote', () =>
      Effect.gen(function* () {
        const { editor, session } = yield* connected
        const { documentId, pathId } = yield* Editors.pathWithDocument

        const editionId = yield* SourceWorld.storedEdition(documentId, {
          availability: 'full_content',
        })

        yield* SourceWorld.storedSections(editionId, [
          section(Editors.citedAddress),
          {
            ...section(Editors.citedSubunitAddress, { parent: Editors.citedAddress }),
            content: Option.some(paragraphs('Termin „A” – siedem dni.')),
          },
        ])
        yield* SourceFixtures.publishEdition(editionId)
        yield* SourceFixtures.makeCurrentEdition(documentId, editionId)

        const proposed = yield* session.callTool('propose_written_question', {
          ...writtenArguments({ documentId, editionId }),
          pathIds: [pathId],
          classification: { difficulty: 1, importance: [{ pathId, importance: 'core' }] },
        })

        const { structuredContent: proposal } = yield* Schema.decodeUnknownEffect(Answered)(
          proposed.result,
        )

        const params = {
          revisionId: QuestionRevisionId.make(proposal.revisionId),
          questionId: WrittenQuestionId.make(proposal.targetId),
        }

        const reads = [
          { kind: 'general', version: 1 },
          { kind: 'verification', version: 1 },
        ]

        const target = {
          ...params,
          kind: 'written_question',
          version: 1,
          guidelinesVersions: reads,
          originalWording: true,
        }

        const quote = {
          position: 1,
          editionId,
          address: Editors.citedAddress,
          quote: '"A" - siedem dni',
        }

        for (const quotes of [
          [],
          [{ ...quote, address: 'art:2' }],
          [{ ...quote, quote: 'osiem dni' }],
          [{ ...quote, quote: 'dni' }],
          [{ ...quote, editionId: documentId }],
        ]) {
          const refused = yield* session.callTool('verify_draft', { ...target, quotes })
          expect(JSON.stringify(refused.result)).toContain('Reference 1')
        }

        const accepted = yield* session.callTool('verify_draft', { ...target, quotes: [quote] })
        expect(accepted.result).toMatchObject({
          structuredContent: { revisionId: params.revisionId },
        })
        const revision = yield* editor.client.WrittenCatalogue.GetWrittenRevision({ params })
        expect(revision.verification).not.toBeNull()
        expect(revision.review?.clientId).toBeTruthy()
        expect(revision.review).toMatchObject({
          origin: 'mcp',

          quotes: [quote],
          guidelinesVersions: reads,
        })
      }),
    )
    it.effect('counts only questions that were published as published', () =>
      Effect.gen(function* () {
        const { client } = yield* Editors.editor
        const { pathId, documentId } = yield* Editors.pathWithDocument

        const create = (body: string) =>
          client.WrittenDrafts.CreateWrittenQuestion({
            payload: {
              documentId,
              classification: Editors.classificationFor(pathId),
              ...Editors.writtenContent(body),
            },
          })

        const published = yield* create('Opublikowane')
        yield* create('Tylko szkic')
        const { version } = published

        yield* client.WrittenQuestionEditing.VerifyWrittenDraft({
          params: published,
          payload: { version, verification: Editors.expertCheck },
        })
        yield* client.WrittenDrafts.PublishWrittenDraft({
          params: published,
          payload: { version, changeKind: null },
        })

        expect(
          yield* client.ContentProposals.GetEditorialQueues({ payload: { documentId } }),
        ).toMatchObject({ published: 1 })
      }),
    )

    it.effect('removes a blocked candidate from subsequent editing batches', () =>
      Effect.gen(function* () {
        const { editor, session } = yield* connected

        const saved = yield* editor.client.Candidates.AddCandidate({
          payload: { kind: 'oral', question: 'Synthetic blocker?' },
        })

        const scope = { batchId: saved.batchId, kind: 'oral', hasAnswer: false, priority: 'oldest' }
        expect((yield* session.callTool('next_candidates', scope)).result).toMatchObject({
          structuredContent: { candidates: [{ id: saved.id }] },
        })
        const note = 'Missing source date'
        expect(
          (yield* session.callTool('resolve_candidate', {
            id: saved.id,
            decision: { status: 'needs_review', note },
          })).result,
        ).toMatchObject({ structuredContent: { status: 'needs_review' } })
        expect((yield* session.callTool('next_candidates', scope)).result).toMatchObject({
          structuredContent: { candidates: [] },
        })

        const history = yield* editor.client.Candidates.ListCandidateHistory({
          params: { id: saved.id },
          query: {},
        })

        expect(history.data).toContainEqual(
          expect.objectContaining({ status: 'needs_review', note }),
        )
      }),
    )

    it.effect('refuses expert judgement alone for a written question', () =>
      Effect.gen(function* () {
        const source = yield* citedSource
        const { session } = yield* connected

        const proposed = yield* session.callTool('propose_written_question', {
          ...writtenArguments(source),
          references: [],
          pathIds: [source.pathId],
          classification: {
            difficulty: 1,
            importance: [{ pathId: source.pathId, importance: 'core' }],
          },
        })

        const { structuredContent: proposal } = yield* Schema.decodeUnknownEffect(Answered)(
          proposed.result,
        )

        const verified = yield* session.callTool('verify_draft', {
          kind: 'written_question',
          questionId: proposal.targetId,
          revisionId: proposal.revisionId,
          version: 1,
          guidelinesVersions: [
            { kind: 'general', version: 1 },
            { kind: 'verification', version: 1 },
          ],
          originalWording: true,
          reasoning: 'Znana praktyka.',
        })

        expect(verified.result).toMatchObject({ isError: true })
        expect(JSON.stringify(verified.result)).toContain('Expert reasoning')
      }),
    )
    it.effect('shows why a routed draft is held and lets an admin release it', () =>
      Effect.gen(function* () {
        const source = yield* citedSource
        const { editor, session } = yield* connected

        const proposed = yield* session.callTool('propose_written_question', {
          ...writtenArguments(source),
          pathIds: [source.pathId],
          classification: {
            difficulty: 1,
            importance: [{ pathId: source.pathId, importance: 'core' }],
          },
        })

        const { structuredContent: proposal } = yield* Schema.decodeUnknownEffect(Answered)(
          proposed.result,
        )

        const params = {
          revisionId: QuestionRevisionId.make(proposal.revisionId),
          questionId: WrittenQuestionId.make(proposal.targetId),
        }

        const { version } = yield* editor.client.WrittenCatalogue.GetWrittenRevision({ params })
        const claim = { state: 'awaiting_verification', revisionId: params.revisionId, limit: 20 }

        yield* session.callTool('next_drafts', claim)
        yield* session.callTool('route_draft', {
          ...params,
          kind: 'written_question',
          version,
          state: 'awaiting_verification',
          action: 'needs_review',
          reason: 'Missing source.',
        })

        const verification = {
          kind: 'sources',
          references: [
            {
              position: QuestionReferencePosition.make(1),
              editionId: source.editionId,
              reasoning: 'Termin wynika wprost z przepisu.',
            },
          ],
        } as const

        const verify = editor.client.WrittenQuestionEditing.VerifyWrittenDraft({
          params,
          payload: { version, verification },
        })

        expect(yield* editor.client.WrittenCatalogue.GetWrittenRevision({ params })).toMatchObject({
          blocker: 'Missing source.',
        })
        expect((yield* Effect.flip(verify))._tag).toBe('WrittenDraftNeedsReview')

        yield* editor.client.WrittenQuestionEditing.ReleaseWrittenDraft({
          params,
          payload: { version, reason: 'Source located.' },
        })

        expect(yield* editor.client.WrittenCatalogue.GetWrittenRevision({ params })).toMatchObject({
          blocker: null,
        })

        yield* verify

        const statements = yield* reviewHistoryStatements
        const { reviewHistory } = yield* statements.findWrittenReviewHistory(params.revisionId)

        expect(reviewHistory).toMatchObject([
          { action: 'needs_review', reason: 'Missing source.' },
          { action: 'release', reason: 'Source located.' },
        ])
      }),
    )

    it.effect('returns failed work to corrections and clears the decision on edit', () =>
      Effect.gen(function* () {
        const source = yield* citedSource
        const { editor, session } = yield* connected

        const proposed = yield* session.callTool(
          'propose_written_question',
          writtenArguments(source),
        )

        const { structuredContent: proposal } = yield* Schema.decodeUnknownEffect(Answered)(
          proposed.result,
        )

        const revisionId = QuestionRevisionId.make(proposal.revisionId)
        const questionId = WrittenQuestionId.make(proposal.targetId)
        const params = { revisionId, questionId }
        const revision = yield* editor.client.WrittenCatalogue.GetWrittenRevision({ params })

        const failure = yield* session.callTool('fail_verification', {
          ...params,
          kind: 'written_question',
          version: revision.version,
          reasons: ['Błędny termin.'],
          guidelinesVersions: [
            { kind: 'general', version: 1 },
            { kind: 'verification', version: 1 },
          ],
        })

        expect(failure.result).toMatchObject({ structuredContent: { revisionId } })
        const failed = yield* editor.client.WrittenCatalogue.GetWrittenRevision({ params })
        expect(failed.review).toMatchObject({ origin: 'mcp', reasons: ['Błędny termin.'] })
        expect(failed.verification).toBeNull()

        const excluded = yield* session.callTool('next_drafts', {
          state: 'verification_failed',
          revisionId,
          kind: 'oral',
        })

        expect(excluded.result).toMatchObject({ structuredContent: { drafts: [] } })

        const payload = {
          kind: 'written',
          documentId: source.documentId,
          hasAnswer: true,
          popularity: 'unobserved',
        } as const

        const progress = yield* editor.client.ContentProposals.GetEditorialQueues({ payload })
        expect(progress.corrections).toBeGreaterThan(0)
        expect(
          (yield* editor.client.ContentProposals.GetEditorialQueues({
            payload: { ...payload, hasAnswer: false },
          })).corrections,
        ).toBe(0)
        const other = yield* connected

        const claim = {
          state: 'verification_failed',
          priority: 'popularity',
          revisionId,
          kind: 'written',
          documentId: source.documentId,
          hasAnswer: true,
          popularity: 'unobserved',
        }

        const race = yield* Effect.all(
          [session.callTool('next_drafts', claim), other.session.callTool('next_drafts', claim)],
          { concurrency: 'unbounded' },
        )

        expect(
          race.filter(response => JSON.stringify(response.result).includes(revisionId)),
        ).toHaveLength(1)
        expect(
          (yield* editor.client.ContentProposals.GetEditorialQueues({ payload })).corrections,
        ).toBe(progress.corrections - 1)
        const businessClock = yield* BusinessClock
        yield* businessClock.set(DateTime.add(catalogueTestTime, { hours: 2 }))
        const resumed = yield* connected

        const corrections = yield* resumed.session.callTool('next_drafts', {
          state: 'verification_failed',
          revisionId,
          limit: 20,
        })

        expect(JSON.stringify(corrections.result)).toContain(revisionId)

        const route = {
          ...params,
          kind: 'written_question',
          version: revision.version,
          state: 'verification_failed',
          action: 'needs_review',
          reason: 'Missing source.',
        }

        expect((yield* other.session.callTool('route_draft', route)).result).toMatchObject({
          isError: true,
        })
        expect((yield* resumed.session.callTool('route_draft', route)).result).toMatchObject({
          structuredContent: { revisionId },
        })
        expect((yield* resumed.session.callTool('next_drafts', claim)).result).toMatchObject({
          structuredContent: { drafts: [] },
        })
        expect(
          (yield* resumed.session.callTool('route_draft', {
            ...route,
            action: 'release',
            reason: 'Source located.',
          })).result,
        ).toMatchObject({ structuredContent: { revisionId } })
        expect(
          JSON.stringify((yield* resumed.session.callTool('next_drafts', claim)).result),
        ).toContain('Błędny termin.')

        const correction = {
          ...writtenArguments(source),
          ...params,
          kind: 'written_question',
          version: revision.version,
          body: 'Poprawione pytanie',
        }

        const denied = yield* other.session.callTool('correct_draft', correction)
        expect(denied.result).toMatchObject({ isError: true })
        const corrected = yield* resumed.session.callTool('correct_draft', correction)
        expect(corrected.result).toMatchObject({ structuredContent: { revisionId, version: 2 } })
        const statements = yield* reviewHistoryStatements
        const { reviewHistory } = yield* statements.findWrittenReviewHistory(revisionId)

        expect(reviewHistory).toMatchObject([
          { action: 'needs_review', reason: 'Missing source.' },
          { action: 'release', reason: 'Source located.' },
          {
            version: 1,
            failedReview: { reasons: ['Błędny termin.'] },
            guidelinesVersions: correction.guidelinesVersions,
          },
        ])
        expect(
          (yield* resumed.editor.client.WrittenCatalogue.GetWrittenRevision({ params })).review,
        ).toBeNull()
      }),
    )

    it.effect(
      'requires assessment without recommendations and links merged claims in both directions',
      () =>
        Effect.gen(function* () {
          const source = yield* citedSource
          const { editor, session } = yield* connected

          const submitted = yield* session.callTool('submit_candidates', {
            label: 'Merge',
            candidates: [
              { kind: 'written', question: 'Termin?' },
              { kind: 'written', question: 'Jaki termin?' },
            ],
          })

          const {
            structuredContent: { batchId },
          } = yield* Schema.decodeUnknownEffect(
            Schema.Struct({ structuredContent: Schema.Struct({ batchId: Uuid }) }),
          )(submitted.result)

          const claimed = yield* session.callTool('next_candidates', { batchId })

          const {
            structuredContent: { candidates },
          } = yield* Schema.decodeUnknownEffect(
            Schema.Struct({
              structuredContent: Schema.Struct({
                candidates: Schema.NonEmptyArray(Schema.Struct({ id: Uuid })),
              }),
            }),
          )(claimed.result)

          const candidateIds = candidates.map(row => row.id)
          expect(candidateIds).toHaveLength(2)
          const input = { ...writtenArguments(source), candidateIds }
          expect((yield* session.callTool('propose_written_question', input)).result).toMatchObject(
            { isError: true },
          )

          const saved = yield* session.callTool('propose_written_question', {
            ...input,
            pathIds: [source.pathId],
            pathReason: 'Reviewed scope',
          })

          const {
            structuredContent: { revisionId },
          } = yield* Schema.decodeUnknownEffect(Answered)(saved.result)

          expect(
            yield* editor.client.ContentProposals.GetContentProposal({ params: { revisionId } }),
          ).toMatchObject({ candidateIds })
          expect(
            (yield* session.callTool('read_candidate', { id: candidates[0].id })).result,
          ).toMatchObject({
            structuredContent: {
              status: 'converted',
              links: [{ targetId: revisionId, targetType: 'draft' }],
            },
          })
        }),
    )

    it.effect('finds imported candidates by what their export ids were mapped to', () =>
      Effect.gen(function* () {
        const imports = yield* importedCandidates
        const { session } = yield* connected

        const [exportedDocument, exportedCategory, exportedSubcategory] = [
          '0190a000-0000-7000-8000-0000000000d1',
          '0190a000-0000-7000-8000-0000000000c1',
          '0190a000-0000-7000-8000-0000000000c2',
        ]

        const [documentId, categoryId, subcategoryId] = [
          '0190a000-0000-7000-8000-0000000000d2',
          '0190a000-0000-7000-8000-0000000000c3',
          '0190a000-0000-7000-8000-0000000000c4',
        ]

        const catalogue = { documentMappings: { [exportedDocument!]: documentId } }
        const first = yield* imports.batch(catalogue)
        const later = yield* imports.batch(catalogue)

        yield* imports.approval({
          sourceId: first.id,
          mappings: {
            categories: { [exportedCategory!]: categoryId },
            subcategories: { [exportedSubcategory!]: subcategoryId },
          },
        })

        const written = yield* imports.candidate({
          batchId: first.id,
          kind: 'written',
          metadata: { classification: { documentId: exportedDocument } },
        })

        const oral = yield* imports.candidate({
          batchId: later.id,
          kind: 'oral',
          metadata: {
            classification: {
              categoryId: exportedCategory,
              subcategoryId: exportedSubcategory,
            },
          },
        })

        const claimedBy = Effect.fnUntraced(function* (filter: Record<string, string>) {
          const claimed = yield* session.callTool('next_candidates', filter)

          const {
            structuredContent: { candidates },
          } = yield* Schema.decodeUnknownEffect(
            Schema.Struct({
              structuredContent: Schema.Struct({
                candidates: Schema.Array(Schema.Struct({ id: Uuid })),
              }),
            }),
          )(claimed.result)

          return candidates.map(candidate => candidate.id)
        })

        expect(yield* claimedBy({ documentId })).toEqual([written.id])
        expect(yield* claimedBy({ categoryId, subcategoryId })).toEqual([oral.id])
      }),
    )

    it.effect('returns candidates of a discarded draft to the queue unless something stays', () =>
      Effect.gen(function* () {
        const { written, documentId, editionId } = yield* citingQuestions
        const source = yield* citedSource
        const { session, editor } = yield* connected

        const submitted = yield* session.callTool('submit_candidates', {
          label: 'Discards',
          candidates: [
            { kind: 'written', question: 'Termin?' },
            { kind: 'written', question: 'Jaki termin?' },
            { kind: 'written', question: 'W jakim terminie?' },
          ],
        })

        const {
          structuredContent: { batchId },
        } = yield* Schema.decodeUnknownEffect(
          Schema.Struct({ structuredContent: Schema.Struct({ batchId: Uuid }) }),
        )(submitted.result)

        const claimed = yield* session.callTool('next_candidates', { batchId })
        const receipt = Schema.Struct({ id: Uuid })

        const {
          structuredContent: {
            candidates: [single, shared, duplicate],
          },
        } = yield* Schema.decodeUnknownEffect(
          Schema.Struct({
            structuredContent: Schema.Struct({
              candidates: Schema.Tuple([receipt, receipt, receipt]),
            }),
          }),
        )(claimed.result)

        const drafted = yield* Schema.decodeUnknownEffect(Answered)(
          (yield* session.callTool('propose_question_fix', {
            ...writtenArguments({ documentId, editionId }),
            kind: 'written_question',
            questionId: written.questionId,
            readRevisionId: written.revisionId,
            candidateIds: [single.id, shared.id],
          })).result,
        )

        const added = yield* Schema.decodeUnknownEffect(Answered)(
          (yield* session.callTool('propose_written_question', {
            ...writtenArguments(source),
            candidateIds: [shared.id],
            pathIds: [source.pathId],
            pathReason: 'Reviewed scope',
          })).result,
        )

        yield* session.callTool('resolve_candidate', {
          id: duplicate.id,
          decision: {
            status: 'duplicate',
            target: { targetType: 'question', targetId: added.structuredContent.targetId },
          },
        })

        const read = Effect.fnUntraced(function* (id: Uuid) {
          return (yield* session.callTool('read_candidate', { id })).result
        })

        const discard = Effect.fnUntraced(function* ({
          structuredContent: proposed,
        }: typeof Answered.Type) {
          const params = {
            questionId: WrittenQuestionId.make(proposed.targetId),
            revisionId: QuestionRevisionId.make(proposed.revisionId),
          }

          const { version } = yield* editor.client.WrittenCatalogue.GetWrittenRevision({ params })

          return yield* editor.client.WrittenDrafts.DiscardWrittenDraft({
            params,
            query: { version },
          })
        })

        yield* discard(drafted)

        const reopened = { structuredContent: { status: 'new', links: [] } }

        expect(yield* read(single.id)).toMatchObject(reopened)
        expect(yield* read(duplicate.id)).toMatchObject({
          structuredContent: { status: 'duplicate' },
        })
        expect(yield* read(shared.id)).toMatchObject({
          structuredContent: {
            status: 'converted',
            links: [{ targetId: added.structuredContent.revisionId, targetType: 'draft' }],
          },
        })

        expect(yield* discard(added)).toEqual({ questionRemoved: true })
        expect(yield* read(shared.id)).toMatchObject(reopened)
        expect(yield* read(duplicate.id)).toMatchObject(reopened)
        expect((yield* session.callTool('next_candidates', { batchId })).result).toMatchObject({
          structuredContent: {
            candidates: [{ id: single.id }, { id: shared.id }, { id: duplicate.id }],
          },
        })
      }),
    )

    it.effect('save a draft with its provenance in a new work item', () =>
      Effect.gen(function* () {
        const source = yield* citedSource
        const { editor, session } = yield* connected

        const read = [
          ...guidelinesVersions,
          { kind: 'images', version: GuidelinesVersionNumber.make(1) },
        ] as const

        const answered = yield* session.callTool('propose_written_question', {
          ...writtenArguments(source),
          guidelinesVersions: read,
        })

        const { structuredContent: proposed } = yield* Schema.decodeUnknownEffect(Answered)(
          answered.result,
        )

        const proposal = yield* editor.client.ContentProposals.GetContentProposal({
          params: { revisionId: proposed.revisionId },
        })

        const triager = yield* staffVisitor({
          role: staffRole,
          permissions: [workItemsHandlePermission],
        })

        const item = yield* triager.client.WorkItems.GetWorkItem({
          params: { id: proposed.workItemId },
        })

        expect(proposed.needsCompatibilityCheck).toBe(false)
        expect(proposal).toMatchObject({
          guidelinesVersions: read,
          workItemId: proposed.workItemId,
          awaitsCompatibilityCheck: false,
          sources: [{ address: Editors.citedAddress, changed: false, change: null }],
          questionChange: null,
        })
        expect(proposal?.authorName).not.toBeNull()
        expect(item.kind).toBe('content_proposal')
      }),
    )

    it.effect('block verification until an editor checks a changed source', () =>
      Effect.gen(function* () {
        const source = yield* citedSource
        const { editor, session } = yield* connected

        const currentEditionId = yield* amend(source)

        const answered = yield* session.callTool('propose_written_question', {
          ...writtenArguments(source),
          classification: Editors.classificationFor(source.pathId),
        })

        const { structuredContent: proposed } = yield* Schema.decodeUnknownEffect(Answered)(
          answered.result,
        )

        const params = {
          questionId: WrittenQuestionId.make(proposed.targetId),
          revisionId: QuestionRevisionId.make(proposed.revisionId),
        }

        const flagged = yield* editor.client.ContentProposals.GetContentProposal({
          params: { revisionId: proposed.revisionId },
        })

        const draft = yield* editor.client.WrittenCatalogue.GetWrittenRevision({ params })

        const verify = editor.client.WrittenQuestionEditing.VerifyWrittenDraft({
          params,
          payload: {
            version: draft.version,
            verification: {
              kind: 'sources',
              references: [
                {
                  position: QuestionReferencePosition.make(1),
                  editionId: currentEditionId,
                  reasoning: 'Sprawdzone.',
                },
              ],
            },
          },
        })

        const blocked = yield* Effect.flip(verify)

        yield* editor.client.ContentProposals.ClearCompatibilityFlag({
          params: { revisionId: proposed.revisionId },
        })

        yield* verify
        yield* editor.client.WrittenDrafts.PublishWrittenDraft({
          params,
          payload: { version: draft.version, changeKind: null },
        })

        const triager = yield* staffVisitor({
          role: staffRole,
          permissions: [workItemsHandlePermission],
        })

        const item = yield* triager.client.WorkItems.GetWorkItem({
          params: { id: proposed.workItemId },
        })

        expect(item.resolvingRevisionId).toBe(proposed.revisionId)

        const cleared = yield* editor.client.ContentProposals.GetContentProposal({
          params: { revisionId: proposed.revisionId },
        })

        expect(proposed.needsCompatibilityCheck).toBe(true)
        expect(flagged?.awaitsCompatibilityCheck).toBe(true)
        expect(flagged?.sources[0]).toMatchObject({
          changed: true,
          currentEditionLabel: 'Nowe brzmienie',
        })
        expect(flagged?.sources[0]?.change?.after).toContain('Nowy termin')
        expect(blocked._tag).toBe('CompatibilityCheckRequired')
        expect(cleared?.awaitsCompatibilityCheck).toBe(false)
        expect(cleared?.clearedByName).not.toBeNull()
      }),
    )

    it.effect('keeps duplicate reports and corrections linked to the existing question', () =>
      Effect.gen(function* () {
        const { written, documentId, editionId } = yield* citingQuestions
        const { session, editor } = yield* connected

        const submitted = yield* session.callTool('submit_candidates', {
          label: 'Corrections',
          candidates: [
            { kind: 'written', question: 'Termin?', statistics: { independentReports: 3 } },
            { kind: 'written', question: 'Termin wyjątku?', statistics: { independentReports: 2 } },
          ],
        })

        const {
          structuredContent: { batchId },
        } = yield* Schema.decodeUnknownEffect(
          Schema.Struct({ structuredContent: Schema.Struct({ batchId: Uuid }) }),
        )(submitted.result)

        const claimed = yield* session.callTool('next_candidates', { batchId })
        const receipt = Schema.Struct({ id: Uuid })

        const {
          structuredContent: {
            candidates: [duplicate, correction],
          },
        } = yield* Schema.decodeUnknownEffect(
          Schema.Struct({
            structuredContent: Schema.Struct({ candidates: Schema.Tuple([receipt, receipt]) }),
          }),
        )(claimed.result)

        const target = { targetType: 'question', targetId: written.questionId }

        const resolved = yield* session.callTool('resolve_candidate', {
          id: duplicate.id,
          decision: { status: 'duplicate', target },
        })

        expect(resolved.result).toMatchObject({ structuredContent: { status: 'duplicate' } })
        expect(
          (yield* session.callTool('read_candidate', { id: duplicate.id })).result,
        ).toMatchObject({ structuredContent: { links: [target] } })

        const saved = yield* session.callTool('propose_question_fix', {
          ...writtenArguments({ documentId, editionId }),
          kind: 'written_question',
          questionId: written.questionId,
          readRevisionId: written.revisionId,
          candidateIds: [correction.id],
        })

        const {
          structuredContent: { revisionId },
        } = yield* Schema.decodeUnknownEffect(Answered)(saved.result)

        expect(
          yield* editor.client.ContentProposals.GetContentProposal({ params: { revisionId } }),
        ).toMatchObject({ candidateIds: [correction.id] })
      }),
    )

    it.effect('counts the reports of a duplicate of a duplicate for the existing question', () =>
      Effect.gen(function* () {
        const { written } = yield* citingQuestions
        const { session, editor } = yield* connected

        const submitted = yield* session.callTool('submit_candidates', {
          label: 'Duplicate chain',
          candidates: [
            { kind: 'written', question: 'Termin?', statistics: { independentReports: 1 } },
            { kind: 'written', question: 'Jaki termin?', statistics: { independentReports: 2 } },
            { kind: 'written', question: 'Ile dni?', statistics: { independentReports: 5 } },
          ],
        })

        const {
          structuredContent: { batchId },
        } = yield* Schema.decodeUnknownEffect(
          Schema.Struct({ structuredContent: Schema.Struct({ batchId: Uuid }) }),
        )(submitted.result)

        const claimed = yield* session.callTool('next_candidates', { batchId })
        const receipt = Schema.Struct({ id: Uuid })

        const {
          structuredContent: {
            candidates: [first, second, third],
          },
        } = yield* Schema.decodeUnknownEffect(
          Schema.Struct({
            structuredContent: Schema.Struct({
              candidates: Schema.Tuple([receipt, receipt, receipt]),
            }),
          }),
        )(claimed.result)

        const duplicateOf = (id: string, targetType: string, targetId: string) =>
          session.callTool('resolve_candidate', {
            id,
            decision: { status: 'duplicate', target: { targetType, targetId } },
          })

        yield* duplicateOf(third.id, 'candidate', second.id)
        yield* duplicateOf(second.id, 'candidate', first.id)
        yield* duplicateOf(first.id, 'question', written.questionId)

        const question = yield* editor.client.WrittenCatalogue.GetWrittenQuestion({
          params: { questionId: written.questionId },
        })

        expect(question.examReports.historical).toBe(5)
      }),
    )

    it.effect('join a fix to its work item and refuse a second open draft', () =>
      Effect.gen(function* () {
        const { written, documentId, editionId } = yield* citingQuestions
        const { editor, session } = yield* Effect.flatMap(triagingEditor, connect)
        const { session: withoutTriage } = yield* connected

        const triager = yield* staffVisitor({
          role: staffRole,
          permissions: [workItemsHandlePermission],
        })

        const task = yield* triager.client.WorkItems.CreateTask({
          payload: { title: 'Popraw pytanie', description: '', priority: 'normal', targets: [] },
        })

        const fix = {
          ...writtenArguments({ documentId, editionId }),
          kind: 'written_question',
          questionId: written.questionId,
          readRevisionId: written.revisionId,
          workItemId: task.id,
        }

        const forbidden = yield* withoutTriage.callTool('propose_question_fix', fix)
        const unrelated = yield* session.callTool('propose_question_fix', fix)

        const unassigned = Struct.omit(fix, ['workItemId'])
        const answered = yield* session.callTool('propose_question_fix', unassigned)

        const { structuredContent: proposed } = yield* Schema.decodeUnknownEffect(Answered)(
          answered.result,
        )

        const second = yield* session.callTool('propose_question_fix', {
          ...fix,
          workItemId: proposed.workItemId,
        })

        const proposal = yield* editor.client.ContentProposals.GetContentProposal({
          params: { revisionId: proposed.revisionId },
        })

        expect(forbidden.result).toMatchObject({
          isError: true,
          content: [{ text: requiredPermission }],
        })
        expect(unrelated.result).toMatchObject({
          isError: true,
          content: [{ text: refusals.workItemFit }],
        })
        expect(second.result).toMatchObject({
          isError: true,
          content: [{ text: refusals.draftOpen }],
        })
        expect(proposed.targetId).toBe(written.questionId)
        expect(proposed.needsCompatibilityCheck).toBe(false)
        expect(proposal?.questionChange).toBeNull()
      }),
    )

    it.effect('adds regional links at proposal and later without replacing the draft', () =>
      Effect.gen(function* () {
        const { pathId } = yield* citingQuestions
        const { editor, session } = yield* connected
        const categoryId = yield* Editors.oralCategoryOn(pathId)

        const question = yield* session.callTool('propose_oral_question', {
          categoryId,
          body: 'Omów.',
          answer: 'Odpowiedź.',
          references: [],
          guidelinesVersions: versionsFor('oral_question'),
          sources: [],
          regionalLinks: [{ districtChamberId: '51000000-0000-7000-8000-000000000001' }],
        })

        const {
          structuredContent: { targetId, revisionId },
        } = yield* Schema.decodeUnknownEffect(Answered)(question.result)

        const questionId = OralQuestionId.make(targetId)

        const invalidSession = yield* session.callTool('add_regional_link', {
          questionId,
          districtChamberId: '51000000-0000-7000-8000-000000000002',
          examSessionId: '51000000-0000-7000-8000-000000000099',
        })

        expect(invalidSession.result).toMatchObject({ isError: true })

        const linked = yield* session.callTool('add_regional_link', {
          questionId,
          districtChamberId: '51000000-0000-7000-8000-000000000002',
        })

        expect(linked.result).toMatchObject({ isError: false })
        expect(
          (yield* editor.client.OralCatalogue.ListOralRegionalLinks({
            params: { questionId },
            query: {},
          })).data,
        ).toHaveLength(2)
        expect(
          yield* editor.client.ContentProposals.GetContentProposal({ params: { revisionId } }),
        ).toMatchObject({ revisionId })
      }),
    )

    it.effect('save an oral question and a knowledge check of a published one', () =>
      Effect.gen(function* () {
        const { oral, pathId } = yield* citingQuestions
        const { editor, session } = yield* connected
        const categoryId = yield* Editors.oralCategoryOn(pathId)

        const question = yield* session.callTool('propose_oral_question', {
          categoryId,
          body: 'Omów termin.',
          answer: 'Termin wynosi **14 dni**.',
          references: [],
          guidelinesVersions: versionsFor('oral_question'),
          sources: [],
        })

        const check = yield* session.callTool('propose_knowledge_check', {
          questionId: oral.questionId,
          readRevisionId: oral.revisionId,
          format: 'true_false',
          prompt: 'Termin wynosi 14 dni.',
          correctAnswer: true,
          explanation: 'Tak.',
          guidelinesVersions: versionsFor('knowledge_check'),
          sources: [],
        })

        const { structuredContent: proposed } = yield* Schema.decodeUnknownEffect(Answered)(
          check.result,
        )

        const proposal = yield* editor.client.ContentProposals.GetContentProposal({
          params: { revisionId: proposed.revisionId },
        })

        expect(question.result).toMatchObject({ structuredContent: {} })
        expect(question.result).not.toMatchObject({ isError: true })
        expect(proposed.targetId).not.toBe(oral.questionId)
        expect(proposal?.sources).toEqual([])
      }),
    )

    it.effect('return invalid content to the client', () =>
      Effect.gen(function* () {
        const source = yield* citedSource
        const { session } = yield* connected

        const answered = yield* session.callTool('propose_written_question', {
          ...writtenArguments(source),
          answers: [{ text: '7 dni', isCorrect: true }],
        })

        expect(answered.result).toMatchObject({ isError: true })
      }),
    )

    it.effect('refuse an account outside the team', () =>
      Effect.gen(function* () {
        const source = yield* citedSource
        const outsider = yield* staffVisitor({ role: staffRole, permissions: [] })
        const { accessToken } = yield* connectMcpClient(outsider)
        const session = yield* mcpSession(outsider.baseUrl, accessToken)

        const answered = yield* session.callTool(
          'propose_written_question',
          writtenArguments(source),
        )

        const read = yield* Effect.flip(
          outsider.client.ContentProposals.GetContentProposal({
            params: { revisionId: source.editionId },
          }),
        )

        expect(answered.result).toMatchObject({ isError: true })
        expect(read._tag).toBe('StaffPermissionRequired')
      }),
    )
  })
})
