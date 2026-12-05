import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '@inzpro/ui/components/item'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Mail } from 'lucide-react'
import { UserAvatar } from '~platform/components/UserAvatar'
import { authenticatedRouteApi } from '~platform/features/auth/utils'

import { EditProfileNameDialog } from './EditProfileNameDialog'
import { ProfilePrivacyItem } from './ProfilePrivacyItem'

export const ProfileDetailsSection = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <section className="app-layout-section gap-8">
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle>Dane konta</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <ItemGroup>
        <Item
          variant="background-soft"
          role="listitem"
        >
          <ItemMedia>
            <UserAvatar
              user={user}
              size="md"
            />
          </ItemMedia>
          <ItemContent className="gap-1">
            <ItemDescription className="text-xs">Nazwa</ItemDescription>
            <ItemTitle className="line-clamp-none break-words">{user.name}</ItemTitle>
          </ItemContent>
          <ItemActions>
            <EditProfileNameDialog />
          </ItemActions>
        </Item>
        <Item
          variant="background-soft"
          role="listitem"
        >
          <ItemMedia>
            <IconWrapper
              variant="background"
              size="sm"
            >
              <Mail />
            </IconWrapper>
          </ItemMedia>
          <ItemContent className="gap-1">
            <ItemDescription className="text-xs">E-mail</ItemDescription>
            <ItemTitle className="line-clamp-none break-all">{user.email}</ItemTitle>
          </ItemContent>
        </Item>
        <ProfilePrivacyItem />
      </ItemGroup>
    </section>
  )
}
