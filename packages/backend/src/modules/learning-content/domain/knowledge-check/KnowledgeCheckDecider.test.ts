import { describe, expect, it } from '@effect/vitest'
import {
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import { Effect, Option } from 'effect'

import type { KnowledgeCheck, KnowledgeCheckBasis } from './KnowledgeCheck.js'
import { KnowledgeCheckCommand } from './KnowledgeCheckDecider.js'
import * as KnowledgeCheckDecider from './KnowledgeCheckDecider.js'
import { KnowledgeCheckEvent } from './KnowledgeCheckEvent.js'

const revisionId = OralKnowledgeCheckRevisionId.make('30000000-0000-7000-8000-000000000001')
const draftId = OralKnowledgeCheckRevisionId.make('30000000-0000-7000-8000-000000000002')
const oralRevisionId = OralRevisionId.make('30000000-0000-7000-8000-000000000003')
const olderOralRevisionId = OralRevisionId.make('30000000-0000-7000-8000-000000000004')
const draft = { revisionId: draftId, version: QuestionDraftVersion.make(1) }

const basis: KnowledgeCheckBasis = {
  currentRevisionId: oralRevisionId,
  published: true,
  withdrawn: false,
}

const check: KnowledgeCheck = {
  id: OralKnowledgeCheckId.make('30000000-0000-7000-8000-000000000005'),
  currentRevisionId: revisionId,
  published: true,
  withdrawn: false,
  outdated: false,
  draft: Option.some(draft),
}

const outdated: KnowledgeCheck = { ...check, outdated: true, draft: Option.none() }
const found = Option.some(check)

const tagOf = <A, E extends { readonly _tag: string }>(decision: Effect.Effect<A, E>) =>
  decision.pipe(
    Effect.flip,
    Effect.map(error => error._tag),
  )

describe('a new check', () => {
  const create = (question: KnowledgeCheckBasis, offered = oralRevisionId) =>
    KnowledgeCheckDecider.decide(
      Option.none(),
      KnowledgeCheckCommand.Create({ basis: question, oralRevisionId: offered }),
    )

  it.effect('rests on the current published revision of its question', () =>
    Effect.gen(function* () {
      expect(yield* create(basis)).toEqual([KnowledgeCheckEvent.CheckCreated({ oralRevisionId })])
      expect(
        yield* Effect.all([
          tagOf(create({ ...basis, published: false })),
          tagOf(create({ ...basis, withdrawn: true })),
          tagOf(create(basis, olderOralRevisionId)),
        ]),
      ).toEqual(Array(3).fill('UnavailableKnowledgeCheckBasis'))
    }),
  )
})

describe('drafts of a check', () => {
  it.effect('opens one against the current question and resumes it afterwards', () =>
    Effect.gen(function* () {
      const open = (state: KnowledgeCheck) =>
        KnowledgeCheckDecider.decide(
          Option.some(state),
          KnowledgeCheckCommand.OpenDraft({ check: state, basis }),
        )

      expect(yield* open(outdated)).toEqual([
        KnowledgeCheckEvent.DraftOpened({ sourceRevisionId: revisionId, oralRevisionId }),
      ])
      expect(yield* open(check)).toEqual([KnowledgeCheckEvent.DraftResumed({ draft })])
    }),
  )

  it.effect('saves the draft against the current question revision', () =>
    Effect.gen(function* () {
      expect(
        yield* KnowledgeCheckDecider.decide(
          found,
          KnowledgeCheckCommand.SaveDraft({ ...draft, basis }),
        ),
      ).toEqual([KnowledgeCheckEvent.DraftSaved({ revisionId: draftId, oralRevisionId })])
    }),
  )

  it.effect('refuses a draft another editor has moved on', () =>
    Effect.gen(function* () {
      const stale = { revisionId: draftId, version: QuestionDraftVersion.make(2) }

      const refusals = yield* Effect.all([
        tagOf(
          KnowledgeCheckDecider.decide(found, KnowledgeCheckCommand.SaveDraft({ ...stale, basis })),
        ),
        tagOf(
          KnowledgeCheckDecider.decide(
            found,
            KnowledgeCheckCommand.PublishDraft({ ...stale, basis, oralRevisionId }),
          ),
        ),
        tagOf(
          KnowledgeCheckDecider.decide(
            Option.some(outdated),
            KnowledgeCheckCommand.DiscardDraft(draft),
          ),
        ),
      ])

      expect(refusals).toEqual(Array(3).fill('StaleDraft'))
    }),
  )

  it.effect('publishes the draft, and only over the current question', () =>
    Effect.gen(function* () {
      const publish = (offered: typeof oralRevisionId) =>
        KnowledgeCheckDecider.decide(
          found,
          KnowledgeCheckCommand.PublishDraft({ ...draft, basis, oralRevisionId: offered }),
        )

      expect(yield* publish(oralRevisionId)).toEqual([
        KnowledgeCheckEvent.RevisionPublished({ revisionId: draftId, oralRevisionId }),
      ])
      expect(yield* tagOf(publish(olderOralRevisionId))).toBe('UnavailableKnowledgeCheckBasis')
    }),
  )

  it.effect('discards the draft, or the check while nothing was published', () =>
    Effect.gen(function* () {
      const discard = (state: KnowledgeCheck) =>
        KnowledgeCheckDecider.decide(Option.some(state), KnowledgeCheckCommand.DiscardDraft(draft))

      expect(yield* discard(check)).toEqual([
        KnowledgeCheckEvent.DraftDiscarded({ revisionId: draftId }),
      ])
      expect(yield* discard({ ...check, published: false })).toEqual([
        KnowledgeCheckEvent.CheckRemoved(),
      ])
    }),
  )
})

describe('withdrawal and reapproval', () => {
  it.effect('withdraws any published revision once', () =>
    Effect.gen(function* () {
      const withdraw = (revision: { published: boolean; withdrawn: boolean } | null) =>
        KnowledgeCheckDecider.decide(
          found,
          KnowledgeCheckCommand.Withdraw({
            revision: Option.fromNullOr(revision),
            revisionId: draftId,
            reason: 'Błąd.',
          }),
        )

      expect(yield* withdraw({ published: true, withdrawn: false })).toEqual([
        KnowledgeCheckEvent.RevisionWithdrawn({ revisionId: draftId, reason: 'Błąd.' }),
      ])
      expect(
        yield* Effect.all([
          tagOf(withdraw({ published: true, withdrawn: true })),
          tagOf(withdraw({ published: false, withdrawn: false })),
          tagOf(withdraw(null)),
        ]),
      ).toEqual(Array(3).fill('UnwithdrawableRevision'))
    }),
  )

  it.effect('reapproves an outdated check with no open draft', () =>
    Effect.gen(function* () {
      const reapprove = (state: KnowledgeCheck, offered = oralRevisionId) =>
        KnowledgeCheckDecider.decide(
          Option.some(state),
          KnowledgeCheckCommand.Reapprove({ revisionId, basis, oralRevisionId: offered }),
        )

      expect(yield* reapprove(outdated)).toEqual([
        KnowledgeCheckEvent.CheckReapproved({ sourceRevisionId: revisionId, oralRevisionId }),
      ])
      expect(
        yield* Effect.all([
          tagOf(reapprove({ ...outdated, outdated: false })),
          tagOf(reapprove({ ...outdated, draft: Option.some(draft) })),
          tagOf(reapprove(outdated, olderOralRevisionId)),
        ]),
      ).toEqual([
        'UnreapprovableKnowledgeCheck',
        'UnreapprovableKnowledgeCheck',
        'UnavailableKnowledgeCheckBasis',
      ])
    }),
  )
})

describe('the state after an event', () => {
  const evolve = (event: KnowledgeCheckEvent) => KnowledgeCheckDecider.evolve(check, event)

  it('follows the revision', () => {
    expect(
      evolve(KnowledgeCheckEvent.RevisionPublished({ revisionId: draftId, oralRevisionId })),
    ).toEqual({ ...check, currentRevisionId: draftId, draft: Option.none() })
    expect(
      evolve(KnowledgeCheckEvent.DraftSaved({ revisionId: draftId, oralRevisionId })).draft,
    ).toEqual(Option.some({ revisionId: draftId, version: 2 }))
    expect(evolve(KnowledgeCheckEvent.DraftDiscarded({ revisionId: draftId })).draft).toEqual(
      Option.none(),
    )

    const withdrawn = (revision: typeof revisionId) =>
      evolve(KnowledgeCheckEvent.RevisionWithdrawn({ revisionId: revision, reason: 'Błąd.' }))
        .withdrawn

    expect([withdrawn(revisionId), withdrawn(draftId)]).toEqual([true, false])
    expect(
      KnowledgeCheckDecider.evolve(
        outdated,
        KnowledgeCheckEvent.CheckReapproved({ sourceRevisionId: revisionId, oralRevisionId }),
      ).outdated,
    ).toBe(false)
  })
})
