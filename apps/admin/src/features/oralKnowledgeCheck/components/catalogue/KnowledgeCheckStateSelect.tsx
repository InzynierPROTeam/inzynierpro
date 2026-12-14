import {
  KnowledgeCheckStateFilter,
  knowledgeCheckStateFilterValues,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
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

const names = {
  draft: m['content.filterWithDraft'],
  published: m['content.statePublished'],
  withdrawn: m['content.stateWithdrawn'],
}

type KnowledgeCheckStateSelectProps = {
  state: KnowledgeCheckStateFilter | undefined
  onChange: (state: KnowledgeCheckStateFilter | undefined) => void
}

export const KnowledgeCheckStateSelect: React.FC<KnowledgeCheckStateSelectProps> = ({
  state,
  onChange,
}) => {
  const title = m['content.state']()

  const change = (value: string | null) =>
    onChange(value ? Schema.decodeUnknownSync(KnowledgeCheckStateFilter)(value) : undefined)

  return (
    <Select
      value={state ?? ''}
      onValueChange={change}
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
        {knowledgeCheckStateFilterValues.map(value => (
          <SelectItem
            key={value}
            value={value}
          >
            {names[value]()}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
