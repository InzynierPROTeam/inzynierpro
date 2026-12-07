import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@inzpro/ui/components/accordion'
import type React from 'react'

import type { ChamberDetails } from '../utils'
import { ChamberCardSubsection } from './ChamberCardSubsection'
import { ChamberOfficeContacts } from './ChamberOfficeContacts'
import { ContactGroupTitle } from './ContactGroup'

type ChamberOfficesProps = {
  primaryOffice: NonNullable<ChamberDetails['primaryOffice']>
  otherOffices: ChamberDetails['otherOffices']
}

export const ChamberOffices: React.FC<ChamberOfficesProps> = ({ primaryOffice, otherOffices }) => (
  <ChamberCardSubsection title="Kontakt">
    <ChamberOfficeContacts office={primaryOffice} />
    {otherOffices.length > 0 && (
      <div className="flex flex-col">
        <ContactGroupTitle>Pozostałe oddziały</ContactGroupTitle>
        <Accordion>
          {otherOffices.map(office => (
            <AccordionItem
              key={office.id}
              value={office.id}
            >
              <AccordionTrigger>{office.name}</AccordionTrigger>
              <AccordionContent>
                <ChamberOfficeContacts office={office} />
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    )}
  </ChamberCardSubsection>
)
