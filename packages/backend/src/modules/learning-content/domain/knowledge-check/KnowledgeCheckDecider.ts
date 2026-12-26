import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import { Data, Effect, Option } from 'effect'

import {
  StaleDraft,
  UnavailableKnowledgeCheckBasis,
  UnreapprovableKnowledgeCheck,
  UnwithdrawableRevision,
} from '../LearningContentErrors.js'
import type { RevisionPublication } from '../QuestionLifecycle.js'
import type { KnowledgeCheck, KnowledgeCheckBasis, KnowledgeCheckDraft } from './KnowledgeCheck.js'
import { KnowledgeCheckEvent } from './KnowledgeCheckEvent.js'

type Offered = {
  readonly basis: KnowledgeCheckBasis
  readonly oralRevisionId: OralRevisionId
}

export type KnowledgeCheckCommand = Data.TaggedEnum<{
  Create: Offered
  OpenDraft: { readonly check: KnowledgeCheck; readonly basis: KnowledgeCheckBasis }
  SaveDraft: KnowledgeCheckDraft & { readonly basis: KnowledgeCheckBasis }
  PublishDraft: KnowledgeCheckDraft & Offered
  DiscardDraft: KnowledgeCheckDraft
  Withdraw: Pick<KnowledgeCheckDraft, 'revisionId'> & {
    readonly revision: Option.Option<RevisionPublication>
    readonly reason: string
  }
  Reapprove: Pick<KnowledgeCheckDraft, 'revisionId'> & Offered
}>

export const KnowledgeCheckCommand = Data.taggedEnum<KnowledgeCheckCommand>()

type CommandOf<Tag extends keyof Decisions> = Extract<KnowledgeCheckCommand, { readonly _tag: Tag }>

type Events = ReadonlyArray<KnowledgeCheckEvent>

type Decisions = {
  readonly Create: {
    readonly events: Events
    readonly refusal: UnavailableKnowledgeCheckBasis
  }
  readonly OpenDraft: {
    readonly events: readonly [
      Extract<KnowledgeCheckEvent, { readonly _tag: 'DraftOpened' | 'DraftResumed' }>,
    ]
    readonly refusal: never
  }
  readonly SaveDraft: {
    readonly events: Events
    readonly refusal: StaleDraft
  }
  readonly PublishDraft: {
    readonly events: Events
    readonly refusal: StaleDraft | UnavailableKnowledgeCheckBasis
  }
  readonly DiscardDraft: {
    readonly events: Events
    readonly refusal: StaleDraft
  }
  readonly Withdraw: {
    readonly events: Events
    readonly refusal: UnwithdrawableRevision
  }
  readonly Reapprove: {
    readonly events: Events
    readonly refusal: UnreapprovableKnowledgeCheck | UnavailableKnowledgeCheckBasis
  }
}

type Decision<Tag extends keyof Decisions> = Effect.Effect<
  Decisions[Tag]['events'],
  Decisions[Tag]['refusal']
>

type Deciders = {
  readonly [Tag in keyof Decisions]: (
    check: Option.Option<KnowledgeCheck>,
    command: CommandOf<Tag>,
  ) => Decision<Tag>
}

const requireOfferableBasis = ({ basis, oralRevisionId }: Offered) =>
  basis.published && !basis.withdrawn && basis.currentRevisionId === oralRevisionId
    ? Effect.void
    : Effect.fail(new UnavailableKnowledgeCheckBasis())

const requireOpenDraft = (check: Option.Option<KnowledgeCheck>, expected: KnowledgeCheckDraft) =>
  check.pipe(
    Option.flatMap(({ draft }) => draft),
    Option.exists(
      draft => draft.revisionId === expected.revisionId && draft.version === expected.version,
    ),
  )
    ? Effect.void
    : Effect.fail(new StaleDraft())

const deciders: Deciders = {
  Create: (_, command) =>
    requireOfferableBasis(command).pipe(
      Effect.as([KnowledgeCheckEvent.CheckCreated({ oralRevisionId: command.oralRevisionId })]),
    ),
  OpenDraft: (_, { check, basis }) =>
    Effect.succeed([
      Option.match(check.draft, {
        onNone: () =>
          KnowledgeCheckEvent.DraftOpened({
            sourceRevisionId: check.currentRevisionId,
            oralRevisionId: basis.currentRevisionId,
          }),
        onSome: draft => KnowledgeCheckEvent.DraftResumed({ draft }),
      }),
    ]),
  SaveDraft: (check, command) =>
    requireOpenDraft(check, command).pipe(
      Effect.as([
        KnowledgeCheckEvent.DraftSaved({
          revisionId: command.revisionId,
          oralRevisionId: command.basis.currentRevisionId,
        }),
      ]),
    ),
  PublishDraft: (check, command) =>
    requireOpenDraft(check, command).pipe(
      Effect.andThen(requireOfferableBasis(command)),
      Effect.as([
        KnowledgeCheckEvent.RevisionPublished({
          revisionId: command.revisionId,
          oralRevisionId: command.oralRevisionId,
        }),
      ]),
    ),
  DiscardDraft: (check, command) =>
    requireOpenDraft(check, command).pipe(
      Effect.as([
        Option.exists(check, ({ published }) => published)
          ? KnowledgeCheckEvent.DraftDiscarded({ revisionId: command.revisionId })
          : KnowledgeCheckEvent.CheckRemoved(),
      ]),
    ),
  Withdraw: (_, { revision, revisionId, reason }) =>
    Option.exists(revision, ({ published, withdrawn }) => published && !withdrawn)
      ? Effect.succeed([KnowledgeCheckEvent.RevisionWithdrawn({ revisionId, reason })])
      : Effect.fail(new UnwithdrawableRevision()),
  Reapprove: Effect.fnUntraced(function* (check, command) {
    const awaitsReapproval = Option.exists(
      check,
      ({ published, withdrawn, outdated, draft, currentRevisionId }) =>
        published &&
        !withdrawn &&
        outdated &&
        Option.isNone(draft) &&
        currentRevisionId === command.revisionId,
    )

    if (!awaitsReapproval) {
      return yield* new UnreapprovableKnowledgeCheck()
    }

    yield* requireOfferableBasis(command)

    return [
      KnowledgeCheckEvent.CheckReapproved({
        sourceRevisionId: command.revisionId,
        oralRevisionId: command.oralRevisionId,
      }),
    ]
  }),
}

export const decide = Effect.fn('LearningContent.KnowledgeCheckDecider.decide')(<
  Tag extends keyof Decisions,
>(
  check: Option.Option<KnowledgeCheck>,
  command: CommandOf<Tag> & { readonly _tag: Tag },
): Decision<Tag> => {
  const decider: Deciders[Tag] = deciders[command._tag]

  return decider(check, command)
})

export const evolve = (check: KnowledgeCheck, event: KnowledgeCheckEvent): KnowledgeCheck =>
  KnowledgeCheckEvent.$match(event, {
    CheckCreated: () => check,
    DraftOpened: () => check,
    DraftResumed: () => check,
    DraftSaved: () => ({
      ...check,
      draft: Option.map(check.draft, draft => ({
        ...draft,
        version: QuestionDraftVersion.make(draft.version + 1),
      })),
    }),
    RevisionPublished: ({ revisionId }) => ({
      ...check,
      currentRevisionId: revisionId,
      published: true,
      withdrawn: false,
      outdated: false,
      draft: Option.none(),
    }),
    DraftDiscarded: () => ({ ...check, draft: Option.none() }),
    CheckRemoved: () => check,
    RevisionWithdrawn: ({ revisionId }) =>
      revisionId === check.currentRevisionId ? { ...check, withdrawn: true } : check,
    CheckReapproved: () => ({ ...check, outdated: false }),
  })
