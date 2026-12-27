import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~admin/components/BackLink'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { m } from '~admin/paraglide/messages.js'

import { editQualificationKind } from '../actions'
import { kindRouteApi } from '../utils'
import { CatalogueEntryForm } from './CatalogueEntryForm'
import { ManagedCatalogue } from './ManagedCatalogue'

export const KindSection = () => {
  const { kindId } = kindRouteApi.useParams()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/qualification-kinds' }} />
      <ManagedCatalogue>
        {catalogue => {
          const entry = catalogue.kinds.find(({ id }) => id === kindId)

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
                  <SectionHeaderDescription>{entry.code}</SectionHeaderDescription>
                </SectionHeaderContent>
              </SectionHeader>
              <CatalogueEntryForm
                key={entry.id}
                name={entry.name}
                save={({ name }) =>
                  editQualificationKind({ params: { kindId: entry.id }, payload: { name } })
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
