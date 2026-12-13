import {
  workAssigneeValues,
  workKindValues,
  workStatusValues,
  workPriorityValues,
} from '@inzpro/domain/modules/work-items/work-item'
import { ComboboxItem } from '@inzpro/ui/components/combobox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { joinWithDivider } from '@inzpro/utils/string'
import { Schema } from 'effect'
import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxTrigger,
} from '~admin/components/ChoiceCombobox'
import { m } from '~admin/paraglide/messages.js'

import { chosenAssigneeId, workRoute, label, QueueSearch } from '../utils'
import { AssigneeChoices, AssigneeLabel } from './AssigneeChoices'
import { WorkPathChoices, WorkPathLabel } from './WorkPathChoices'

const useQueueFilter = (name: 'status' | 'kind' | 'priority' | 'assignee' | 'pathId') => {
  const search = workRoute.useSearch()
  const navigate = workRoute.useNavigate()

  const changeFilter = (value: string | null) =>
    void navigate({
      search: previous =>
        Schema.decodeSync(QueueSearch)({
          ...previous,
          [name]: value || undefined,
          page: undefined,
        }),
      replace: true,
    })

  return { search, changeFilter }
}

const allLabel = (title: string) => joinWithDivider([title, m['work.all']()], ' · ')

type QueueFilterProps = {
  name: 'status' | 'kind' | 'priority'
  title: string
  values: readonly string[]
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
            {label(value)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

const AssigneeFilter = () => {
  const { search, changeFilter } = useQueueFilter('assignee')
  const title = m['work.assignee']()
  const assigneeId = chosenAssigneeId(search.assignee)

  return (
    <ChoiceCombobox
      value={search.assignee ?? ''}
      onValueChange={changeFilter}
    >
      <ChoiceComboboxTrigger
        aria-label={title}
        className="max-w-full min-w-0"
      >
        {assigneeId ? (
          <AssigneeLabel assigneeId={assigneeId} />
        ) : (
          <span className="truncate">
            {(search.assignee && label(search.assignee)) || allLabel(title)}
          </span>
        )}
      </ChoiceComboboxTrigger>
      <ChoiceComboboxContent searchLabel={m['common.searchPerson']()}>
        <AssigneeChoices>
          <ComboboxItem value="">{allLabel(title)}</ComboboxItem>
          {workAssigneeValues.map(value => (
            <ComboboxItem
              key={value}
              value={value}
            >
              {label(value)}
            </ComboboxItem>
          ))}
        </AssigneeChoices>
      </ChoiceComboboxContent>
    </ChoiceCombobox>
  )
}

const PathFilter = () => {
  const { search, changeFilter } = useQueueFilter('pathId')
  const title = m['work.path']()

  return (
    <ChoiceCombobox
      value={search.pathId ?? ''}
      onValueChange={changeFilter}
    >
      <ChoiceComboboxTrigger
        aria-label={title}
        className="max-w-full min-w-0"
      >
        {search.pathId ? (
          <WorkPathLabel pathId={search.pathId} />
        ) : (
          <span className="truncate">{allLabel(title)}</span>
        )}
      </ChoiceComboboxTrigger>
      <ChoiceComboboxContent searchLabel={m['common.searchPath']()}>
        <WorkPathChoices>
          <ComboboxItem value="">{allLabel(title)}</ComboboxItem>
        </WorkPathChoices>
      </ChoiceComboboxContent>
    </ChoiceCombobox>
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
    <AssigneeFilter />
    <PathFilter />
  </div>
)
