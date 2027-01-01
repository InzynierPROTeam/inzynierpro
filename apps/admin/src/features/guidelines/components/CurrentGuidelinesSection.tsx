import { contentPublishPermission, hasPermission } from '@inzpro/domain/common/permission'
import { generalGuidelines, guidelinesKinds } from '@inzpro/domain/modules/guidelines/guidelines'
import { currentGuidelinesQueryOptions } from '@inzpro/queries/modules/editorial-guidelines/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Link } from '@tanstack/react-router'
import { constFalse } from 'effect/Function'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { guidelinesKindLabel } from '~admin/features/content/utils/labels'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { guidelinesRouteApi } from '../utils'
import { GuidelinesEditor } from './GuidelinesEditor'
import { GuidelinesVersionView } from './GuidelinesVersionView'

export const CurrentGuidelinesSection = () => {
  const kind = guidelinesRouteApi.useSearch().kind ?? generalGuidelines
  const { session } = staffRouteApi.useRouteContext()

  return (
    <section className="app-layout-section gap-6">
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['guidelines.title']()}</SectionHeaderTitle>
          <SectionHeaderDescription>{m['guidelines.description']()}</SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
      <nav
        aria-label={m['guidelines.title']()}
        className="flex flex-wrap gap-1 border-b pb-2"
      >
        {guidelinesKinds.map(value => (
          <Link
            key={value}
            to="/editorial-guidelines"
            search={{ kind: value }}
            resetScroll={false}
            activeOptions={{ exact: true }}
            aria-current={kind === value ? 'page' : undefined}
            className="hover:bg-muted aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground rounded-lg px-3 py-2 text-sm font-medium"
          >
            {guidelinesKindLabel[value]()}
          </Link>
        ))}
      </nav>
      <SuspenseQueryWrapper fallback={<Skeleton className="h-64 w-full rounded-2xl" />}>
        <SuspenseQuery
          options={currentGuidelinesQueryOptions(apiHttpClient, session.user.id, {
            params: { kind },
          })}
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
