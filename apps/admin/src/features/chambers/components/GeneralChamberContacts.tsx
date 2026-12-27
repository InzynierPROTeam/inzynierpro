import { generalChamberOwner } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { Button } from '@inzpro/ui/components/button'
import { Link } from '@tanstack/react-router'
import { m } from '~admin/paraglide/messages.js'

import { ManagedChambersData } from './ManagedChambersData'

export const GeneralChamberContacts = () => (
  <ManagedChambersData>
    {({ generalChambers }) => (
      <ul className="flex flex-wrap gap-2">
        {generalChambers.map(chamber => (
          <li key={chamber.id}>
            <Button
              variant="outline"
              render={
                <Link
                  to="/chambers/contacts/$ownerKind/$ownerId"
                  params={{ ownerKind: generalChamberOwner, ownerId: chamber.id }}
                />
              }
            >
              {m['contacts.ofChamber']({ name: chamber.shortName })}
            </Button>
          </li>
        ))}
      </ul>
    )}
  </ManagedChambersData>
)
