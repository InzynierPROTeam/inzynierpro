import { Empty, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import { m } from '~admin/paraglide/messages.js'

export const OralHistoryEmpty = () => (
  <Empty>
    <EmptyHeader>
      <EmptyTitle>{m['oralContent.noHistory']()}</EmptyTitle>
    </EmptyHeader>
  </Empty>
)
