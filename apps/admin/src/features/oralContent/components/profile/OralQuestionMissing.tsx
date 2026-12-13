import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import { m } from '~admin/paraglide/messages.js'

export const OralQuestionMissing = () => (
  <Empty role="alert">
    <EmptyHeader>
      <EmptyTitle>{m['oralContent.missingTitle']()}</EmptyTitle>
      <EmptyDescription>{m['oralContent.missingDescription']()}</EmptyDescription>
    </EmptyHeader>
  </Empty>
)
