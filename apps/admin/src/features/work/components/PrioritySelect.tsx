import { type WorkPriority, workPriorityValues } from '@inzpro/domain/modules/work-items/work-item'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'

import { label } from '../utils'

type PrioritySelectProps = {
  id: string
  value: WorkPriority
  disabled?: boolean
  onValueChange: (priority: WorkPriority) => void
}

export const PrioritySelect = ({ id, value, disabled, onValueChange }: PrioritySelectProps) => {
  const changePriority = (priority: WorkPriority | null) => {
    if (priority !== null) {
      onValueChange(priority)
    }
  }

  return (
    <Select
      value={value}
      disabled={disabled}
      onValueChange={changePriority}
    >
      <SelectTrigger
        id={id}
        className="max-w-full min-w-0"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {workPriorityValues.map(priority => (
          <SelectItem
            key={priority}
            value={priority}
          >
            {label(priority)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
