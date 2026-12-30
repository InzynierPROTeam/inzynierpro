import { candidateKinds, candidateStatuses } from '@inzpro/domain/modules/candidates/candidate'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { joinWithDivider } from '@inzpro/utils/string'
import { BatchFilter } from '~admin/features/content/components/BatchFilter'
import { m } from '~admin/paraglide/messages.js'

import { useQueueFilter } from '../hooks/useQueueFilter'

const allLabel = (title: string) => joinWithDivider([title, m['candidates.all']()], ' · ')

type QueueFilterProps = {
  name: 'status' | 'kind'
  title: string
  values: ReadonlyArray<(typeof candidateKinds)[number] | (typeof candidateStatuses)[number]>
}

const QueueFilter: React.FC<QueueFilterProps> = ({ name, title, values }) => {
  const { search, changeFilter } = useQueueFilter(name)

  return (
    <Select
      value={search[name] ?? ''}
      onValueChange={changeFilter}
    >
      <SelectTrigger
        aria-label={title}
        className="max-w-full min-w-0"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="">{allLabel(title)}</SelectItem>
        {values.map(value => (
          <SelectItem
            key={value}
            value={value}
          >
            {m[`candidates.${value}`]()}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export const CandidateFilters = () => {
  const { search, changeFilter } = useQueueFilter('batchId')

  return (
    <div className="flex min-w-0 flex-wrap gap-2">
      <QueueFilter
        name="status"
        title={m['candidates.status']()}
        values={candidateStatuses}
      />
      <QueueFilter
        name="kind"
        title={m['candidates.kind']()}
        values={candidateKinds}
      />
      <BatchFilter
        batchId={search.batchId}
        all={allLabel(m['candidates.batch']())}
        onValueChange={changeFilter}
      />
    </div>
  )
}
