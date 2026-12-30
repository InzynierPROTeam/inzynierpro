import { candidateKinds, candidateStatuses } from '@inzpro/domain/modules/candidates/candidate'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { joinWithDivider } from '@inzpro/utils/string'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { queueRoute } from '../utils'
import { CandidateSearch } from '../validation'
import { BatchFilter } from './BatchFilter'

const allLabel = (title: string) => joinWithDivider([title, m['candidates.all']()], ' · ')

type QueueFilterProps = {
  name: 'status' | 'kind'
  title: string
  values: ReadonlyArray<(typeof candidateKinds)[number] | (typeof candidateStatuses)[number]>
}

const QueueFilter: React.FC<QueueFilterProps> = ({ name, title, values }) => {
  const search = queueRoute.useSearch()
  const navigate = queueRoute.useNavigate()

  const changeFilter = (value: string | null) =>
    void navigate({
      search: previous =>
        Schema.decodeSync(CandidateSearch)({
          ...previous,
          [name]: value || undefined,
          page: undefined,
        }),
      replace: true,
    })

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

export const CandidateFilters = () => (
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
    <BatchFilter />
  </div>
)
