import { Badge } from '@inzpro/ui/components/badge'
import { m } from '~admin/paraglide/messages.js'

type PathStatusProps = { published: boolean }

export const PathStatus = ({ published }: PathStatusProps) => (
  <Badge variant={published ? 'primary' : 'secondary'}>
    {published ? m['pathCatalogue.published']() : m['pathCatalogue.unpublished']()}
  </Badge>
)
