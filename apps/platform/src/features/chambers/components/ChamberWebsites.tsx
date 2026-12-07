import type { ChamberWebsite } from '@inzpro/api-contracts/modules/exam-calendar/responses'
import type { ChamberWebsiteKind } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { ItemGroup } from '@inzpro/ui/components/item'
import { formatDisplayUrl } from '@inzpro/utils/url'
import { ExternalLinkIcon, Globe, Landmark, Link2 } from 'lucide-react'
import type React from 'react'
import { CardSubsection } from '~platform/components/CardSubsection'
import { DetailItem } from '~platform/components/DetailItem'
import { ExternalLink } from '~platform/components/ExternalLink'
import { Icon } from '~platform/components/Icon'

const websiteKinds = {
  website: { label: 'Strona internetowa', icon: <Globe /> },
  bip: { label: 'Biuletyn Informacji Publicznej', icon: <Landmark /> },
  facebook: {
    label: 'Facebook',
    icon: (
      <Icon
        name="Facebook"
        aria-hidden
      />
    ),
  },
  linkedin: {
    label: 'LinkedIn',
    icon: (
      <Icon
        name="Linkedin"
        aria-hidden
      />
    ),
  },
  other: { label: 'Strona', icon: <Link2 /> },
} satisfies Record<ChamberWebsiteKind, { label: string; icon: React.ReactNode }>

type ChamberWebsitesProps = { websites: ReadonlyArray<ChamberWebsite> }

export const ChamberWebsites: React.FC<ChamberWebsitesProps> = ({ websites }) => (
  <CardSubsection title="Strony internetowe">
    <ItemGroup render={<ul />}>
      {websites.map(website => (
        <DetailItem
          key={website.id}
          icon={websiteKinds[website.kind].icon}
          label={website.label ?? websiteKinds[website.kind].label}
          link={<ExternalLink href={website.url} />}
          action={
            <ExternalLinkIcon
              aria-hidden
              className="size-4"
            />
          }
        >
          {formatDisplayUrl(website.url)}
        </DetailItem>
      ))}
    </ItemGroup>
  </CardSubsection>
)
