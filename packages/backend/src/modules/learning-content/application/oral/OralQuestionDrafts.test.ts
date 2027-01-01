import { describe, expect, it } from '@effect/vitest'
import { substantiveChange } from '@inzpro/domain/modules/learning-content/question-revision'
import { setOralQuestionPathsOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Option } from 'effect'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import type { EditableOralQuestion, EssentialReference } from '../../domain/QuestionDraft.js'
import * as fix from '../../testing/EditingStubs.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import { OralQuestionStructureRepository } from '../ports/OralQuestionStructureRepository.js'
import { OralQuestionDrafts } from './OralQuestionDrafts.js'

const draft = { questionId: fix.oralId, revisionId: fix.oralDraftId, version: fix.version }

const complete = { body: paragraphs('Pytanie?'), answer: fix.explanation }

const noEssential: ReadonlyArray<EssentialReference> = []

const subject = (
  question: Option.Option<EditableOralQuestion>,
  { categoryExists = true, content = complete, essential = noEssential } = {},
) => {
  const recorder = fix.makeRecorder()

  const layer = OralQuestionDrafts.layer.pipe(
    Layer.provide([
      Layer.mock(ReferenceDocuments, { exist: () => Effect.succeed(true) }),
      Layer.mock(StoredFiles, { imageLocations: () => Effect.succeed([]) }),
      recorder.staff(),
      Layer.mock(OralQuestionRepository, {
        createQuestion: recorder.answers('create', draft),
        lockQuestion: recorder.answers('lock', question),
        publishableContent: recorder.answers('content', Option.some(content)),
        essentialReferences: recorder.answers('references', essential),
        publishDraft: recorder.answers('publish', undefined),
        discardDraft: recorder.answers('discard draft', undefined),
        removeUnpublishedQuestion: recorder.answers('remove question', undefined),
      }),
      Layer.mock(OralQuestionStructureRepository, {
        lockCategory: recorder.answers('lock category', categoryExists),
        pathIdsWithCategory: recorder.answers('available', [fix.firstPathId]),
        assignPaths: recorder.answers('assign', undefined),
        pathNames: recorder.answers('names', [{ pathId: fix.firstPathId, name: 'Ścieżka' }]),
        addStructureChange: recorder.answers('history', undefined),
      }),
    ]),
  )

  return { ...recorder, layer }
}

// SAFETY: the service reads only the category, paths, contents and references.
const newQuestion = {
  categoryId: fix.categoryId,
  body: complete.body,
  answer: complete.answer,
  references: [],
} as never

describe('a new oral draft', () => {
  it.effect('takes the paths of its category and records that', () => {
    const { layer, entries } = subject(Option.none())

    return Effect.gen(function* () {
      const oralQuestionDrafts = yield* OralQuestionDrafts

      expect(yield* oralQuestionDrafts.create(fix.actorId, newQuestion, 'manual')).toStrictEqual(
        draft,
      )
      expect(entries).toStrictEqual([
        'lock category',
        'create',
        'available',
        'assign',
        'names',
        'history',
        `activity ${setOralQuestionPathsOperation} ${fix.oralId}`,
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('is refused for a category that does not exist', () => {
    const { layer, entries } = subject(Option.none(), { categoryExists: false })

    return Effect.gen(function* () {
      const oralQuestionDrafts = yield* OralQuestionDrafts

      const refused = yield* Effect.flip(
        oralQuestionDrafts.create(fix.actorId, newQuestion, 'manual'),
      )

      expect(refused._tag).toBe('OralCategoryNotFound')
      expect(entries).toStrictEqual(['lock category'])
    }).pipe(Effect.provide(layer))
  })
})

describe('publishing an oral draft', () => {
  const publish = Effect.flatMap(OralQuestionDrafts, drafts =>
    drafts.publish(draft, Option.some(substantiveChange)),
  )

  it.effect('publishes complete content', () => {
    const { layer, entries } = subject(Option.some(fix.oralQuestion))

    return Effect.gen(function* () {
      yield* publish

      expect(entries).toStrictEqual(['lock', 'references', 'content', 'publish'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a draft without an answer', () => {
    const { layer, entries } = subject(Option.some(fix.oralQuestion), {
      content: { ...complete, answer: { ...fix.explanation, doc: { type: 'doc', content: [] } } },
    })

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(publish)

      expect(refused._tag).toBe('InvalidDraftContent')
      expect(entries).toStrictEqual(['lock', 'references', 'content'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a draft whose checked edition was replaced', () => {
    const { layer, entries } = subject(Option.some(fix.oralQuestion), {
      essential: [fix.replacedEditionReference],
    })

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(publish)

      expect(refused._tag).toBe('OutdatedVerification')
      expect(entries).toStrictEqual(['lock', 'references'])
    }).pipe(Effect.provide(layer))
  })
})

describe('discarding a oral draft', () => {
  const discard = Effect.flatMap(OralQuestionDrafts, drafts => drafts.discard(draft))

  it.effect('removes only the draft of a published question', () => {
    const { layer, entries } = subject(Option.some(fix.oralQuestion))

    return Effect.gen(function* () {
      expect(yield* discard).toStrictEqual({ questionRemoved: false })
      expect(entries).toStrictEqual(['lock', 'discard draft'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('removes a question that was never published', () => {
    const { layer, entries } = subject(Option.some({ ...fix.oralQuestion, published: false }))

    return Effect.gen(function* () {
      expect(yield* discard).toStrictEqual({ questionRemoved: true })
      expect(entries).toStrictEqual(['lock', 'remove question'])
    }).pipe(Effect.provide(layer))
  })
})
