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

import { oralQuestionsRoute } from '../../utils/routes'

const workItemNames = {
  with: m['content.filterWithWorkItems'],
  without: m['content.filterWithoutWorkItems'],
}

export const WorkItemsFilter = () => {
  const openWorkItems = oralQuestionsRoute.useSearch({ select: search => search.openWorkItems })
  const navigate = oralQuestionsRoute.useNavigate()
  const title = m['content.workItems']()

  const changeOpenWorkItems = (value: string | null) =>
    void navigate({
      search: previous => ({
        ...previous,
        openWorkItems: value ? Schema.decodeUnknownSync(OpenWorkItemFilter)(value) : undefined,
        page: undefined,
      }),
      replace: true,
    })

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
