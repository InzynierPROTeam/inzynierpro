import type { UserAccess } from '@inzpro/domain/common/permission'
import { isAdmin } from '@inzpro/domain/common/role'
import { Badge } from '@inzpro/ui/components/badge'
import { m } from '~admin/paraglide/messages.js'

import { permissionNames, roleNames } from '../utils'

export const RoleBadge: React.FC<Pick<UserAccess, 'role'>> = ({ role }) => (
  <Badge
    variant="outline"
    size="sm"
  >
    {roleNames[role]()}
  </Badge>
)

const PermissionNameBadges: React.FC<Pick<UserAccess, 'permissions'>> = ({ permissions }) => (
  <ul className="flex flex-wrap gap-1">
    {permissions.map(permission => (
      <li key={permission}>
        <Badge
          variant="secondary"
          size="sm"
        >
          {permissionNames[permission]()}
        </Badge>
      </li>
    ))}
  </ul>
)

export const PermissionBadges: React.FC<UserAccess> = ({ role, permissions }) => {
  if (isAdmin({ role })) {
    return (
      <Badge
        variant="secondary"
        size="sm"
      >
        {m['team.allPermissions']()}
      </Badge>
    )
  }

  if (permissions.length === 0) {
    return (
      <Badge
        variant="outline"
        size="sm"
      >
        {m['team.noPermissions']()}
      </Badge>
    )
  }

  return <PermissionNameBadges permissions={permissions} />
}
