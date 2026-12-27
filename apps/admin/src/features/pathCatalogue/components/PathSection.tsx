import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { joinWithDivider } from '@inzpro/utils/string'
import { BackLink } from '~admin/components/BackLink'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { m } from '~admin/paraglide/messages.js'

import { pathRouteApi } from '../utils'
import { ManagedCatalogue } from './ManagedCatalogue'
import { PathPublication } from './PathPublication'
import { PathStatus } from './PathStatus'

export const PathSection = () => {
  const { pathId } = pathRouteApi.useParams()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/path-catalogue' }} />
      <ManagedCatalogue>
        {catalogue => {
          const path = catalogue.paths.find(({ id }) => id === pathId)

          return path ? (
            <SectionHeader>
              <SectionHeaderContent>
                <SectionHeaderTitle
                  className="wrap-anywhere"
                  render={<h1 />}
                >
                  {path.name}
                </SectionHeaderTitle>
                <SectionHeaderDescription>
                  {joinWithDivider([
                    catalogue.specializations.find(({ id }) => id === path.specializationId)?.name,
                    catalogue.kinds.find(({ id }) => id === path.qualificationKindId)?.name,
                    catalogue.scopes.find(({ id }) => id === path.qualificationScopeId)?.name,
                  ])}
                </SectionHeaderDescription>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <PathStatus published={path.published} />
                  <p className="text-muted-foreground text-sm">
                    {m['pathCatalogue.assignments']({ count: path.assignmentCount })}
                  </p>
                </div>
              </SectionHeaderContent>
              <SectionHeaderActions>
                <PathPublication path={path} />
              </SectionHeaderActions>
            </SectionHeader>
          ) : (
            <EmptyMessage title={m['pathCatalogue.notFound']()} />
          )
        }}
      </ManagedCatalogue>
    </section>
  )
}
