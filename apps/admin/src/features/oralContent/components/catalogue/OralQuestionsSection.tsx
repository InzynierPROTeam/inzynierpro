import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { OralCatalogueFilters } from './OralCatalogueFilters'
import { OralQuestionsTable } from './OralQuestionsTable'

export const OralQuestionsSection = () => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <section className="app-layout-section gap-8">
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['oralContent.questions']()}</SectionHeaderTitle>
        </SectionHeaderContent>
        {hasPermission(session, contentEditPermission) && (
          <SectionHeaderActions>
            <Button render={<Link to="/content/oral-questions/add" />}>
              <Plus />
              {m['content.add']()}
            </Button>
          </SectionHeaderActions>
        )}
      </SectionHeader>
      <div className="flex min-w-0 flex-col gap-4">
        <OralCatalogueFilters />
        <OralQuestionsTable />
      </div>
    </section>
  )
}
