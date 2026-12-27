import { Button } from '@inzpro/ui/components/button'
import { m } from '~admin/paraglide/messages.js'

type EditRecordLinkProps = { link: React.ReactElement }

export const EditRecordLink = ({ link }: EditRecordLinkProps) => (
  <Button
    variant="outline"
    render={link}
  >
    {m['records.edit']()}
  </Button>
)
