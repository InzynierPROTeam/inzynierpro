import type { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import {
  cosmeticChange,
  initialRevision,
  type RecordedChangeKind,
  type RevisionChangeKind,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { Data, type DateTime, Effect, Option } from 'effect'

import {
  DraftVerificationMismatch,
  MismatchedChangeKind,
  StaleDraft,
  UnavailableQuestionReference,
  UnlocatedQuestionReference,
  UnverifiedDraft,
  UnwithdrawableRevision,
} from './LearningContentErrors.js'
import type { DraftVerification, EssentialReference } from './QuestionDraft.js'
import type { QuestionLifecycle, RevisionPublication } from './QuestionLifecycle.js'
import { QuestionLifecycleEvent } from './QuestionLifecycleEvent.js'
import * as VerificationPolicy from './VerificationPolicy.js'

type ExpectedDraft<RevisionId> = {
  readonly revisionId: RevisionId
  readonly version: QuestionDraftVersion
}

export type QuestionLifecycleCommand<RevisionId> = Data.TaggedEnum<{
  OpenDraft: {}
  SaveDraft: ExpectedDraft<RevisionId>
  VerifyDraft: ExpectedDraft<RevisionId> & {
    readonly verification: DraftVerification
    readonly essential: ReadonlyArray<EssentialReference>
    readonly verifierId: UserId
    readonly at: DateTime.Utc
  }
  PublishDraft: ExpectedDraft<RevisionId> & {
    readonly changeKind: Option.Option<RevisionChangeKind>
  }
  DiscardDraft: ExpectedDraft<RevisionId>
  WithdrawCurrentRevision: { readonly revisionId: RevisionId; readonly reason: string }
  WithdrawPublishedRevision: {
    readonly revision: Option.Option<RevisionPublication>
    readonly revisionId: RevisionId
    readonly reason: string
  }
}>

interface QuestionLifecycleCommandDefinition extends Data.TaggedEnum.WithGenerics<1> {
  readonly taggedEnum: QuestionLifecycleCommand<this['A']>
}

export const QuestionLifecycleCommand = Data.taggedEnum<QuestionLifecycleCommandDefinition>()

type CommandOf<RevisionId, Tag extends keyof Decisions<RevisionId>> = Extract<
  QuestionLifecycleCommand<RevisionId>,
  { readonly _tag: Tag }
>

type Events<RevisionId> = ReadonlyArray<QuestionLifecycleEvent<RevisionId>>

type EventOf<RevisionId, Tag extends QuestionLifecycleEvent<RevisionId>['_tag']> = Extract<
  QuestionLifecycleEvent<RevisionId>,
  { readonly _tag: Tag }
>

type Decisions<RevisionId> = {
  readonly OpenDraft: {
    readonly events: readonly [EventOf<RevisionId, 'DraftOpened' | 'DraftResumed'>]
    readonly refusal: never
  }
  readonly SaveDraft: {
    readonly events: Events<RevisionId>
    readonly refusal: StaleDraft
  }
  readonly VerifyDraft: {
    readonly events: readonly [EventOf<RevisionId, 'DraftVerified'>]
    readonly refusal:
      | StaleDraft
      | DraftVerificationMismatch
      | UnlocatedQuestionReference
      | UnavailableQuestionReference
  }
  readonly PublishDraft: {
    readonly events: readonly [EventOf<RevisionId, 'RevisionPublished'>]
    readonly refusal: StaleDraft | UnverifiedDraft | MismatchedChangeKind
  }
  readonly DiscardDraft: {
    readonly events: Events<RevisionId>
    readonly refusal: StaleDraft
  }
  readonly WithdrawCurrentRevision: {
    readonly events: Events<RevisionId>
    readonly refusal: UnwithdrawableRevision
  }
  readonly WithdrawPublishedRevision: {
    readonly events: Events<RevisionId>
    readonly refusal: UnwithdrawableRevision
  }
}

type Decision<RevisionId, Tag extends keyof Decisions<RevisionId>> = Effect.Effect<
  Decisions<RevisionId>[Tag]['events'],
  Decisions<RevisionId>[Tag]['refusal']
>

type Deciders = {
  readonly [Tag in keyof Decisions<unknown>]: <RevisionId>(
    state: QuestionLifecycle<RevisionId>,
    command: CommandOf<RevisionId, Tag>,
  ) => Decision<RevisionId, Tag>
}

const openDraftOf = Effect.fnUntraced(function* <RevisionId>(
  state: QuestionLifecycle<RevisionId>,
  expected: ExpectedDraft<RevisionId>,
) {
  const draft = Option.filter(
    state.draft,
    open => open.revisionId === expected.revisionId && open.version === expected.version,
  )

  if (Option.isNone(draft)) {
    return yield* new StaleDraft()
  }

  return draft.value
})

const withdrawal = <RevisionId>(withdrawable: boolean, revisionId: RevisionId, reason: string) =>
  withdrawable
    ? Effect.succeed([QuestionLifecycleEvent.RevisionWithdrawn({ revisionId, reason })])
    : Effect.fail(new UnwithdrawableRevision())

const deciders: Deciders = {
  OpenDraft: state =>
    Effect.succeed([
      Option.match(state.draft, {
        onNone: () =>
          QuestionLifecycleEvent.DraftOpened({ sourceRevisionId: state.currentRevisionId }),
        onSome: ({ revisionId, version }) =>
          QuestionLifecycleEvent.DraftResumed({ draft: { revisionId, version } }),
      }),
    ]),
  SaveDraft: (state, command) =>
    openDraftOf(state, command).pipe(
      Effect.as([QuestionLifecycleEvent.DraftSaved({ revisionId: command.revisionId })]),
    ),
  VerifyDraft: Effect.fnUntraced(function* (state, command) {
    yield* openDraftOf(state, command)

    const { verification, essential } = command

    if (!VerificationPolicy.coversEssentialReferences(verification, essential)) {
      return yield* new DraftVerificationMismatch()
    }

    if (!VerificationPolicy.locatesEssentialReferences(essential)) {
      return yield* new UnlocatedQuestionReference()
    }

    if (!VerificationPolicy.checksCurrentEditions(verification, essential)) {
      return yield* new UnavailableQuestionReference()
    }

    return [
      QuestionLifecycleEvent.DraftVerified({
        revisionId: command.revisionId,
        references: VerificationPolicy.checkedReferences(verification),
        verifierId: command.verifierId,
        verifiedAt: command.at,
        expertReasoning: VerificationPolicy.expertReasoning(verification),
      }),
    ]
  }),
  PublishDraft: Effect.fnUntraced(function* (state, command) {
    const draft = yield* openDraftOf(state, command)

    if (!draft.verified) {
      return yield* new UnverifiedDraft()
    }

    if (state.published !== Option.isSome(command.changeKind)) {
      return yield* new MismatchedChangeKind()
    }

    const changeKind = Option.getOrElse(
      command.changeKind,
      (): RecordedChangeKind => initialRevision,
    )

    return [
      QuestionLifecycleEvent.RevisionPublished({
        revisionId: command.revisionId,
        changeKind,
      }),
    ]
  }),
  DiscardDraft: (state, command) =>
    openDraftOf(state, command).pipe(
      Effect.as([
        state.published
          ? QuestionLifecycleEvent.DraftDiscarded({ revisionId: command.revisionId })
          : QuestionLifecycleEvent.QuestionRemoved(),
      ]),
    ),
  WithdrawCurrentRevision: (state, { revisionId, reason }) =>
    withdrawal(
      state.currentRevisionId === revisionId && state.published && !state.withdrawn,
      revisionId,
      reason,
    ),
  WithdrawPublishedRevision: (_, { revision, revisionId, reason }) =>
    withdrawal(
      Option.exists(revision, ({ published, withdrawn }) => published && !withdrawn),
      revisionId,
      reason,
    ),
}

export const decide = Effect.fn('LearningContent.QuestionLifecycleDecider.decide')(<
  RevisionId,
  Tag extends keyof Decisions<RevisionId>,
>(
  state: QuestionLifecycle<RevisionId>,
  command: CommandOf<RevisionId, Tag> & { readonly _tag: Tag },
): Decision<RevisionId, Tag> => {
  // SAFETY: deciders is keyed by command tag, so the entry for this tag accepts this command.
  const decider = deciders[command._tag] as Deciders[Tag]

  return decider(state, command)
})

export const evolve = <RevisionId>(
  state: QuestionLifecycle<RevisionId>,
  event: QuestionLifecycleEvent<RevisionId>,
): QuestionLifecycle<RevisionId> =>
  QuestionLifecycleEvent.$match(event, {
    DraftOpened: () => state,
    DraftResumed: () => state,
    DraftSaved: () => ({
      ...state,
      draft: Option.map(state.draft, draft => ({
        ...draft,
        version: QuestionDraftVersion.make(draft.version + 1),
        verified: false,
      })),
    }),
    DraftVerified: () => ({
      ...state,
      draft: Option.map(state.draft, draft => ({ ...draft, verified: true })),
    }),
    RevisionPublished: published => ({
      ...state,
      currentRevisionId: published.revisionId,
      substantiveRevisionId:
        published.changeKind === cosmeticChange
          ? state.substantiveRevisionId
          : published.revisionId,
      published: true,
      withdrawn: false,
      draft: Option.none(),
    }),
    DraftDiscarded: () => ({ ...state, draft: Option.none() }),
    QuestionRemoved: () => state,
    RevisionWithdrawn: ({ revisionId }) =>
      revisionId === state.currentRevisionId ? { ...state, withdrawn: true } : state,
  })
