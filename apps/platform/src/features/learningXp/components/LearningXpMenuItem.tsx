import { learningXpQueryOptions } from '@inzpro/queries/modules/learning-xp/queries'
import { DropdownMenuItem } from '@inzpro/ui/components/dropdown-menu'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { BricksAmount } from './BricksAmount'

type LearningXpMenuItemProps = { className?: string }

export const LearningXpMenuItem: React.FC<LearningXpMenuItemProps> = ({ className }) => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const { data } = useQuery(learningXpQueryOptions(apiHttpClient, user.id))

  return data === undefined ? null : (
    <DropdownMenuItem
      className={className}
      render={<Link to="/profil/odznaki" />}
    >
      Cegiełki
      <BricksAmount
        amount={data.total}
        className="text-muted-foreground ml-auto"
      />
    </DropdownMenuItem>
  )
}
