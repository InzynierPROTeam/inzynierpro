import { learningXpQueryOptions } from '@inzpro/queries/modules/learning-xp/queries'
import { DropdownMenuItem } from '@inzpro/ui/components/dropdown-menu'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { BricksAmount } from './BricksAmount'

type LearningXpMenuItemProps = { className?: string }

export const LearningXpMenuItem: React.FC<LearningXpMenuItemProps> = ({ className }) => (
  <DropdownMenuItem
    className={className}
    render={<Link to="/profil/odznaki" />}
  >
    Cegiełki
    <LearningXpMenuAmount />
  </DropdownMenuItem>
)

const LearningXpMenuAmount = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      fallback={<LearningXpMenuAmountSkeleton />}
      errorFallback={() => <LearningXpMenuAmountError />}
    >
      <SuspenseQuery
        options={learningXpQueryOptions(apiHttpClient, user.id)}
        isDataEmpty={() => false}
      >
        {({ total }) => (
          <BricksAmount
            amount={total}
            className="text-muted-foreground ml-auto"
          />
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const LearningXpMenuAmountSkeleton = () => <TextSkeleton className="ml-auto w-8" />

const LearningXpMenuAmountError = () => (
  <span className="text-muted-foreground ml-auto">Błąd wczytywania</span>
)
