import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import { DateTime, Effect, Option } from 'effect'

import type { DraftVerification, EssentialReference } from './QuestionDraft.js'
import type { QuestionLifecycle } from './QuestionLifecycle.js'
import { QuestionLifecycleCommand } from './QuestionLifecycleDecider.js'
import * as QuestionLifecycleDecider from './QuestionLifecycleDecider.js'
import { QuestionLifecycleEvent } from './QuestionLifecycleEvent.js'

type Revision = string

const version = QuestionDraftVersion.make(2)
const draft = { revisionId: 'draft', version, verified: false }
const expected = { revisionId: 'draft', version }
const verifierId = UserId.make('20000000-0000-7000-8000-000000000001')
const at = DateTime.makeUnsafe('2026-07-01T10:00:00.000Z')
const editionId = DocumentEditionId.make('10000000-0000-7000-8000-000000000001')
const position = QuestionReferencePosition.make(1)

const published: QuestionLifecycle<Revision> = {
  currentRevisionId: 'current',
  substantiveRevisionId: 'substantive',
  published: true,
  withdrawn: false,
  draft: Option.some(draft),
}

const fresh: QuestionLifecycle<Revision> = {
  ...published,
  currentRevisionId: 'draft',
  substantiveRevisionId: 'draft',
  published: false,
}

const essential: EssentialReference = {
  position,
  currentEditionId: Option.some(editionId),
  verifiedEditionId: Option.some(editionId),
  isCitedInCurrentEdition: true,
  isLocated: true,
}

const sourced: DraftVerification = {
  kind: 'sources',
  references: [{ position, editionId, reasoning: 'Sprawdzone.' }],
}

const verify = (verification: DraftVerification, found: ReadonlyArray<EssentialReference>) =>
  QuestionLifecycleDecider.decide(
    published,
    QuestionLifecycleCommand.VerifyDraft({
      ...expected,
      verification,
      essential: found,
      verifierId,
      at,
    }),
  )

const publish = (
  state: QuestionLifecycle<Revision>,
  changeKind: 'cosmetic' | 'substantive' | null,
  found: ReadonlyArray<EssentialReference> = [essential],
) =>
  QuestionLifecycleDecider.decide(
    { ...state, draft: Option.some({ ...draft, verified: true }) },
    QuestionLifecycleCommand.PublishDraft({
      ...expected,
      essential: found,
      changeKind: Option.fromNullOr(changeKind),
    }),
  )

const tagOf = <A, E extends { readonly _tag: string }>(decision: Effect.Effect<A, E>) =>
  decision.pipe(
    Effect.flip,
    Effect.map(error => error._tag),
  )

describe('drafts', () => {
  it.effect('opens one from the current revision and resumes it afterwards', () =>
    Effect.gen(function* () {
      const open = (state: QuestionLifecycle<Revision>) =>
        QuestionLifecycleDecider.decide(state, QuestionLifecycleCommand.OpenDraft())

      expect(yield* open({ ...published, draft: Option.none() })).toEqual([
        QuestionLifecycleEvent.DraftOpened({ sourceRevisionId: 'current' }),
      ])
      expect(yield* open(published)).toEqual([
        QuestionLifecycleEvent.DraftResumed({ draft: expected }),
      ])
    }),
  )

  it.effect('refuses every change of a draft another editor has moved on', () =>
    Effect.gen(function* () {
      const stale = { revisionId: 'draft', version: QuestionDraftVersion.make(1) }

      const refusals = yield* Effect.all([
        tagOf(
          QuestionLifecycleDecider.decide(published, QuestionLifecycleCommand.SaveDraft(stale)),
        ),
        tagOf(
          QuestionLifecycleDecider.decide(
            published,
            QuestionLifecycleCommand.DiscardDraft({ revisionId: 'other', version }),
          ),
        ),
        tagOf(
          QuestionLifecycleDecider.decide(
            { ...published, draft: Option.none() },
            QuestionLifecycleCommand.SaveDraft(expected),
          ),
        ),
      ])

      expect(refusals).toEqual(['StaleDraft', 'StaleDraft', 'StaleDraft'])
    }),
  )

  it.effect('discards a draft, or the whole question while nothing was published', () =>
    Effect.gen(function* () {
      const discard = (state: QuestionLifecycle<Revision>) =>
        QuestionLifecycleDecider.decide(state, QuestionLifecycleCommand.DiscardDraft(expected))

      expect(yield* discard(published)).toEqual([
        QuestionLifecycleEvent.DraftDiscarded({ revisionId: 'draft' }),
      ])
      expect(yield* discard(fresh)).toEqual([QuestionLifecycleEvent.QuestionRemoved()])
    }),
  )
})

describe('verification', () => {
  it.effect('records the sources that were checked', () =>
    Effect.gen(function* () {
      expect(yield* verify(sourced, [essential])).toEqual([
        QuestionLifecycleEvent.DraftVerified({
          revisionId: 'draft',
          references: [{ position, editionId, reasoning: 'Sprawdzone.' }],
          verifierId,
          verifiedAt: at,
          expertReasoning: Option.none(),
        }),
      ])
    }),
  )

  it.effect('refuses one that does not match the essential sources', () =>
    Effect.gen(function* () {
      const refusals = yield* Effect.all([
        tagOf(verify(sourced, [])),
        tagOf(verify(sourced, [{ ...essential, isLocated: false }])),
        tagOf(verify(sourced, [{ ...essential, isCitedInCurrentEdition: false }])),
      ])

      expect(refusals).toEqual([
        'DraftVerificationMismatch',
        'UnlocatedQuestionReference',
        'UnavailableQuestionReference',
      ])
    }),
  )
})

describe('publication', () => {
  it.effect('publishes the first revision without a kind of change', () =>
    Effect.gen(function* () {
      expect(yield* publish(fresh, null)).toEqual([
        QuestionLifecycleEvent.RevisionPublished({ revisionId: 'draft', changeKind: 'initial' }),
      ])
    }),
  )

  it.effect('refuses an unverified draft and a kind that does not fit the history', () =>
    Effect.gen(function* () {
      const refusals = yield* Effect.all([
        tagOf(
          QuestionLifecycleDecider.decide(
            published,
            QuestionLifecycleCommand.PublishDraft({
              ...expected,
              essential: [essential],
              changeKind: Option.some('cosmetic'),
            }),
          ),
        ),
        tagOf(publish(published, null)),
        tagOf(publish(fresh, 'substantive')),
      ])

      expect(refusals).toEqual(['UnverifiedDraft', 'MismatchedChangeKind', 'MismatchedChangeKind'])
    }),
  )

  it.effect('keeps the substantive revision over a cosmetic change only', () =>
    Effect.gen(function* () {
      const after = (changeKind: 'cosmetic' | 'substantive') =>
        publish(published, changeKind).pipe(
          Effect.map(([event]) => QuestionLifecycleDecider.evolve(published, event)),
        )

      expect(yield* after('cosmetic')).toEqual({
        currentRevisionId: 'draft',
        substantiveRevisionId: 'substantive',
        published: true,
        withdrawn: false,
        draft: Option.none(),
      })
      expect((yield* after('substantive')).substantiveRevisionId).toBe('draft')
    }),
  )

  it.effect('refuses sources checked against an edition that was replaced since', () =>
    Effect.gen(function* () {
      const replaced = DocumentEditionId.make('10000000-0000-7000-8000-000000000002')

      const refusals = yield* Effect.all([
        tagOf(
          publish(published, 'substantive', [
            { ...essential, currentEditionId: Option.some(replaced) },
          ]),
        ),
        tagOf(publish(fresh, null, [{ ...essential, currentEditionId: Option.none() }])),
        tagOf(publish(fresh, null, [{ ...essential, verifiedEditionId: Option.none() }])),
      ])

      expect(refusals).toEqual(Array(3).fill('OutdatedVerification'))
    }),
  )

  it.effect('publishes an expert verification, which names no edition', () =>
    Effect.gen(function* () {
      expect(yield* publish(fresh, null, [])).toHaveLength(1)
    }),
  )

  it.effect('takes only a substantive change over a withdrawn revision', () =>
    Effect.gen(function* () {
      const withdrawn = { ...published, withdrawn: true }

      expect(yield* tagOf(publish(withdrawn, 'cosmetic'))).toBe('MismatchedChangeKind')
      expect(yield* publish(withdrawn, 'substantive')).toEqual([
        QuestionLifecycleEvent.RevisionPublished({
          revisionId: 'draft',
          changeKind: 'substantive',
        }),
      ])
    }),
  )
})

describe('withdrawal', () => {
  const reason = 'Błąd.'

  it.effect('takes back any published revision once', () =>
    Effect.gen(function* () {
      const withdraw = (revision: { published: boolean; withdrawn: boolean } | null) =>
        QuestionLifecycleDecider.decide(
          published,
          QuestionLifecycleCommand.WithdrawPublishedRevision({
            revision: Option.fromNullOr(revision),
            revisionId: 'older',
            reason,
          }),
        )

      expect(yield* withdraw({ published: true, withdrawn: false })).toHaveLength(1)
      expect(
        yield* Effect.all([
          tagOf(withdraw({ published: true, withdrawn: true })),
          tagOf(withdraw({ published: false, withdrawn: false })),
          tagOf(withdraw(null)),
        ]),
      ).toEqual(Array(3).fill('UnwithdrawableRevision'))
    }),
  )
})

describe('the state after an event', () => {
  const evolve = (event: QuestionLifecycleEvent<Revision>) =>
    QuestionLifecycleDecider.evolve(
      { ...published, draft: Option.some({ ...draft, verified: true }) },
      event,
    )

  it('a saved draft has the next version and awaits verification again', () => {
    expect(evolve(QuestionLifecycleEvent.DraftSaved({ revisionId: 'draft' })).draft).toEqual(
      Option.some({ revisionId: 'draft', version: 3, verified: false }),
    )
  })

  it('a withdrawn current revision leaves the question withdrawn', () => {
    const withdrawn = (revisionId: Revision) =>
      evolve(QuestionLifecycleEvent.RevisionWithdrawn({ revisionId, reason: 'Błąd.' })).withdrawn

    expect([withdrawn('current'), withdrawn('older')]).toEqual([true, false])
  })

  it('a discarded draft is gone', () => {
    expect(evolve(QuestionLifecycleEvent.DraftDiscarded({ revisionId: 'draft' })).draft).toEqual(
      Option.none(),
    )
  })
})
