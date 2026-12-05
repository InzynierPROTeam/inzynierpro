import { profileSettingsQueryOptions } from '@inzpro/queries/modules/profiles/queries'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Switch } from '@inzpro/ui/components/switch'
import { toast } from '@inzpro/ui/components/toast'
import { Link } from '@tanstack/react-router'
import { Eye, EyeOff } from 'lucide-react'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { useSetProfilePrivacy } from '../hooks/useSetProfilePrivacy'

export const ProfilePrivacyItem = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      fallback={<Skeleton className="h-18 rounded-2xl" />}
      errorFallback={() => null}
    >
      <SuspenseQuery
        options={profileSettingsQueryOptions(apiHttpClient, user.id)}
        isDataEmpty={() => false}
      >
        {settings => <ProfileVisibilityItem privateProfile={settings.privateProfile} />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type ProfileVisibilityItemProps = { privateProfile: boolean }

const ProfileVisibilityItem: React.FC<ProfileVisibilityItemProps> = ({ privateProfile }) => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const mutation = useSetProfilePrivacy(user.id)

  const changeVisibility = (publicProfile: boolean) =>
    toast.promise(mutation.mutateAsync(!publicProfile), {
      loading: { title: 'Zapisywanie ustawień...' },
      success: {
        title: publicProfile ? 'Profil jest teraz publiczny.' : 'Profil jest teraz prywatny.',
      },
      error: { title: 'Nie udało się zmienić widoczności profilu.' },
    })

  return (
    <Item
      variant="background-soft"
      role="listitem"
    >
      <ItemMedia>
        <IconWrapper
          variant="background"
          size="sm"
        >
          {privateProfile ? <EyeOff /> : <Eye />}
        </IconWrapper>
      </ItemMedia>
      <ItemContent className="gap-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <ItemTitle className="line-clamp-none">
            {privateProfile ? 'Profil prywatny' : 'Profil publiczny'}
          </ItemTitle>
          {!privateProfile && (
            <Link
              to="/uzytkownik/$userId"
              params={{ userId: user.id }}
              className="text-primary text-xs font-medium underline-offset-4 hover:underline"
            >
              Zobacz swój profil publiczny
            </Link>
          )}
        </div>
        <ItemDescription className="line-clamp-none text-xs">
          {privateProfile
            ? 'Inni nie zobaczą Twojego profilu. W rankingach nadal widać Twoją nazwę i wynik.'
            : 'Inni zobaczą Twoją nazwę, cegiełki, serię dni nauki i odznaki.'}
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        <Switch
          aria-label="Profil publiczny"
          checked={!privateProfile}
          disabled={mutation.isPending}
          onCheckedChange={changeVisibility}
        />
      </ItemActions>
    </Item>
  )
}
