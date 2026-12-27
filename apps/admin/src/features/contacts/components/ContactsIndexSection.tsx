import {
  districtChamberOwner,
  generalChamberOwner,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Link } from '@tanstack/react-router'
import { ChamberLinkItem } from '~admin/features/chambers/components/ChamberLinkItem'
import { ManagedChambersData } from '~admin/features/chambers/components/ManagedChambersData'
import { m } from '~admin/paraglide/messages.js'

export const ContactsIndexSection = () => (
  <section className="app-layout-section max-w-3xl gap-6">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['contacts.title']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <ManagedChambersData>
      {({ generalChambers, districtChambers }) => (
        <div className="flex min-w-0 flex-col gap-6">
          <ul className="grid gap-3 sm:grid-cols-2">
            {generalChambers.map(chamber => (
              <ChamberLinkItem
                key={chamber.id}
                title={chamber.shortName}
                link={
                  <Link
                    to="/chamber-contacts/$ownerKind/$ownerId"
                    params={{ ownerKind: generalChamberOwner, ownerId: chamber.id }}
                  />
                }
              />
            ))}
          </ul>
          <h2 className="text-lg font-medium">{m['chambers.title']()}</h2>
          <ul className="flex min-w-0 flex-col gap-3">
            {districtChambers.map(chamber => (
              <ChamberLinkItem
                key={chamber.id}
                title={chamber.shortName}
                description={chamber.name}
                link={
                  <Link
                    to="/chamber-contacts/$ownerKind/$ownerId"
                    params={{ ownerKind: districtChamberOwner, ownerId: chamber.id }}
                  />
                }
              />
            ))}
          </ul>
        </div>
      )}
    </ManagedChambersData>
  </section>
)
