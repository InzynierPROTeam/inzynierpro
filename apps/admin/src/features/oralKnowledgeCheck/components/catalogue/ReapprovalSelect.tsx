import {
  ReapprovalFilter,
  reapprovalFilterValues,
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

const names = { required: m['knowledgeCheckContent.toReapprove'] }

type ReapprovalSelectProps = {
  reapproval: ReapprovalFilter | undefined
  onChange: (reapproval: ReapprovalFilter | undefined) => void
}

export const ReapprovalSelect: React.FC<ReapprovalSelectProps> = ({ reapproval, onChange }) => {
  const title = m['knowledgeCheckContent.reapprovalFilter']()

  const change = (value: string | null) =>
    onChange(value ? Schema.decodeUnknownSync(ReapprovalFilter)(value) : undefined)

  return (
    <Select
      value={reapproval ?? ''}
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
        {reapprovalFilterValues.map(value => (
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
