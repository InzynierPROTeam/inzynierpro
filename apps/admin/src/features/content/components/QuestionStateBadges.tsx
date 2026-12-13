import {
  noQuestionDraft,
  publishedQuestionState,
  type QuestionDraftState,
  type QuestionState,
  unpublishedQuestionState,
  unverifiedQuestionDraft,
  verifiedQuestionDraft,
  withdrawnQuestionState,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { Badge } from '@inzpro/ui/components/badge'
import { Match } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { questionStateNames } from '../utils/labels'

type QuestionStateBadgesProps = {
  state: QuestionState
  children?: React.ReactNode
}

const stateVariant = (state: QuestionState) =>
  Match.value(state).pipe(
    Match.when(unpublishedQuestionState, () => 'outline' as const),
    Match.when(publishedQuestionState, () => 'secondary' as const),
    Match.when(withdrawnQuestionState, () => 'destructive' as const),
    Match.exhaustive,
  )

export const QuestionStateBadges: React.FC<QuestionStateBadgesProps> = ({ state, children }) => (
  <div className="flex flex-wrap gap-1">
    <Badge variant={stateVariant(state)}>{questionStateNames[state]()}</Badge>
    {children}
  </div>
)

export const DraftBadge = () => <Badge variant="outline">{m['content.draft']()}</Badge>

const VerifiedDraftBadge = () => <Badge variant="outline">{m['content.draftVerified']()}</Badge>

type DraftStateBadgeProps = { draftState: QuestionDraftState }

export const DraftStateBadge: React.FC<DraftStateBadgeProps> = ({ draftState }) =>
  Match.value(draftState).pipe(
    Match.when(noQuestionDraft, () => null),
    Match.when(unverifiedQuestionDraft, () => <DraftBadge />),
    Match.when(verifiedQuestionDraft, () => <VerifiedDraftBadge />),
    Match.exhaustive,
  )
