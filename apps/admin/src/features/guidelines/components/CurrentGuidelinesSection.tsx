import { contentPublishPermission, hasPermission } from '@inzpro/domain/common/permission'
import { currentGuidelinesQueryOptions } from '@inzpro/queries/modules/editorial-guidelines/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { constFalse } from 'effect/Function'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { GuidelinesEditor } from './GuidelinesEditor'
import { GuidelinesVersionView } from './GuidelinesVersionView'

export const CurrentGuidelinesSection = () => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <section className="app-layout-section gap-6">
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['guidelines.title']()}</SectionHeaderTitle>
          <SectionHeaderDescription>{m['guidelines.description']()}</SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper fallback={<Skeleton className="h-64 w-full rounded-2xl" />}>
        <SuspenseQuery
          options={currentGuidelinesQueryOptions(apiHttpClient, session.user.id)}
          isDataEmpty={constFalse}
        >
          {current => (
            <>
              <div className="rounded-2xl border p-4">
                {current === null ? (
                  <p className="text-muted-foreground text-sm">{m['guidelines.none']()}</p>
                ) : (
                  <GuidelinesVersionView version={current} />
                )}
              </div>
              {hasPermission(session, contentPublishPermission) && (
                <GuidelinesEditor current={current} />
              )}
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
