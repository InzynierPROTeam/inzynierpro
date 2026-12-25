import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import { Data, Effect, Option } from 'effect'

import type { KnowledgeCheck, KnowledgeCheckBasis, KnowledgeCheckDraft } from './KnowledgeCheck.js'
import { KnowledgeCheckEvent } from './KnowledgeCheckEvent.js'
import {
  StaleDraft,
  UnavailableKnowledgeCheckBasis,
  UnreapprovableKnowledgeCheck,
  UnwithdrawableRevision,
} from './LearningContentErrors.js'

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
  Withdraw: Pick<KnowledgeCheckDraft, 'revisionId'> & { readonly reason: string }
  Reapprove: Pick<KnowledgeCheckDraft, 'revisionId'> & Offered
}>

export const KnowledgeCheckCommand = Data.taggedEnum<KnowledgeCheckCommand>()

type CommandOf<Tag extends keyof Decisions> = Extract<KnowledgeCheckCommand, { readonly _tag: Tag }>

type Events = ReadonlyArray<KnowledgeCheckEvent>

type Decisions = {
  readonly Create: Effect.Effect<Events, UnavailableKnowledgeCheckBasis>
  readonly OpenDraft: Effect.Effect<
    readonly [Extract<KnowledgeCheckEvent, { readonly _tag: 'DraftOpened' | 'DraftResumed' }>]
  >
  readonly SaveDraft: Effect.Effect<Events, StaleDraft>
  readonly PublishDraft: Effect.Effect<Events, StaleDraft | UnavailableKnowledgeCheckBasis>
  readonly DiscardDraft: Effect.Effect<Events, StaleDraft>
  readonly Withdraw: Effect.Effect<Events, UnwithdrawableRevision>
  readonly Reapprove: Effect.Effect<
    Events,
    UnreapprovableKnowledgeCheck | UnavailableKnowledgeCheckBasis
  >
}

type Deciders = {
  readonly [Tag in keyof Decisions]: (
    check: Option.Option<KnowledgeCheck>,
    command: CommandOf<Tag>,
  ) => Decisions[Tag]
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
  Withdraw: (check, { revisionId, reason }) =>
    Option.exists(
      check,
      ({ currentRevisionId, published, withdrawn }) =>
        currentRevisionId === revisionId && published && !withdrawn,
    )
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

export const decide = <Tag extends keyof Decisions>(
  check: Option.Option<KnowledgeCheck>,
  command: CommandOf<Tag> & { readonly _tag: Tag },
): Decisions[Tag] => {
  const decider: Deciders[Tag] = deciders[command._tag]

  return decider(check, command)
}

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
    RevisionWithdrawn: () => ({ ...check, withdrawn: true }),
    CheckReapproved: () => ({ ...check, outdated: false }),
  })
