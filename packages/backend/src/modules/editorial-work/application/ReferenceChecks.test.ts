import { describe, expect, it } from '@effect/vitest'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Layer, Option, Ref } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import type { CheckedFragment, ReferenceCheck } from '../domain/ReferenceCheck.js'
import { WorkItemEvent } from '../domain/WorkItemEvent.js'
import * as Ports from '../testing/WorkItemPorts.js'
import { idOf, itemIdOf, itemOf } from '../testing/WorkItemSamples.js'
import { type AffectedReference, ReferenceCheckReader } from './ports/ReferenceCheckReader.js'
import { ReferenceCheckRepository } from './ports/ReferenceCheckRepository.js'
import { WorkItemRepository } from './ports/WorkItemRepository.js'
import { ReferenceChecks } from './ReferenceChecks.js'

const editions = {
  fromEditionId: DocumentEditionId.make(idOf(30)),
  toEditionId: DocumentEditionId.make(idOf(31)),
}

const address = DocumentSectionAddress.make('art:1')

const fragment = { beforeAddress: Option.some(address), afterAddress: Option.some(address) }

const questionOf = (number: number) => ({
  questionKind: 'written_question' as const,
  questionId: idOf(50 + number),
  revisionId: idOf(60 + number),
})

const affected: AffectedReference = { ...questionOf(1), address }

const checkOf = (number: number): ReferenceCheck => ({
  ...editions,
  ...questionOf(number),
  itemId: itemIdOf(number),
  fragments: [fragment],
})

const decision: CheckedFragment = {
  ...fragment,
  id: idOf(80),
  itemId: itemIdOf(9),
  reasoning: VerificationReasoning.make('Bez zmian.'),
}

const registration = (isPublished: boolean) => ({
  actorId: Ports.editor,
  documentId: ReferenceDocumentId.make(idOf(40)),
  editions,
  fragments: [fragment],
  isPublished,
})

type Scenario = {
  readonly references?: ReadonlyArray<AffectedReference>
  readonly active?: ReadonlyArray<ReferenceCheck>
  readonly decisions?: ReadonlyArray<CheckedFragment>
  readonly exists?: boolean
  readonly ownFix?: ReadonlyArray<ReferenceCheck['itemId']>
  readonly recordedFix?: ReadonlyArray<ReferenceCheck['itemId']>
}

const currentRevisions: ReadonlyArray<string> = [questionOf(1).revisionId]

const scenario = ({
  references = [affected],
  active = [],
  decisions = [],
  exists = false,
  ownFix = [],
  recordedFix = [],
}: Scenario) => {
  const journal = makeJournal()

  const items = [Ports.createdId, ...active.map(check => check.itemId)].map(id =>
    itemOf({
      id,
      kind: 'reference_check',
      hasPublishedFix: ownFix.includes(id) || recordedFix.includes(id),
      hasPublishedOwnFix: ownFix.includes(id),
    }),
  )

  const stored = Ports.makeStoredItems(journal, items)
  const added = Ref.makeUnsafe<ReadonlyArray<ReferenceCheck>>([])
  const updated = Ref.makeUnsafe<ReadonlyArray<ReferenceCheck>>([])
  const repository = Layer.mock(WorkItemRepository)(stored.methods)

  return {
    stored,
    added: Ref.get(added),
    updated: Ref.get(updated),
    layer: ReferenceChecks.layer.pipe(
      Layer.provide(Ports.workItemsOver(repository)),
      Layer.provide(repository),
      Layer.provide(
        Layer.mock(ReferenceCheckReader)({
          affected: () => Effect.succeed(references),
          decisions: () => Effect.succeed(decisions),
          exists: () => Effect.succeed(exists),
          isRevisionCurrent: check => Effect.succeed(currentRevisions.includes(check.revisionId)),
        }),
      ),
      Layer.provide(
        Layer.mock(ReferenceCheckRepository)({
          lockActive: () => Effect.succeed(active),
          add: check => Ref.update(added, seen => [...seen, check]),
          updateFragments: check => Ref.update(updated, seen => [...seen, check]),
        }),
      ),
    ),
  }
}

const register = (isPublished: boolean) =>
  ReferenceChecks.use(checks => checks.register(registration(isPublished)))

const settled = (
  itemId: ReferenceCheck['itemId'],
  status: 'done' | 'dismissed',
  reason: Option.Option<string> = Option.none(),
) => WorkItemEvent.StatusChanged({ itemId, status, reason })

describe('ReferenceChecks', () => {
  it.effect('opens a check for each affected question, with the fragments it cites', () => {
    const { stored, added, layer } = scenario({})

    return Effect.gen(function* () {
      yield* register(false)

      expect(yield* stored.created).toMatchObject([{ kind: 'reference_check', status: 'open' }])
      expect(yield* added).toEqual([{ ...checkOf(1), itemId: Ports.createdId }])
      expect(yield* stored.saved).toEqual([
        WorkItemEvent.TargetAdded({
          itemId: Ports.createdId,
          target: { type: 'written_question', targetId: questionOf(1).questionId },
        }),
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('closes at once a published check whose fragments were all decided', () => {
    const { stored, layer } = scenario({ decisions: [decision] })

    return Effect.gen(function* () {
      yield* register(true)

      expect((yield* stored.saved).at(-1)).toEqual(
        settled(Ports.createdId, 'done', Option.some(decision.reasoning)),
      )
    }).pipe(Effect.provide(layer))
  })

  it.effect('keeps a decided check open until the edition is published', () => {
    const { stored, layer } = scenario({ decisions: [decision] })

    return Effect.gen(function* () {
      yield* register(false)

      expect((yield* stored.saved).map(event => event._tag)).toEqual(['TargetAdded'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('updates the active check of a revision instead of opening another', () => {
    const { stored, updated, layer } = scenario({ active: [checkOf(1)], exists: true })

    return Effect.gen(function* () {
      yield* register(false)

      expect(yield* updated).toEqual([checkOf(1)])
      expect(yield* stored.created).toEqual([])
      expect(yield* stored.saved).toEqual([])
    }).pipe(Effect.provide(layer))
  })

  it.effect('opens nothing for a revision whose check is already closed', () => {
    const { stored, layer } = scenario({ exists: true })

    return Effect.gen(function* () {
      yield* register(false)

      expect(yield* stored.created).toEqual([])
    }).pipe(Effect.provide(layer))
  })

  it.effect('dismisses checks of outdated revisions, and on publication of unaffected ones', () => {
    const draft = scenario({ references: [], active: [checkOf(1), checkOf(2)] })
    const published = scenario({ references: [], active: [checkOf(1), checkOf(2)] })

    return Effect.gen(function* () {
      yield* register(false).pipe(Effect.provide(draft.layer))
      yield* register(true).pipe(Effect.provide(published.layer))

      expect(yield* draft.stored.saved).toEqual([settled(itemIdOf(2), 'dismissed')])
      expect(yield* published.stored.saved).toEqual([
        settled(itemIdOf(1), 'dismissed'),
        settled(itemIdOf(2), 'dismissed'),
      ])
    })
  })

  it.effect('keeps an outdated check only for a published fix it started', () => {
    const { stored, layer } = scenario({
      references: [],
      active: [checkOf(2), checkOf(3)],
      ownFix: [itemIdOf(2)],
      recordedFix: [itemIdOf(3)],
    })

    return Effect.gen(function* () {
      yield* register(false)

      expect(yield* stored.saved).toEqual([settled(itemIdOf(3), 'dismissed')])
    }).pipe(Effect.provide(layer))
  })

  it.effect('dismisses the active checks of a discarded edition and removes all its checks', () => {
    const calls = Ref.makeUnsafe<ReadonlyArray<string>>([])
    const note = (call: string) => Ref.update(calls, seen => [...seen, call])
    const journal = makeJournal()

    const items = [checkOf(1), checkOf(2)].map(check =>
      itemOf({ id: check.itemId, kind: 'reference_check' }),
    )

    const stored = Ports.makeStoredItems(journal, items)
    const repository = Layer.mock(WorkItemRepository)(stored.methods)

    const layer = ReferenceChecks.layer.pipe(
      Layer.provide(Ports.workItemsOver(repository)),
      Layer.provide(repository),
      Layer.provide(Layer.mock(ReferenceCheckReader)({})),
      Layer.provide(
        Layer.mock(ReferenceCheckRepository)({
          lockActiveOfEdition: (editionId, statuses) =>
            note(`lock ${editionId} ${statuses.join()}`).pipe(Effect.as([checkOf(1), checkOf(2)])),
          removeOfEdition: editionId => note(`remove ${editionId}`),
        }),
      ),
    )

    return Effect.gen(function* () {
      yield* ReferenceChecks.use(checks =>
        checks.discardForEdition(Ports.editor, editions.toEditionId),
      )

      expect(yield* stored.saved).toEqual([
        settled(itemIdOf(1), 'dismissed'),
        settled(itemIdOf(2), 'dismissed'),
      ])
      expect(yield* Ref.get(calls)).toEqual([
        `lock ${editions.toEditionId} open,in_progress`,
        `remove ${editions.toEditionId}`,
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('records decisions and verifications of a locked check', () => {
    const calls = Ref.makeUnsafe<ReadonlyArray<string>>([])

    const note = (call: string) => Ref.update(calls, seen => [...seen, call])

    const layer = ReferenceChecks.layer.pipe(
      Layer.provide(Ports.workItemsOver(Layer.mock(WorkItemRepository)({}))),
      Layer.provide(Layer.mock(WorkItemRepository)({})),
      Layer.provide(Layer.mock(ReferenceCheckReader)({})),
      Layer.provide(
        Layer.mock(ReferenceCheckRepository)({
          lockActive: (_editions, statuses) =>
            note(`lock ${statuses.join()}`).pipe(Effect.as([checkOf(1)])),
          addDecision: () => note('decision'),
          addVerification: () => note('verification'),
        }),
      ),
    )

    return Effect.gen(function* () {
      const referenceChecks = yield* ReferenceChecks
      const [check] = yield* referenceChecks.lockActive(editions)

      yield* referenceChecks.addDecision(
        check ?? checkOf(1),
        fragment,
        Ports.editor,
        decision.reasoning,
      )
      yield* referenceChecks.addVerification(itemIdOf(1), Ports.editor, decision.reasoning)

      expect(yield* Ref.get(calls)).toEqual(['lock open,in_progress', 'decision', 'verification'])
    }).pipe(Effect.provide(layer))
  })
})
