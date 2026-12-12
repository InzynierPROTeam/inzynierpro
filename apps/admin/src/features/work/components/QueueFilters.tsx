import {
  workAssigneeValues,
  workKindValues,
  workStatusValues,
  workPriorityValues,
} from '@inzpro/domain/modules/work-items/work-item'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Schema } from 'effect'
import { SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { m } from '~admin/paraglide/messages.js'

import { workRoute, label, QueueSearch } from '../utils'
import { AssigneeOptions } from './AssigneeOptions'
import { PathOptions } from './PathOptions'

type QueueFilterProps = {
  name: 'status' | 'kind' | 'priority' | 'assignee' | 'pathId'
  title: string
  values?: readonly string[]
  children?: React.ReactNode
}

const QueueFilter: React.FC<QueueFilterProps> = ({ name, title, values = [], children }) => {
  const search = workRoute.useSearch()
  const navigate = workRoute.useNavigate()

  const changeFilter = (value: string | null) => {
    void navigate({
      search: previous =>
        Schema.decodeSync(QueueSearch)({
          ...previous,
          [name]: value || undefined,
          page: undefined,
        }),
      replace: true,
    })
  }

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
        <SelectItem value="">{title + ' · ' + m['work.all']()}</SelectItem>
        {values.map(value => (
          <SelectItem
            key={value}
            value={value}
          >
            {label(value)}
          </SelectItem>
        ))}
        {children}
      </SelectContent>
    </Select>
  )
}

export const QueueFilters = () => (
  <div className="flex min-w-0 flex-wrap gap-2">
    <QueueFilter
      name="status"
      title={m['work.status']()}
      values={['active', ...workStatusValues]}
    />
    <QueueFilter
      name="kind"
      title={m['work.kind']()}
      values={workKindValues}
    />
    <QueueFilter
      name="priority"
      title={m['work.priority']()}
      values={workPriorityValues}
    />
    <SuspenseQueryWrapper fallback={<Skeleton className="h-9 w-52 rounded-3xl" />}>
      <QueueFilter
        name="assignee"
        title={m['work.assignee']()}
        values={workAssigneeValues}
      >
        <AssigneeOptions />
      </QueueFilter>
    </SuspenseQueryWrapper>
    <SuspenseQueryWrapper fallback={<Skeleton className="h-9 w-44 rounded-3xl" />}>
      <QueueFilter
        name="pathId"
        title={m['work.path']()}
      >
        <PathOptions />
      </QueueFilter>
    </SuspenseQueryWrapper>
  </div>
)
