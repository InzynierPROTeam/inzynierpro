import type { OralRegionalLink } from '@inzpro/api-contracts/modules/oral-content/responses'
import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import { Badge } from '@inzpro/ui/components/badge'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { sourceKindNames } from '../../utils/labels'
import { RemoveRegionalLink } from './RemoveRegionalLink'

type OralRegionalLinkRowProps = { link: OralRegionalLink }

export const OralRegionalLinkRow: React.FC<OralRegionalLinkRowProps> = ({ link }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <li className="flex items-center justify-between gap-2 py-3">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="font-medium">{link.chamberName}</span>
        {link.sourceKind && <Badge variant="outline">{sourceKindNames[link.sourceKind]()}</Badge>}
        {link.recalledSetId && (
          <span className="text-muted-foreground text-xs [overflow-wrap:anywhere]">
            {m['oralContent.recalledSource']({ id: link.recalledSetId })}
          </span>
        )}
      </div>
      {hasPermission(session, contentEditPermission) && <RemoveRegionalLink link={link} />}
    </li>
  )
}
