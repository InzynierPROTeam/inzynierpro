import type { ChamberOffice } from '@inzpro/api-contracts/modules/exam-calendar/responses'
import { Clock, ExternalLinkIcon, Mail, MapPin, Phone } from 'lucide-react'
import type React from 'react'
import { ExternalLink } from '~platform/components/ExternalLink'

import { getGoogleMapsSearchUrl } from '../utils'
import { ContactGroup } from './ContactGroup'
import { ContactItem } from './ContactItem'

type ChamberOfficeContactsProps = { office: ChamberOffice }

export const ChamberOfficeContacts: React.FC<ChamberOfficeContactsProps> = ({ office }) => (
  <div className="flex flex-col gap-5">
    <ContactGroup title="Adres">
      <ContactItem
        icon={<MapPin />}
        label={office.name}
        link={<ExternalLink href={getGoogleMapsSearchUrl(office.address)} />}
        action={
          <ExternalLinkIcon
            aria-hidden
            className="size-4"
          />
        }
      >
        {office.address}
      </ContactItem>
      {office.openingHours && (
        <ContactItem
          icon={<Clock />}
          label="Godziny otwarcia"
        >
          {office.openingHours}
        </ContactItem>
      )}
    </ContactGroup>
    {office.phones.length > 0 && (
      <ContactGroup title="Telefon">
        {office.phones.map(phone => (
          <ContactItem
            key={phone.value}
            icon={<Phone />}
            label={phone.label}
            link={
              <ExternalLink
                href={`tel:${phone.value.replace(/\s/g, '')}`}
                openInNewTab={false}
              />
            }
          >
            {phone.value}
          </ContactItem>
        ))}
      </ContactGroup>
    )}
    {office.emails.length > 0 && (
      <ContactGroup title="E-mail">
        {office.emails.map(email => (
          <ContactItem
            key={email.value}
            icon={<Mail />}
            label={email.label}
            link={
              <ExternalLink
                href={`mailto:${email.value}`}
                openInNewTab={false}
              />
            }
          >
            {email.value}
          </ContactItem>
        ))}
      </ContactGroup>
    )}
  </div>
)
