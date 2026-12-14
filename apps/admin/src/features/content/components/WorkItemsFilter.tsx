import {
  OpenWorkItemFilter,
  openWorkItemFilterValues,
} from '@inzpro/domain/modules/learning-content/question-draft'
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

const workItemNames = {
  with: m['content.filterWithWorkItems'],
  without: m['content.filterWithoutWorkItems'],
}

type WorkItemsFilterProps = {
  openWorkItems: OpenWorkItemFilter | undefined
  onChange: (openWorkItems: OpenWorkItemFilter | undefined) => void
}

export const WorkItemsFilter: React.FC<WorkItemsFilterProps> = ({ openWorkItems, onChange }) => {
  const title = m['content.workItems']()

  const changeOpenWorkItems = (value: string | null) =>
    onChange(value ? Schema.decodeUnknownSync(OpenWorkItemFilter)(value) : undefined)

  return (
    <Select
      value={openWorkItems ?? ''}
      onValueChange={changeOpenWorkItems}
    >
      <SelectTrigger
        aria-label={title}
        className="max-w-full min-w-0"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="">
          {joinWithDivider([title, m['content.filterAll']()], ' · ')}
        </SelectItem>
        {openWorkItemFilterValues.map(value => (
          <SelectItem
            key={value}
            value={value}
          >
            {workItemNames[value]()}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
