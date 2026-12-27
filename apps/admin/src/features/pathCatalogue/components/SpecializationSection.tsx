import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { joinWithDivider } from '@inzpro/utils/string'
import { BackLink } from '~admin/components/BackLink'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { m } from '~admin/paraglide/messages.js'

import { editSpecialization } from '../actions'
import { specializationRouteApi } from '../utils'
import { CatalogueEntryForm } from './CatalogueEntryForm'
import { ManagedCatalogue } from './ManagedCatalogue'

export const SpecializationSection = () => {
  const { specializationId } = specializationRouteApi.useParams()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/specializations' }} />
      <ManagedCatalogue>
        {catalogue => {
          const entry = catalogue.specializations.find(({ id }) => id === specializationId)

          return entry ? (
            <>
              <SectionHeader>
                <SectionHeaderContent>
                  <SectionHeaderTitle
                    className="wrap-anywhere"
                    render={<h1 />}
                  >
                    {entry.name}
                  </SectionHeaderTitle>
                  <SectionHeaderDescription>
                    {joinWithDivider([
                      entry.code,
                      catalogue.chambers.find(({ id }) => id === entry.generalChamberId)?.shortName,
                    ])}
                  </SectionHeaderDescription>
                </SectionHeaderContent>
              </SectionHeader>
              <CatalogueEntryForm
                key={entry.id}
                name={entry.name}
                description={entry.description}
                save={payload =>
                  editSpecialization({ params: { specializationId: entry.id }, payload })
                }
              />
            </>
          ) : (
            <EmptyMessage title={m['pathCatalogue.notFound']()} />
          )
        }}
      </ManagedCatalogue>
    </section>
  )
}
