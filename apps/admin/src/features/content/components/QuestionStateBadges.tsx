import {
  publishedQuestionState,
  type QuestionState,
  unpublishedQuestionState,
  withdrawnQuestionState,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { Badge } from '@inzpro/ui/components/badge'
import { Match } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { questionStateNames } from '../utils/labels'

type QuestionStateBadgesProps = {
  state: QuestionState
  hasDraft: boolean
}

const stateVariant = (state: QuestionState) =>
  Match.value(state).pipe(
    Match.when(unpublishedQuestionState, () => 'outline' as const),
    Match.when(publishedQuestionState, () => 'secondary' as const),
    Match.when(withdrawnQuestionState, () => 'destructive' as const),
    Match.exhaustive,
  )

export const QuestionStateBadges: React.FC<QuestionStateBadgesProps> = ({ state, hasDraft }) => (
  <div className="flex flex-wrap gap-1">
    <Badge variant={stateVariant(state)}>{questionStateNames[state]()}</Badge>
    {hasDraft && <Badge variant="outline">{m['content.draft']()}</Badge>}
  </div>
)
