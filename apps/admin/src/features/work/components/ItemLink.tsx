import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Link } from '@tanstack/react-router'

type ItemLinkProps = { id: WorkItemId; children: React.ReactNode }

export const ItemLink = ({ id, children }: ItemLinkProps) => (
  <Link
    className="font-medium underline underline-offset-4"
    to="/work/$id"
    params={{ id }}
  >
    {children}
  </Link>
)
