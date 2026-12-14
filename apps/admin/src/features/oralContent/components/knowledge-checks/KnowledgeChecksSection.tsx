import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { AddKnowledgeCheckLink } from '~admin/features/oralKnowledgeCheck/components/AddKnowledgeCheckLink'
import {
  KnowledgeChecks,
  KnowledgeChecksSkeleton,
} from '~admin/features/oralKnowledgeCheck/components/KnowledgeChecks'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { OralQuestionBoundary } from '../OralQuestionBoundary'

export const KnowledgeChecksSection = () => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <section
      aria-labelledby="oral-question-knowledge-checks"
      className="app-layout-section gap-4 has-[>header:only-child]:hidden"
    >
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle id="oral-question-knowledge-checks">
            {m['knowledgeCheckContent.title']()}
          </SectionHeaderTitle>
        </SectionHeaderContent>
        {hasPermission(session, contentEditPermission) && (
          <SectionHeaderActions className="empty:hidden">
            <OralQuestionBoundary fallback={null}>
              <AddKnowledgeCheckLink />
            </OralQuestionBoundary>
          </SectionHeaderActions>
        )}
      </SectionHeader>
      <OralQuestionBoundary fallback={<KnowledgeChecksSkeleton />}>
        <KnowledgeChecks />
      </OralQuestionBoundary>
    </section>
  )
}
