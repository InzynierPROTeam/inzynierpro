import { getEditionQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Match } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { editionRouteApi } from '../utils'

type DraftStructureSectionProps = {
  title: string
  fallback: React.ReactNode
  children: React.ReactNode
}

export const DraftStructureSection = ({
  title,
  children,
  fallback,
}: DraftStructureSectionProps) => {
  const params = editionRouteApi.useParams()
  const { session } = staffRouteApi.useRouteContext()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/sources/editions/$editionId', params }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{title}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper fallback={fallback}>
        <SuspenseQuery
          options={getEditionQueryOptions(apiHttpClient, session.user.id, { params })}
          isDataEmpty={() => false}
        >
          {edition =>
            Match.value(edition.publishedAt === null).pipe(
              Match.when(true, () => children),
              Match.when(false, () => <PublishedEdition />),
              Match.exhaustive,
            )
          }
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}

const PublishedEdition = () => <p>{m['sources.published']()}</p>
