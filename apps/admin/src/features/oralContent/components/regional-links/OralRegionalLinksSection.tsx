import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { OralQuestionBoundary } from '../OralQuestionBoundary'
import { AddRegionalLinkDialog } from './AddRegionalLinkDialog'
import { OralRegionalLinks, OralRegionalLinksSkeleton } from './OralRegionalLinks'

export const OralRegionalLinksSection = () => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <section
      aria-labelledby="oral-question-regional-links"
      className="app-layout-section gap-4 has-[>header:only-child]:hidden"
    >
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle id="oral-question-regional-links">
            {m['oralContent.regionalLinks']()}
          </SectionHeaderTitle>
        </SectionHeaderContent>
        {hasPermission(session, contentEditPermission) && (
          <SectionHeaderActions>
            <AddRegionalLinkDialog />
          </SectionHeaderActions>
        )}
      </SectionHeader>
      <OralQuestionBoundary fallback={<OralRegionalLinksSkeleton />}>
        <OralRegionalLinks />
      </OralQuestionBoundary>
    </section>
  )
}
