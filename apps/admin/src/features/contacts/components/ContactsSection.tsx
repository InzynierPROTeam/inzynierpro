import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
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
      <BackLink fallback={{ to: '/chamber-contacts' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['contacts.title']()}</SectionHeaderTitle>
          <ManagedChambersData fallback={<Skeleton className="h-6 w-24" />}>
            {chambers => (
              <SectionHeaderDescription>
                {
                  [...chambers.generalChambers, ...chambers.districtChambers].find(
                    ({ id }) => id === params.ownerId,
                  )?.shortName
                }
              </SectionHeaderDescription>
            )}
          </ManagedChambersData>
        </SectionHeaderContent>
      </SectionHeader>
      <CheckChamberContacts />
      <OfficesSection />
      <WebsitesSection />
    </section>
  )
}
