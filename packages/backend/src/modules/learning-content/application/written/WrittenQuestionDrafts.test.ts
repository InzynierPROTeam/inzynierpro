import { describe, expect, it } from '@effect/vitest'
import { substantiveChange } from '@inzpro/domain/modules/learning-content/question-revision'
import { Effect, Layer, Option } from 'effect'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import type { EditableWrittenQuestion, EssentialReference } from '../../domain/QuestionDraft.js'
import * as fix from '../../testing/EditingStubs.js'
import { WrittenQuestionRepository } from '../ports/WrittenQuestionRepository.js'
import { WrittenQuestionDrafts } from './WrittenQuestionDrafts.js'

const draft = { questionId: fix.writtenId, revisionId: fix.writtenDraftId, version: fix.version }

const noEssential: ReadonlyArray<EssentialReference> = []

const subject = (
  question: Option.Option<EditableWrittenQuestion>,
  { documentExists = true, explanation = fix.explanation, essential = noEssential } = {},
) => {
  const recorder = fix.makeRecorder()

  const layer = WrittenQuestionDrafts.layer.pipe(
    Layer.provide([
      Layer.mock(ReferenceDocuments, { exist: () => Effect.succeed(documentExists) }),
      Layer.mock(StoredFiles, { imageLocations: () => Effect.succeed([]) }),
      Layer.mock(WrittenQuestionRepository, {
        createQuestion: recorder.answers('create', draft),
        pathIdsWithDocument: recorder.answers('available', [fix.firstPathId, fix.secondPathId]),
        assignPaths: recorder.answers('assign', undefined),
        addPathChanges: recorder.answers('history', undefined),
        lockQuestion: recorder.answers('lock', question),
        copyRevisionToDraft: recorder.answers('copy', draft),
        essentialReferences: recorder.answers('references', essential),
        publishableContent: recorder.answers('content', Option.some({ explanation })),
        publishDraft: recorder.answers('publish', undefined),
        discardDraft: recorder.answers('discard draft', undefined),
        removeUnpublishedQuestion: recorder.answers('remove question', undefined),
      }),
    ]),
  )

  return { ...recorder, layer }
}

// SAFETY: the service reads only the document, paths, explanation and references.
const newQuestion = {
  documentId: fix.documentId,
  explanation: fix.explanation,
  references: [],
} as never

describe('a new written draft', () => {
  it.effect('takes every path holding its document', () => {
    const { layer, entries, calls } = subject(Option.none())

    return Effect.gen(function* () {
      const writtenQuestionDrafts = yield* WrittenQuestionDrafts

      expect(yield* writtenQuestionDrafts.create(fix.actorId, newQuestion, 'manual')).toStrictEqual(
        draft,
      )
      expect(entries).toStrictEqual(['create', 'available', 'assign', 'history'])
      expect(calls.get('assign')).toStrictEqual([
        fix.writtenId,
        fix.documentId,
        [fix.firstPathId, fix.secondPathId],
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('is refused for a document that does not exist', () => {
    const { layer, entries } = subject(Option.none(), { documentExists: false })

    return Effect.gen(function* () {
      const writtenQuestionDrafts = yield* WrittenQuestionDrafts

      const refused = yield* Effect.flip(
        writtenQuestionDrafts.create(fix.actorId, newQuestion, 'manual'),
      )

      expect(refused._tag).toBe('QuestionDocumentNotFound')
      expect(entries).toStrictEqual([])
    }).pipe(Effect.provide(layer))
  })
})

describe('opening a written draft', () => {
  it.effect('resumes the open one and copies the published revision otherwise', () => {
    const resumed = subject(Option.some(fix.writtenQuestion))
    const copied = subject(Option.some({ ...fix.writtenQuestion, draft: Option.none() }))

    const open = Effect.flatMap(WrittenQuestionDrafts, drafts =>
      drafts.open(fix.actorId, fix.writtenId),
    )

    return Effect.gen(function* () {
      expect(yield* open.pipe(Effect.provide(resumed.layer))).toStrictEqual(draft)
      yield* open.pipe(Effect.provide(copied.layer))

      expect(resumed.entries).toStrictEqual(['lock'])
      expect(copied.entries).toStrictEqual(['lock', 'copy'])
    })
  })

  it.effect('refuses a question that does not exist', () =>
    Effect.gen(function* () {
      const writtenQuestionDrafts = yield* WrittenQuestionDrafts
      const refused = yield* Effect.flip(writtenQuestionDrafts.open(fix.actorId, fix.writtenId))

      expect(refused._tag).toBe('WrittenQuestionNotFound')
    }).pipe(Effect.provide(subject(Option.none()).layer)),
  )
})

describe('publishing a written draft', () => {
  it.effect('makes it the substantive revision after a substantive change', () => {
    const { layer, entries, calls } = subject(Option.some(fix.writtenQuestion))

    return Effect.gen(function* () {
      const writtenQuestionDrafts = yield* WrittenQuestionDrafts
      yield* writtenQuestionDrafts.publish(draft, Option.some(substantiveChange))

      expect(entries).toStrictEqual(['lock', 'references', 'content', 'publish'])
      expect(calls.get('publish')).toStrictEqual([
        {
          questionId: fix.writtenId,
          revisionId: fix.writtenDraftId,
          changeKind: substantiveChange,
          substantiveRevisionId: fix.writtenDraftId,
        },
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a published question without a change kind', () => {
    const { layer, entries } = subject(Option.some(fix.writtenQuestion))

    return Effect.gen(function* () {
      const writtenQuestionDrafts = yield* WrittenQuestionDrafts
      const refused = yield* Effect.flip(writtenQuestionDrafts.publish(draft, Option.none()))

      expect(refused._tag).toBe('MismatchedChangeKind')
      expect(entries).toStrictEqual(['lock', 'references'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses one whose checked edition was replaced', () => {
    const { layer, entries } = subject(Option.some(fix.writtenQuestion), {
      essential: [fix.replacedEditionReference],
    })

    return Effect.gen(function* () {
      const writtenQuestionDrafts = yield* WrittenQuestionDrafts

      const refused = yield* Effect.flip(
        writtenQuestionDrafts.publish(draft, Option.some(substantiveChange)),
      )

      expect(refused._tag).toBe('OutdatedVerification')
      expect(entries).toStrictEqual(['lock', 'references'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses one without an explanation', () => {
    const { layer, entries } = subject(Option.some(fix.writtenQuestion), {
      explanation: { ...fix.explanation, doc: { type: 'doc', content: [] } },
    })

    return Effect.gen(function* () {
      const writtenQuestionDrafts = yield* WrittenQuestionDrafts

      const refused = yield* Effect.flip(
        writtenQuestionDrafts.publish(draft, Option.some(substantiveChange)),
      )

      expect(refused._tag).toBe('InvalidDraftContent')
      expect(entries).toStrictEqual(['lock', 'references', 'content'])
    }).pipe(Effect.provide(layer))
  })
})

describe('discarding a written draft', () => {
  const discard = Effect.flatMap(WrittenQuestionDrafts, drafts => drafts.discard(draft))

  it.effect('removes only the draft of a published question', () => {
    const { layer, entries } = subject(Option.some(fix.writtenQuestion))

    return Effect.gen(function* () {
      expect(yield* discard).toStrictEqual({ questionRemoved: false })
      expect(entries).toStrictEqual(['lock', 'discard draft'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('removes a question that was never published', () => {
    const { layer, entries } = subject(Option.some({ ...fix.writtenQuestion, published: false }))

    return Effect.gen(function* () {
      expect(yield* discard).toStrictEqual({ questionRemoved: true })
      expect(entries).toStrictEqual(['lock', 'remove question'])
    }).pipe(Effect.provide(layer))
  })
})
