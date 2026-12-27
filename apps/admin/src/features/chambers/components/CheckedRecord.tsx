import { formatDate } from '@inzpro/utils/date'
import { m } from '~admin/paraglide/messages.js'

import { RecordActions } from './RecordActions'

type CheckedRecordProps = {
  name: string
  checkedAt: string
  pending: boolean
  check: () => Promise<object | void>
}

export const CheckedRecord = ({ name, checkedAt, pending, check }: CheckedRecordProps) => (
  <div className="flex flex-wrap items-center gap-3">
    <p className="text-muted-foreground text-sm">
      {m['records.checkedAt']({ date: formatDate(checkedAt) })}
    </p>
    <RecordActions
      name={name}
      pending={pending}
      check={check}
    />
  </div>
)
