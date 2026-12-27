import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Link } from '@tanstack/react-router'
import { ChamberLinkItem } from '~admin/features/chambers/components/ChamberLinkItem'
import { ManagedChambersData } from '~admin/features/chambers/components/ManagedChambersData'
import { m } from '~admin/paraglide/messages.js'

export const ProcessIndexSection = () => (
  <section className="app-layout-section max-w-3xl gap-6">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['process.title']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <ManagedChambersData>
      {({ generalChambers }) => (
        <ul className="grid gap-3 sm:grid-cols-2">
          {generalChambers.map(chamber => (
            <ChamberLinkItem
              key={chamber.id}
              title={chamber.shortName}
              link={
                <Link
                  to="/chamber-process/$generalChamberId"
                  params={{ generalChamberId: chamber.id }}
                />
              }
            />
          ))}
        </ul>
      )}
    </ManagedChambersData>
  </section>
)
