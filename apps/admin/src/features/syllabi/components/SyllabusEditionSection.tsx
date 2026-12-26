import { getSyllabusEditionQueryOptions } from '@inzpro/queries/modules/admin-syllabi/queries'
import { getSyllabusOptionsQueryOptions } from '@inzpro/queries/modules/admin-syllabi/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { BackLink } from '~admin/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { syllabusEditionRouteApi } from '../utils'
import { EditionHeader } from './EditionHeader'
import { EditionPdf } from './EditionPdf'
import { InterpretationForm } from './InterpretationForm'

export const SyllabusEditionSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = syllabusEditionRouteApi.useParams()
  const editionOptions = getSyllabusEditionQueryOptions(apiHttpClient, session.user.id, { params })

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/syllabi' }} />
      <SuspenseQueryWrapper fallback={<Skeleton className="h-96 w-full" />}>
        <SuspenseQuery
          options={editionOptions}
          isDataEmpty={() => false}
        >
          {details => (
            <>
              <EditionHeader details={details} />
              <div className="grid min-w-0 items-start gap-6 xl:grid-cols-2">
                <EditionPdf url={details.pdf.url} />
                <SuspenseQueryWrapper fallback={<Skeleton className="h-96 w-full" />}>
                  <SuspenseQuery
                    options={getSyllabusOptionsQueryOptions(apiHttpClient, session.user.id)}
                    isDataEmpty={() => false}
                  >
                    {options => (
                      <InterpretationForm
                        key={details.interpretation?.version ?? 0}
                        details={details}
                        paths={options.paths.filter(
                          path => path.generalChamberId === details.series.generalChamberId,
                        )}
                      />
                    )}
                  </SuspenseQuery>
                </SuspenseQueryWrapper>
              </div>
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
