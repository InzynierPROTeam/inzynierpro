import type { QuestionWorkItem } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { hasPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { Link } from '@tanstack/react-router'
import { staffRouteApi } from '~admin/features/staff/utils'
import { label } from '~admin/features/work/utils'

type OralWorkItemNameProps = { item: QuestionWorkItem }

export const OralWorkItemName: React.FC<OralWorkItemNameProps> = ({ item }) => {
  const { session } = staffRouteApi.useRouteContext()
  const name = item.title ?? label(item.kind)

  if (!hasPermission(session, workItemsHandlePermission)) {
    return <span className="font-medium [overflow-wrap:anywhere]">{name}</span>
  }

  return (
    <Link
      to="/work/$id"
      params={{ id: item.id }}
      className="font-medium [overflow-wrap:anywhere] underline-offset-4 hover:underline"
    >
      {name}
    </Link>
  )
}
