import { SocialsLinks } from '@inzpro/config/social'
import { Card, CardContent, CardDescription, CardTitle } from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { ChevronRight, Smartphone } from 'lucide-react'
import type React from 'react'
import { ExternalLink, type ExternalLinkProps } from '~platform/components/ExternalLink'
import { Icon } from '~platform/components/Icon'
import { ExternalLinks } from '~platform/config/app'

export const CommunitySection = () => (
  <section
    aria-labelledby="start-community-title"
    className="app-layout-section @container gap-8"
  >
    <SectionHeader size="sm">
      <SectionHeaderContent>
        <SectionHeaderTitle
          id="start-community-title"
          render={<h2 />}
        >
          Bądź z nami na bieżąco
        </SectionHeaderTitle>
        <SectionHeaderDescription>
          Dołącz do społeczności i ucz się także w aplikacji mobilnej.
        </SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>
    <div className="grid grid-cols-6 gap-6 @max-sm:gap-x-4">
      <SocialTile
        href={SocialsLinks.Instagram}
        label="Instagram"
        icon={
          <Icon
            name="Instagram"
            className="text-primary size-6"
          />
        }
      />
      <SocialTile
        href={SocialsLinks.Facebook}
        label="Facebook"
        icon={
          <Icon
            name="Facebook"
            className="text-primary size-6"
          />
        }
      />
      <SocialTile
        href={SocialsLinks.TikTok}
        label="TikTok"
        icon={
          <Icon
            name="Tiktok"
            className="text-primary size-5"
          />
        }
      />
      <MobileAppTile />
    </div>
  </section>
)

type SocialTileProps = {
  href: ExternalLinkProps['href']
  label: string
  icon: React.ReactNode
}

const SocialTile: React.FC<SocialTileProps> = ({ href, label, icon }) => (
  <ExternalLink
    href={href}
    className="group col-span-1 rounded-4xl @max-3xl:col-span-2"
  >
    <Card
      size="xs"
      className="h-full items-center justify-center gap-1.5 px-3"
    >
      {icon}
      <span className="text-primary/50 group-hover:text-primary text-[0.625rem] tracking-widest uppercase transition-colors">
        {label}
      </span>
    </Card>
  </ExternalLink>
)

const MobileAppTile = () => (
  <ExternalLink
    href={ExternalLinks.mobileApp}
    className="group col-span-3 rounded-4xl @max-3xl:col-span-full"
  >
    <Card
      size="xs"
      className="gradient-brand text-primary-foreground h-full justify-center bg-linear-to-br"
    >
      <CardContent className="flex items-center gap-3">
        <IconWrapper
          size="sm"
          className="bg-background/20 text-current"
        >
          <Smartphone />
        </IconWrapper>
        <div className="flex flex-1 flex-col gap-0.5">
          <CardTitle className="text-base font-semibold">
            <h3>Pobierz aplikację</h3>
          </CardTitle>
          <CardDescription className="text-current/70">
            Aplikacja mobilna na iOS i Androida
          </CardDescription>
        </div>
        <ChevronRight
          aria-hidden
          className="size-5 shrink-0 text-current/70 transition-transform group-hover:translate-x-0.5"
        />
      </CardContent>
    </Card>
  </ExternalLink>
)
