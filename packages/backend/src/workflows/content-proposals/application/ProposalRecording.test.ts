import { describe, expect, it } from '@effect/vitest'
import {
  type QuestionContentRevisionKind,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { Effect, Layer, Option } from 'effect'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'
import { ReferenceDocumentNotFound, ReferenceDocuments } from '~backend/modules/sources/public.js'

import { ProposalSourceMissing } from '../domain/ContentProposalErrors.js'
import * as world from '../testing/ProposalWorld.js'
import * as ProposalRecording from './ProposalRecording.js'

const kind: QuestionContentRevisionKind = writtenQuestionRevision

const draft = {
  ...world.provenance('written_question'),
  actorId: fix.actorId,
  kind,
  targetId: fix.writtenId,
  revisionId: fix.writtenDraftId,
  basis: Option.none(),
  itemId: Option.none(),
  references: [],
}

describe('ProposalRecording', () => {
  it.effect('refuses guidelines for a different question kind', () => {
    const recorder = fix.makeRecorder()

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ProposalRecording.record({ ...draft, ...world.provenance('oral_question') }),
      )

      expect(failure._tag).toBe('GuidelinesVersionUnknown')
      expect(recorder.entries).not.toContain('record')
    }).pipe(Effect.provide(world.recording(recorder)))
  })
  it.effect('refuses a guidelines version that does not exist', () => {
    const recorder = fix.makeRecorder()

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(ProposalRecording.record(draft))

      expect(failure._tag).toBe('GuidelinesVersionUnknown')
      expect(recorder.entries).toEqual(['exists'])
    }).pipe(Effect.provide(world.recording(recorder, { knownGuidelines: false })))
  })

  it.effect('refuses a reference to a unit that is not among the sources', () => {
    const recorder = fix.makeRecorder()
    const references = [{ documentId: world.documentId, address: Option.some(world.address) }]

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(ProposalRecording.record({ ...draft, references }))

      expect(failure).toEqual(new ProposalSourceMissing({ addresses: [world.address] }))
      expect(recorder.entries).not.toContain('record')
    }).pipe(Effect.provide(world.recording(recorder)))
  })

  it.effect('refuses a source that names no edition', () => {
    const recorder = fix.makeRecorder()

    const sources = [
      {
        documentId: world.documentId,
        editionId: world.editionId,
        address: world.address,
      },
    ]

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(ProposalRecording.record({ ...draft, sources }))

      expect(failure._tag).toBe('ProposalSourceUnknown')
      expect(recorder.entries).not.toContain('record')
    }).pipe(
      Effect.provide(
        Layer.merge(
          world.recording(recorder),
          Layer.mock(ReferenceDocuments)({
            requireEdition: () => Effect.fail(new ReferenceDocumentNotFound()),
            sectionsAt: () => Effect.succeed([]),
          }),
        ),
      ),
    )
  })
})
