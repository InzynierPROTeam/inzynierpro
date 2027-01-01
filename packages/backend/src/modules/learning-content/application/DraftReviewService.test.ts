import { expect, it } from '@effect/vitest'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { DateTime, Effect, Layer, Option } from 'effect'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import * as fix from '../testing/EditingStubs.js'
import { DraftReviewService } from './DraftReviewService.js'
import { DraftReviewRepository } from './ports/DraftReviewRepository.js'
import { OralQuestionRepository } from './ports/OralQuestionRepository.js'
import { OralQuestionStructureRepository } from './ports/OralQuestionStructureRepository.js'
import { WrittenQuestionRepository } from './ports/WrittenQuestionRepository.js'

const servicesFor = (blocker: Option.Option<string>) =>
  DraftReviewService.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        fix.makeRecorder().staff(),
        fix.noFlaggedProposals,
        Layer.mock(ReferenceDocuments)({}),
        Layer.mock(StoredFiles)({}),
        Layer.mock(OralQuestionStructureRepository)({}),
        Layer.mock(WrittenQuestionRepository)({}),
        Layer.mock(OralQuestionRepository)({
          lockQuestion: () => Effect.succeedSome(fix.oralQuestion),
        }),
        Layer.mock(DraftReviewRepository)({
          lock: target => Effect.succeedSome({ ...target, reasons: [] }),
          units: () => Effect.succeed([]),
          details: () =>
            Effect.succeed({ complete: true, expertAllowed: true, blocker, checks: [] }),
        }),
      ),
    ),
  )

const services = servicesFor(Option.none())

it.effect('requires a reason for accepting an oral answer without knowledge checks', () =>
  Effect.gen(function* () {
    const draftReviewService = yield* DraftReviewService

    const result = yield* Effect.flip(
      draftReviewService.decide(
        {
          kind: 'oral_question',
          revisionId: fix.oralDraftId,
          questionId: fix.oralId,
          version: fix.version,
          actorId: fix.actorId,
          clientId: OauthClientKey.make('client'),
          now: yield* DateTime.now,
        },
        {
          origin: 'mcp',
          clientId: Option.some(OauthClientKey.make('client')),
          guidelinesVersions: [],
          reasons: [],
          quotes: [],
          reasoning: 'Praktyka.',
          noChecksReason: Option.none(),
        },
      ),
    )

    expect(result.message).toContain('no checks')
  }).pipe(Effect.provide(services)),
)

it.effect('refuses any decision about a draft held for review and says why', () =>
  Effect.gen(function* () {
    const draftReviewService = yield* DraftReviewService

    const result = yield* Effect.flip(
      draftReviewService.decide(
        {
          kind: 'oral_question',
          revisionId: fix.oralDraftId,
          questionId: fix.oralId,
          version: fix.version,
          actorId: fix.actorId,
          clientId: OauthClientKey.make('client'),
          now: yield* DateTime.now,
        },
        {
          origin: 'mcp',
          clientId: Option.some(OauthClientKey.make('client')),
          guidelinesVersions: [],
          reasons: ['Błędny termin.'],
          quotes: [],
          noChecksReason: Option.none(),
        },
      ),
    )

    expect(result.message).toContain('Missing source.')
  }).pipe(Effect.provide(servicesFor(Option.some('Missing source.')))),
)
