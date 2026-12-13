import type { OralQuestionDetails } from '@inzpro/api-contracts/modules/oral-content/responses'
import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import { Badge } from '@inzpro/ui/components/badge'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import {
  DraftBadge,
  QuestionStateBadges,
} from '~admin/features/content/components/QuestionStateBadges'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { OpenOralDraftButton } from './OpenOralDraftButton'

type OralQuestionProfileProps = { question: OralQuestionDetails }

export const OralQuestionProfile: React.FC<OralQuestionProfileProps> = ({ question }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['oralContent.question']()}</SectionHeaderTitle>
        <QuestionStateBadges state={question.state}>
          {question.draft !== null && <DraftBadge />}
          <Badge variant="outline">{question.category.name}</Badge>
          <Badge variant="outline">
            {m['oralContent.positionLabel']({ position: question.position })}
          </Badge>
          {question.knowledgeChecksToReapprove > 0 && (
            <Badge variant="secondary">
              {m['oralContent.checksToReapprove']({ count: question.knowledgeChecksToReapprove })}
            </Badge>
          )}
        </QuestionStateBadges>
      </SectionHeaderContent>
      {question.draft === null && hasPermission(session, contentEditPermission) && (
        <SectionHeaderActions>
          <OpenOralDraftButton />
        </SectionHeaderActions>
      )}
    </SectionHeader>
  )
}

export const OralQuestionProfileSkeleton = () => (
  <SectionHeader>
    <SectionHeaderContent>
      <Skeleton className="h-6 w-48 max-w-full" />
      <Skeleton className="h-5 w-80 max-w-full rounded-4xl" />
    </SectionHeaderContent>
  </SectionHeader>
)
