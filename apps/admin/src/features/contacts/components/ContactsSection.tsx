import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~admin/components/BackLink'
import { ManagedChambersData } from '~admin/features/chambers/components/ManagedChambersData'
import { m } from '~admin/paraglide/messages.js'

import { contactsRouteApi } from '../utils'
import { CheckChamberContacts } from './CheckChamberContacts'
import { OfficesSection } from './OfficesSection'
import { WebsitesSection } from './WebsitesSection'

export const ContactsSection = () => {
  const params = contactsRouteApi.useParams()

  return (
    <section className="app-layout-section max-w-3xl gap-6">
      <BackLink fallback={{ to: '/chambers' }} />
      <ManagedChambersData>
        {chambers => {
          const owners = [...chambers.generalChambers, ...chambers.districtChambers]
          const owner = owners.find(({ id }) => id === params.ownerId)

          return (
            <SectionHeader>
              <SectionHeaderContent>
                <SectionHeaderTitle render={<h1 />}>{m['contacts.title']()}</SectionHeaderTitle>
                <SectionHeaderDescription>{owner?.shortName}</SectionHeaderDescription>
              </SectionHeaderContent>
            </SectionHeader>
          )
        }}
      </ManagedChambersData>
      <CheckChamberContacts params={params} />
      <OfficesSection />
      <WebsitesSection />
    </section>
  )
}
