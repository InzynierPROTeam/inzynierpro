import { Badge } from '@inzpro/ui/components/badge'
import { m } from '~admin/paraglide/messages.js'

type PublicationBadgeProps = { published: boolean }

export const PublicationBadge = ({ published }: PublicationBadgeProps) => (
  <Badge variant={published ? 'primary' : 'secondary'}>
    {published ? m['chambers.published']() : m['chambers.hidden']()}
  </Badge>
)
