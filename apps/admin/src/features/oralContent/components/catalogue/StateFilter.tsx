import {
  QuestionStateFilter,
  questionStateFilterValues,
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

const stateNames = {
  draft: m['content.filterWithDraft'],
  verified: m['content.filterVerified'],
  published: m['content.statePublished'],
  withdrawn: m['content.stateWithdrawn'],
}

export const StateFilter = () => {
  const state = oralQuestionsRoute.useSearch({ select: search => search.state })
  const navigate = oralQuestionsRoute.useNavigate()
  const title = m['content.state']()

  const changeState = (value: string | null) =>
    void navigate({
      search: previous => ({
        ...previous,
        state: value ? Schema.decodeUnknownSync(QuestionStateFilter)(value) : undefined,
        page: undefined,
      }),
      replace: true,
    })

  return (
    <Select
      value={state ?? ''}
      onValueChange={changeState}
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
        {questionStateFilterValues.map(value => (
          <SelectItem
            key={value}
            value={value}
          >
            {stateNames[value]()}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
